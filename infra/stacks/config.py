"""Context values for the CDK app.

`cdk synth` and `cdk deploy` load infra/cdk.json, then apply `-c key=value`
overrides. Tests construct an App with an explicit context and never read
the developer's real account.

The placeholder account is only for synthesis without credentials (CI).
A real account plus the documentation IP, or the placeholder budget email,
fails the synth on purpose. That is cheaper than pointing analytics.rickrod.fit
at TEST-NET-3.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass

import aws_cdk as cdk

DOMAIN = "rickrod.fit"
PRIMARY_REGION = "us-east-2"
CERT_REGION = "us-east-1"
GITHUB_REPOSITORY = "rickrodness/rickrod-fit"
GITHUB_SUBJECT = f"repo:{GITHUB_REPOSITORY}:ref:refs/heads/main"
GITHUB_OIDC_URL = "https://token.actions.githubusercontent.com"

# IAM stopped checking these, but CloudFormation still requires the property.
# Pinning them lets synth run without calling GitHub.
GITHUB_OIDC_THUMBPRINTS = (
    "6938fd4d98bab03faadb97b34396831e3780aea1",
    "1c58a3a8518e8759bf075b76b750d4f2df264fcd",
)

PLACEHOLDER_ACCOUNT = "123456789012"
PLACEHOLDER_ANALYTICS_IP = "203.0.113.10"
PLACEHOLDER_BUDGET_EMAIL = "TODO_SET_BUDGET_EMAIL@example.com"

_IPV4 = re.compile(r"(?:\d{1,3}\.){3}\d{1,3}")
_LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?")


@dataclass(frozen=True)
class Config:
    account: str
    analytics_ip: str
    budget_email: str
    cutover_stage: str
    extra_a_records: tuple[tuple[str, str], ...]
    github_oidc_provider_arn: str | None
    domain: str = DOMAIN
    primary_region: str = PRIMARY_REGION
    cert_region: str = CERT_REGION
    github_subject: str = GITHUB_SUBJECT

    @property
    def www_domain(self) -> str:
        return f"www.{self.domain}"

    @property
    def analytics_is_placeholder(self) -> bool:
        return self.analytics_ip == PLACEHOLDER_ANALYTICS_IP


def load_config(app: cdk.App) -> Config:
    account = str(app.node.try_get_context("account") or os.getenv("CDK_DEFAULT_ACCOUNT") or PLACEHOLDER_ACCOUNT)
    analytics_ip = str(app.node.try_get_context("analyticsIp") or PLACEHOLDER_ANALYTICS_IP)
    budget_email = str(app.node.try_get_context("budgetEmail") or PLACEHOLDER_BUDGET_EMAIL)
    cutover_stage = str(app.node.try_get_context("cutoverStage") or "pre")
    extra_raw = str(app.node.try_get_context("extraARecords") or "")
    oidc_arn = str(app.node.try_get_context("githubOidcProviderArn") or "").strip() or None

    validate_ipv4(analytics_ip, "analyticsIp")
    if "@" not in budget_email or budget_email.startswith("@") or budget_email.endswith("@"):
        raise ValueError(f"budgetEmail is not an email address: {budget_email}")
    if cutover_stage not in {"pre", "live"}:
        raise ValueError("cutoverStage must be 'pre' or 'live'")

    # CI synths with the placeholder account. A real deploy resolves the
    # account from the AWS profile, and these placeholders would ship.
    if account != PLACEHOLDER_ACCOUNT:
        if analytics_ip == PLACEHOLDER_ANALYTICS_IP:
            raise ValueError(
                "Refusing to synthesize a real account with the placeholder "
                "analytics IP 203.0.113.10. Pass -c analyticsIp=YOUR.DIGITALOCEAN.IP"
            )
        if budget_email == PLACEHOLDER_BUDGET_EMAIL:
            raise ValueError(
                "Refusing to synthesize a real account with the placeholder "
                "budget email. Pass -c budgetEmail=you@example.com"
            )

    return Config(
        account=account,
        analytics_ip=analytics_ip,
        budget_email=budget_email,
        cutover_stage=cutover_stage,
        extra_a_records=parse_extra_a_records(extra_raw),
        github_oidc_provider_arn=oidc_arn,
    )


def validate_ipv4(value: str, label: str) -> None:
    if not _IPV4.fullmatch(value):
        raise ValueError(f"{label} must be an IPv4 address, got {value!r}")
    octets = [int(part) for part in value.split(".")]
    if any(octet > 255 for octet in octets) or value == "0.0.0.0":
        raise ValueError(f"{label} is not a usable IPv4 address: {value}")


def parse_extra_a_records(raw: str) -> tuple[tuple[str, str], ...]:
    """Parse `reporting=203.0.113.10,collector=203.0.113.10`.

    Names are relative to the zone. `analytics` and `www` are reserved
    because the stacks already create them. MX and TXT records are not
    accepted here; add those in the console before the nameserver change.
    """

    text = raw.strip()
    if not text:
        return ()

    records: list[tuple[str, str]] = []
    seen: set[str] = set()
    reserved = {"analytics", "www", "rickrod", DOMAIN, f"www.{DOMAIN}"}
    for part in text.split(","):
        if "=" not in part:
            raise ValueError(f"extraARecords entry {part!r} must look like name=ipv4")
        name, ip = (piece.strip() for piece in part.split("=", 1))
        name = name.rstrip(".").lower()
        if name in reserved or not _LABEL.fullmatch(name):
            raise ValueError(
                f"extraARecords name {name!r} is reserved or not a single DNS label. "
                "Use a relative name such as reporting."
            )
        validate_ipv4(ip, f"extraARecords {name}")
        if name in seen:
            raise ValueError(f"extraARecords lists {name} twice")
        seen.add(name)
        records.append((name, ip))
    return tuple(records)
