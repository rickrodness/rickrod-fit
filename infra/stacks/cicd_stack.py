"""GitHub Actions OIDC deploy role.

The workflow on main calls sts:AssumeRoleWithWebIdentity. The trust
policy allows exactly one subject:

    repo:rickrodness/rickrod-fit:ref:refs/heads/main

Pull requests cannot assume it. No other repository can. The role can
list and write this bucket, and create or read an invalidation on this
distribution. It cannot administer IAM, change DNS, or read other buckets.

An AWS account can hold one IAM OIDC provider for
token.actions.githubusercontent.com. If a deploy says the provider
already exists, pass -c githubOidcProviderArn=arn:aws:iam::ACCOUNT:oidc-provider/token.actions.githubusercontent.com
"""

from __future__ import annotations

import aws_cdk as cdk
from aws_cdk import aws_cloudfront as cloudfront
from aws_cdk import aws_iam as iam
from aws_cdk import aws_s3 as s3
from constructs import Construct

from stacks.config import GITHUB_OIDC_THUMBPRINTS, GITHUB_OIDC_URL, Config


class CicdStack(cdk.Stack):
    def __init__(
        self,
        scope: Construct,
        construct_id: str,
        *,
        config: Config,
        bucket: s3.IBucket,
        distribution: cloudfront.IDistribution,
        **kwargs: object,
    ) -> None:
        super().__init__(scope, construct_id, **kwargs)

        if config.github_oidc_provider_arn:
            provider = iam.OpenIdConnectProvider.from_open_id_connect_provider_arn(
                self,
                "GitHubOidc",
                config.github_oidc_provider_arn,
            )
        else:
            provider = iam.OpenIdConnectProvider(
                self,
                "GitHubOidc",
                url=GITHUB_OIDC_URL,
                client_ids=["sts.amazonaws.com"],
                thumbprints=list(GITHUB_OIDC_THUMBPRINTS),
            )

        role = iam.Role(
            self,
            "DeployRole",
            description="GitHub Actions publish role for rickrod.fit. Main branch only.",
            assumed_by=iam.WebIdentityPrincipal(
                provider.open_id_connect_provider_arn,
                conditions={
                    "StringEquals": {
                        f"{GITHUB_OIDC_URL.removeprefix('https://')}:aud": "sts.amazonaws.com",
                        f"{GITHUB_OIDC_URL.removeprefix('https://')}:sub": config.github_subject,
                    }
                },
            ),
        )

        # ListBucket is the bucket ARN. Object reads and writes are the
        # object ARN. Mixing those up is a common way to grant too much
        # or to ship a sync that fails on the first --delete.
        role.add_to_policy(
            iam.PolicyStatement(
                sid="ListSiteBucket",
                actions=["s3:ListBucket", "s3:GetBucketLocation"],
                resources=[bucket.bucket_arn],
            )
        )
        role.add_to_policy(
            iam.PolicyStatement(
                sid="SyncSiteObjects",
                actions=["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
                resources=[bucket.arn_for_objects("*")],
            )
        )
        role.add_to_policy(
            iam.PolicyStatement(
                sid="InvalidateDistribution",
                actions=["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
                resources=[
                    f"arn:aws:cloudfront::{self.account}:distribution/{distribution.distribution_id}"
                ],
            )
        )

        cdk.CfnOutput(self, "DeployRoleArn", value=role.role_arn)
