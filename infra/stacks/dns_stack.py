"""Route 53 hosted zone.

Creating a hosted zone does not change who the world asks for rickrod.fit.
The registrar keeps using the current nameservers until Rick switches them.
That is why this stack is safe to deploy first.

The analytics record is created here, in both cutover stages, so the
subdomain keeps resolving to the DigitalOcean server after the switch.
"""

from __future__ import annotations

import aws_cdk as cdk
from aws_cdk import Duration, RemovalPolicy
from aws_cdk import aws_route53 as route53
from constructs import Construct

from stacks.config import Config


class DnsStack(cdk.Stack):
    def __init__(self, scope: Construct, construct_id: str, *, config: Config, **kwargs: object) -> None:
        super().__init__(scope, construct_id, **kwargs)
        self.config = config

        self.zone = route53.HostedZone(
            self,
            "Zone",
            zone_name=config.domain,
            comment="rickrod.fit. Retained if the stack is deleted so a mistake cannot drop the domain.",
        )
        # A public zone is $0.50 a month until someone deletes it by hand.
        self.zone.apply_removal_policy(RemovalPolicy.RETAIN)

        # Five minutes is short enough to move the server, long enough that
        # a personal site does not generate a meaningful query bill.
        route53.ARecord(
            self,
            "AnalyticsA",
            zone=self.zone,
            record_name="analytics",
            target=route53.RecordTarget.from_ip_addresses(config.analytics_ip),
            ttl=Duration.minutes(5),
        )

        for name, ip in config.extra_a_records:
            route53.ARecord(
                self,
                f"Extra{name.title()}A",
                zone=self.zone,
                record_name=name,
                target=route53.RecordTarget.from_ip_addresses(ip),
                ttl=Duration.minutes(5),
            )

        servers = self.zone.hosted_zone_name_servers
        if not servers:
            raise ValueError("the public zone did not expose name servers")

        cdk.CfnOutput(self, "HostedZoneId", value=self.zone.hosted_zone_id)
        cdk.CfnOutput(
            self,
            "NameServers",
            description="Set these at the registrar only after the certificate is issued and the pre-cutover zone is verified.",
            value=cdk.Fn.join(", ", servers),
        )
        cdk.CfnOutput(self, "AnalyticsIp", value=config.analytics_ip)
        cdk.CfnOutput(
            self,
            "AnalyticsIpIsPlaceholder",
            value="true" if config.analytics_is_placeholder else "false",
        )
        cdk.CfnOutput(self, "CutoverStage", value=config.cutover_stage)
