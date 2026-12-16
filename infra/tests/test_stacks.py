"""Assertions on the security properties that are easy to regress.

These synthesize the app. They do not call AWS.
"""

from __future__ import annotations

import json

import aws_cdk as cdk
import pytest
from aws_cdk import assertions

from app import create_stacks

PLACEHOLDER_CONTEXT = {
    "account": "123456789012",
    "analyticsIp": "203.0.113.10",
    "budgetEmail": "TODO_SET_BUDGET_EMAIL@example.com",
    "extraARecords": "",
    "githubOidcProviderArn": "",
}


def templates(stage: str) -> dict[str, assertions.Template]:
    app = cdk.App(context={**PLACEHOLDER_CONTEXT, "cutoverStage": stage})
    stacks = create_stacks(app)
    app.synth()
    return {name: assertions.Template.from_stack(stack) for name, stack in stacks.items()}


def test_regions() -> None:
    app = cdk.App(context={**PLACEHOLDER_CONTEXT, "cutoverStage": "live"})
    stacks = create_stacks(app)
    assert stacks["cert"].region == "us-east-1"
    assert stacks["site"].region == "us-east-2"
    assert stacks["dns"].region == "us-east-2"
    assert "AWS::CertificateManager::Certificate" in {
        resource["Type"] for resource in assertions.Template.from_stack(stacks["cert"]).to_json()["Resources"].values()
    }
    site_types = {resource["Type"] for resource in assertions.Template.from_stack(stacks["site"]).to_json()["Resources"].values()}
    assert "AWS::CertificateManager::Certificate" not in site_types


def test_bucket_is_private_and_encrypted() -> None:
    site = templates("live")["site"]
    buckets = site.find_resources("AWS::S3::Bucket")
    assert len(buckets) == 1
    props = next(iter(buckets.values()))["Properties"]
    assert props["PublicAccessBlockConfiguration"] == {
        "BlockPublicAcls": True,
        "BlockPublicPolicy": True,
        "IgnorePublicAcls": True,
        "RestrictPublicBuckets": True,
    }
    assert "WebsiteConfiguration" not in props
    assert (
        props["BucketEncryption"]["ServerSideEncryptionConfiguration"][0]["ServerSideEncryptionByDefault"]["SSEAlgorithm"]
        == "AES256"
    )
    assert next(iter(buckets.values()))["DeletionPolicy"] == "Retain"

    policy = json.dumps(site.find_resources("AWS::S3::BucketPolicy"))
    assert "cloudfront.amazonaws.com" in policy
    assert "aws:SecureTransport" in policy
    assert '"Principal": "*"' not in policy
    assert '"Principal":"*"' not in policy


def test_origin_access_control_and_distribution_edge() -> None:
    site = templates("live")["site"]
    oacs = site.find_resources("AWS::CloudFront::OriginAccessControl")
    assert len(oacs) == 1
    config = next(iter(oacs.values()))["Properties"]["OriginAccessControlConfig"]
    assert config["OriginAccessControlOriginType"] == "s3"
    assert config["SigningBehavior"] == "always"
    assert config["SigningProtocol"] == "sigv4"

    distributions = site.find_resources("AWS::CloudFront::Distribution")
    assert len(distributions) == 1
    distribution = next(iter(distributions.values()))["Properties"]["DistributionConfig"]
    origin = distribution["Origins"][0]
    assert "OriginAccessControlId" in origin
    assert "s3-website" not in json.dumps(origin)
    assert distribution["DefaultCacheBehavior"]["ViewerProtocolPolicy"] == "redirect-to-https"
    assert distribution["HttpVersion"] == "http2and3"
    assert distribution["PriceClass"] == "PriceClass_100"
    assert "TLSv1.2_2021" in json.dumps(distribution["ViewerCertificate"])

    errors = {item["ErrorCode"]: item for item in distribution["CustomErrorResponses"]}
    for code in (403, 404):
        assert errors[code]["ResponsePagePath"] == "/404.html"
        assert errors[code]["ResponseCode"] == 404

    function_code = json.dumps(site.find_resources("AWS::CloudFront::Function"))
    assert "www.rickrod.fit" in function_code
    assert "index.html" in function_code


def test_security_headers() -> None:
    site = templates("live")["site"]
    headers = json.dumps(site.find_resources("AWS::CloudFront::ResponseHeadersPolicy"))
    assert "63072000" in headers
    assert "strict-origin-when-cross-origin" in headers
    assert "frame-ancestors 'none'" in headers
    assert "default-src 'self'" in headers
    assert "Permissions-Policy" in headers
    assert "ContentTypeOptions" in headers
    assert "DENY" in headers


def test_oidc_trust_is_main_branch_only() -> None:
    cicd = templates("live")["cicd"]
    roles = cicd.find_resources("AWS::IAM::Role")
    # CDK also creates a custom-resource role so it can register the OIDC
    # provider. GitHub assumes only the web-identity role.
    deploy_roles = [
        role
        for role in roles.values()
        if "AssumeRoleWithWebIdentity" in json.dumps(role["Properties"]["AssumeRolePolicyDocument"])
    ]
    assert len(deploy_roles) == 1
    assume = deploy_roles[0]["Properties"]["AssumeRolePolicyDocument"]
    blob = json.dumps(assume)
    assert "repo:rickrodness/rickrod-fit:ref:refs/heads/main" in blob
    assert "sts:AssumeRoleWithWebIdentity" in blob
    assert "StringEquals" in blob
    assert "StringLike" not in blob
    assert '"*"' not in json.dumps(assume["Statement"])

    deploy_policies = [
        policy
        for policy in cicd.find_resources("AWS::IAM::Policy").values()
        if "s3:ListBucket" in json.dumps(policy)
    ]
    assert len(deploy_policies) == 1
    policy_blob = json.dumps(deploy_policies[0])
    for action in (
        "s3:ListBucket",
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "cloudfront:CreateInvalidation",
        "cloudfront:GetInvalidation",
    ):
        assert action in policy_blob
    assert "s3:*" not in policy_blob
    assert "iam:" not in policy_blob
    assert '"Resource": "*"' not in policy_blob
    assert '"Action": "*"' not in policy_blob


def test_analytics_record_and_pre_cutover_apex() -> None:
    pre = templates("pre")
    dns = json.dumps(pre["dns"].find_resources("AWS::Route53::RecordSet"))
    assert "analytics" in dns
    assert "203.0.113.10" in dns

    zone = pre["dns"].find_resources("AWS::Route53::HostedZone")
    assert next(iter(zone.values()))["DeletionPolicy"] == "Retain"
    assert "rickrod.fit" in json.dumps(zone)

    site_records = json.dumps(pre["site"].find_resources("AWS::Route53::RecordSet"))
    assert "203.0.113.10" in site_records
    assert "AliasTarget" not in site_records


def test_live_cutover_aliases_the_apex() -> None:
    live = templates("live")
    site_records = json.dumps(live["site"].find_resources("AWS::Route53::RecordSet"))
    assert "AliasTarget" in site_records
    assert "203.0.113.10" not in site_records
    dns = json.dumps(live["dns"].find_resources("AWS::Route53::RecordSet"))
    assert "203.0.113.10" in dns


def test_budget_is_ten_dollars() -> None:
    budget = json.dumps(templates("live")["budget"].find_resources("AWS::Budgets::Budget"))
    assert "MONTHLY" in budget
    assert "COST" in budget
    assert "USD" in budget
    assert "TODO_SET_BUDGET_EMAIL@example.com" in budget
    assert "50" in budget and "80" in budget and "100" in budget


def test_real_account_rejects_placeholder_ip() -> None:
    app = cdk.App(
        context={
            **PLACEHOLDER_CONTEXT,
            "account": "222222222222",
            "cutoverStage": "pre",
        }
    )
    with pytest.raises(ValueError, match="203.0.113.10"):
        create_stacks(app)
