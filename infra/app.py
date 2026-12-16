#!/usr/bin/env python3
"""CDK app for rickrod.fit.

Five stacks:

* RickrodDns in us-east-2: the hosted zone and the analytics record.
* RickrodCert in us-east-1: the CloudFront certificate.
* RickrodSite in us-east-2: the bucket, the distribution, apex DNS.
* RickrodCicd in us-east-2: the GitHub OIDC deploy role.
* RickrodBudget in us-east-2: a $10 monthly cost budget.

Deploy from a Mac with an IAM admin profile, not the account root.
The repository README has the commands and the DNS cutover checklist.
"""

from __future__ import annotations

import aws_cdk as cdk
from aws_cdk import Tags

from stacks.budget_stack import BudgetStack
from stacks.cert_stack import CertStack
from stacks.cicd_stack import CicdStack
from stacks.config import load_config
from stacks.dns_stack import DnsStack
from stacks.site_stack import SiteStack


def create_stacks(app: cdk.App) -> dict[str, cdk.Stack]:
    config = load_config(app)
    Tags.of(app).add("Project", "rickrod-fit")
    Tags.of(app).add("ManagedBy", "cdk")

    primary = cdk.Environment(account=config.account, region=config.primary_region)
    certificates = cdk.Environment(account=config.account, region=config.cert_region)

    dns = DnsStack(
        app,
        "RickrodDns",
        config=config,
        env=primary,
        description="Route 53 zone for rickrod.fit. Creating it does not change the registrar.",
    )
    cert = CertStack(
        app,
        "RickrodCert",
        config=config,
        zone=dns.zone,
        env=certificates,
        cross_region_references=True,
        description="ACM certificate in us-east-1 for CloudFront.",
    )
    site = SiteStack(
        app,
        "RickrodSite",
        config=config,
        zone=dns.zone,
        certificate=cert.certificate,
        env=primary,
        cross_region_references=True,
        description="Private S3 origin, CloudFront, and apex DNS records.",
    )
    cicd = CicdStack(
        app,
        "RickrodCicd",
        config=config,
        bucket=site.bucket,
        distribution=site.distribution,
        env=primary,
        description="GitHub OIDC deploy role for rickrodness/rickrod-fit on main.",
    )
    budget = BudgetStack(
        app,
        "RickrodBudget",
        config=config,
        env=primary,
        description="Monthly $10 account cost budget with email alerts.",
    )
    return {"dns": dns, "cert": cert, "site": site, "cicd": cicd, "budget": budget}


def main() -> None:
    app = cdk.App()
    create_stacks(app)
    app.synth()


if __name__ == "__main__":
    main()
