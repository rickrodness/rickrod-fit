"""Static site: private S3, CloudFront, and the apex DNS records.

Request path, once cutoverStage is live:

    browser -> Route 53 alias -> CloudFront (HTTPS only, HTTP/2 and HTTP/3)
            -> viewer-request function (www redirect, index.html rewrite)
            -> Origin Access Control signs the GET
            -> private S3 object

The bucket has Block Public Access on and no website hosting. S3 website
endpoints are HTTP and public. OAC is the current way to keep the bucket
private; Origin Access Identity is the older mechanism.

Missing keys come back from S3 as 403 when the bucket cannot be listed.
Both 403 and 404 are mapped to /404.html with a 404 status. A real
permissions bug on the bucket looks like a missing page, which is the
tradeoff of not revealing whether a key exists.

Cache-Control is set by the deploy sync, not here. The managed cache
policy UseOriginCacheControlHeaders honors those headers: HTML is
revalidated, hashed /_next/static assets can stay cached for a year.
"""

from __future__ import annotations

from pathlib import Path

import aws_cdk as cdk
from aws_cdk import Duration, RemovalPolicy
from aws_cdk import aws_certificatemanager as acm
from aws_cdk import aws_cloudfront as cloudfront
from aws_cdk import aws_cloudfront_origins as origins
from aws_cdk import aws_route53 as route53
from aws_cdk import aws_route53_targets as targets
from aws_cdk import aws_s3 as s3
from constructs import Construct

from stacks.config import Config

# Next.js static export inlines a bootstrap script and the theme script
# that prevents a flash of the wrong theme. Static hosting cannot mint a
# per-request nonce, and hashes would change on every build, so script-src
# allows 'unsafe-inline'. Styles are compiled to files; 'unsafe-inline' is
# still there because Next emits a few style attributes. This is the
# honest CSP for a static Next site, not a server that can do nonces.
CONTENT_SECURITY_POLICY = (
    "default-src 'self'; "
    "base-uri 'self'; "
    "object-src 'none'; "
    "frame-ancestors 'none'; "
    "form-action 'self' mailto:; "
    "img-src 'self' data:; "
    "font-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "script-src 'self' 'unsafe-inline'; "
    "connect-src 'self'; "
    "upgrade-insecure-requests"
)

PERMISSIONS_POLICY = (
    "accelerometer=(), autoplay=(), camera=(), display-capture=(), "
    "geolocation=(), gyroscope=(), microphone=(), payment=(), usb=(), "
    "interest-cohort=()"
)

_FUNCTION_PATH = Path(__file__).resolve().parents[1] / "functions" / "viewer-request.js"


class SiteStack(cdk.Stack):
    def __init__(
        self,
        scope: Construct,
        construct_id: str,
        *,
        config: Config,
        zone: route53.IHostedZone,
        certificate: acm.ICertificate,
        **kwargs: object,
    ) -> None:
        super().__init__(scope, construct_id, **kwargs)
        self.bucket = self._bucket()
        self.distribution = self._distribution(certificate)
        self._dns(config, zone)

    def _bucket(self) -> s3.Bucket:
        # The name is generated. A fixed name is a global singleton and
        # makes the bucket painful to replace. Callers read BucketName
        # from the stack output.
        return s3.Bucket(
            self,
            "SiteBucket",
            block_public_access=s3.BlockPublicAccess.BLOCK_ALL,
            encryption=s3.BucketEncryption.S3_MANAGED,
            enforce_ssl=True,
            versioned=True,
            object_ownership=s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
            removal_policy=RemovalPolicy.RETAIN,
            auto_delete_objects=False,
            lifecycle_rules=[
                s3.LifecycleRule(
                    id="ExpireOldVersions",
                    noncurrent_version_expiration=Duration.days(30),
                    abort_incomplete_multipart_upload_after=Duration.days(7),
                )
            ],
        )

    def _distribution(self, certificate: acm.ICertificate) -> cloudfront.Distribution:
        # SIGV4_ALWAYS is the OAC default. Set it so the template, and a
        # reader, do not have to remember the default.
        origin_access_control = cloudfront.S3OriginAccessControl(
            self,
            "OriginAccessControl",
            description="Sign every S3 read from this distribution.",
            signing=cloudfront.Signing.SIGV4_ALWAYS,
        )
        origin = origins.S3BucketOrigin.with_origin_access_control(
            self.bucket,
            origin_access_control=origin_access_control,
        )

        rewrite = cloudfront.Function(
            self,
            "UrlRewrite",
            comment="Redirect www to the apex and map clean URLs to index.html.",
            code=cloudfront.FunctionCode.from_file(file_path=str(_FUNCTION_PATH)),
            runtime=cloudfront.FunctionRuntime.JS_2_0,
            auto_publish=True,
        )

        headers = cloudfront.ResponseHeadersPolicy(
            self,
            "SecurityHeaders",
            comment="HSTS, CSP, nosniff, referrer, frame deny, permissions policy.",
            security_headers_behavior=cloudfront.ResponseSecurityHeadersBehavior(
                strict_transport_security=cloudfront.ResponseHeadersStrictTransportSecurity(
                    access_control_max_age=Duration.seconds(63_072_000),
                    include_subdomains=True,
                    preload=True,
                    override=True,
                ),
                content_type_options=cloudfront.ResponseHeadersContentTypeOptions(override=True),
                content_security_policy=cloudfront.ResponseHeadersContentSecurityPolicy(
                    content_security_policy=CONTENT_SECURITY_POLICY,
                    override=True,
                ),
                frame_options=cloudfront.ResponseHeadersFrameOptions(
                    frame_option=cloudfront.HeadersFrameOption.DENY,
                    override=True,
                ),
                referrer_policy=cloudfront.ResponseHeadersReferrerPolicy(
                    referrer_policy=cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
                    override=True,
                ),
                # X-XSS-Protection is obsolete and can introduce bugs in old
                # browsers. It is intentionally absent.
            ),
            custom_headers_behavior=cloudfront.ResponseCustomHeadersBehavior(
                custom_headers=[
                    cloudfront.ResponseCustomHeader(
                        header="Permissions-Policy",
                        value=PERMISSIONS_POLICY,
                        override=True,
                    )
                ]
            ),
        )

        distribution = cloudfront.Distribution(
            self,
            "SiteDistribution",
            certificate=certificate,
            domain_names=["rickrod.fit", "www.rickrod.fit"],
            # Default is SNI. A dedicated IP (VIP) is hundreds of dollars a
            # month and buys nothing for a modern browser.
            minimum_protocol_version=cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
            http_version=cloudfront.HttpVersion.HTTP2_AND_3,
            enable_ipv6=True,
            price_class=cloudfront.PriceClass.PRICE_CLASS_100,
            default_root_object="index.html",
            comment="rickrod.fit static site",
            default_behavior=cloudfront.BehaviorOptions(
                origin=origin,
                viewer_protocol_policy=cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
                allowed_methods=cloudfront.AllowedMethods.ALLOW_GET_HEAD,
                cached_methods=cloudfront.CachedMethods.CACHE_GET_HEAD,
                cache_policy=cloudfront.CachePolicy.USE_ORIGIN_CACHE_CONTROL_HEADERS,
                response_headers_policy=headers,
                compress=True,
                function_associations=[
                    cloudfront.FunctionAssociation(
                        function=rewrite,
                        event_type=cloudfront.FunctionEventType.VIEWER_REQUEST,
                    )
                ],
            ),
            error_responses=[
                cloudfront.ErrorResponse(
                    http_status=403,
                    response_http_status=404,
                    response_page_path="/404.html",
                    ttl=Duration.minutes(5),
                ),
                cloudfront.ErrorResponse(
                    http_status=404,
                    response_http_status=404,
                    response_page_path="/404.html",
                    ttl=Duration.minutes(5),
                ),
            ],
        )
        return distribution

    def _dns(self, config: Config, zone: route53.IHostedZone) -> None:
        if config.cutover_stage == "pre":
            # The new zone agrees with the current site. Switching
            # nameservers does not move the apex off DigitalOcean.
            # There is no AAAA record: the droplet address we were given
            # is IPv4. CloudFront's own IPv6 comes with the live aliases.
            for record_id, record_name in (("ApexPre", None), ("WwwPre", "www")):
                route53.ARecord(
                    self,
                    record_id,
                    zone=zone,
                    record_name=record_name,
                    target=route53.RecordTarget.from_ip_addresses(config.analytics_ip),
                    ttl=Duration.seconds(60),
                )
        else:
            alias = route53.RecordTarget.from_alias(targets.CloudFrontTarget(self.distribution))
            for record_id, record_name, record_type in (
                ("ApexA", None, route53.ARecord),
                ("ApexAaaa", None, route53.AaaaRecord),
                ("WwwA", "www", route53.ARecord),
                ("WwwAaaa", "www", route53.AaaaRecord),
            ):
                record_type(self, record_id, zone=zone, record_name=record_name, target=alias)

        # Emitted in both stages. The cloudfront.net name is how the site
        # is tested before the apex points at it.
        cdk.CfnOutput(self, "BucketName", value=self.bucket.bucket_name)
        cdk.CfnOutput(self, "DistributionId", value=self.distribution.distribution_id)
        cdk.CfnOutput(self, "DistributionDomainName", value=self.distribution.distribution_domain_name)
