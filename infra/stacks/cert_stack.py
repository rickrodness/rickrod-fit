"""ACM certificate for CloudFront.

CloudFront is a global service, but it only accepts certificates from
us-east-1. The hosted zone lives in the us-east-2 stack. CDK wires the
DNS validation records back into that zone with a cross-region reference.

Those records are not visible on the public internet until the registrar
uses this zone, or until they are copied into the DNS host that is
authoritative today. The README has that copy step. CloudFront will
refuse to attach a certificate that is still pending validation.
"""

from __future__ import annotations

import aws_cdk as cdk
from aws_cdk import aws_certificatemanager as acm
from aws_cdk import aws_route53 as route53
from constructs import Construct

from stacks.config import Config


class CertStack(cdk.Stack):
    def __init__(
        self,
        scope: Construct,
        construct_id: str,
        *,
        config: Config,
        zone: route53.IHostedZone,
        **kwargs: object,
    ) -> None:
        super().__init__(scope, construct_id, **kwargs)

        self.certificate = acm.Certificate(
            self,
            "SiteCertificate",
            domain_name=config.domain,
            subject_alternative_names=[config.www_domain],
            validation=acm.CertificateValidation.from_dns(hosted_zone=zone),
            # Default key algorithm is RSA 2048, which every client that
            # can speak TLS 1.2 already accepts. ECDSA is smaller but not
            # worth a compatibility question on a portfolio site.
        )

        cdk.CfnOutput(self, "CertificateArn", value=self.certificate.certificate_arn)
