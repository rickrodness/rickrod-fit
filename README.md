# rickrod.fit

Personal site for Rick Rodness. Phase 1 is a static Next.js portfolio and the AWS infrastructure that will serve it. Nothing in this repository deploys itself to AWS. The first deploy is a command Rick runs from his Mac.

The live domain still points at the existing DigitalOcean server. Creating the Route 53 zone does not change that. The cutover checklist below is the part that does, and it is written so the current site and `analytics.rickrod.fit` keep working.

## Architecture

```mermaid
flowchart TB
  browser[Browser]
  zone[Route 53 zone rickrod.fit]
  dist[CloudFront HTTPS HTTP/2 and HTTP/3]
  fn[Viewer-request function]
  bucket[Private S3 bucket us-east-2]
  cert[ACM certificate us-east-1]
  do[DigitalOcean analytics app]
  gha[GitHub Actions on main]
  role[IAM deploy role via OIDC]

  browser --> zone
  zone -->|apex and www, after cutover| dist
  zone -->|analytics A record| do
  dist --> fn
  dist -->|Origin Access Control| bucket
  cert --- dist
  gha -->|AssumeRoleWithWebIdentity| role
  role -->|s3 sync out/| bucket
  role -->|CreateInvalidation| dist
```

A request, after the live cutover: Route 53 aliases the apex to CloudFront. CloudFront terminates TLS, redirects HTTP to HTTPS, and runs a small function that sends `www` to the apex and rewrites `/about/` to `about/index.html`. The function then lets CloudFront fetch the object from a private S3 bucket with Origin Access Control. GitHub Actions on `main` assumes a role that can sync that bucket and invalidate that distribution, and nothing else.

Why each of those choices exists is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Local development

Requirements: Node.js 22 (20.9 or newer works), npm, Python 3.12.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The site is dark by default. The header toggles a light theme and stores the choice in `localStorage`.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run build` writes the static site to `out/`. `output: 'export'` means there is no Next.js server in production.

Infrastructure checks:

```bash
cd infra
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pytest
```

Install the CDK CLI once (`npm install -g aws-cdk@2.1151.0`, the version paired with `aws-cdk-lib==2.279.0`) and, with the virtualenv still active, run:

```bash
cdk synth
```

`cdk synth` has to run inside the virtualenv. The app is `python3 app.py`, and that interpreter needs `aws-cdk-lib`.

Personal content lives in `content/`. Components read those files. See [Add a blog post or a project](#add-a-blog-post-or-a-project).

## First deploy from a Mac

Use an IAM administrator user or role, not the account root user. Root credentials cannot be scoped, and a mistake with them is harder to contain. Name the AWS CLI profile `rick`:

```bash
aws configure --profile rick
export AWS_PROFILE=rick
```

Confirm the identity before bootstrap:

```bash
aws sts get-caller-identity --profile rick
```

The certificate stack is in `us-east-1` because CloudFront only attaches certificates from that region. The bucket, the zone, and the deploy role are in `us-east-2`. Bootstrap both:

```bash
cd infra
source .venv/bin/activate
cdk bootstrap aws://ACCOUNT/us-east-1 aws://ACCOUNT/us-east-2 --profile rick
```

Replace `ACCOUNT` with the 12-digit account id from `get-caller-identity`.

Deploy the zone and the certificate before the distribution. Pass the real DigitalOcean IPv4 and a real budget email. The defaults in `cdk.json` are placeholders. A synth against a real account refuses `203.0.113.10` and `TODO_SET_BUDGET_EMAIL@example.com` on purpose.

```bash
cdk deploy RickrodDns RickrodCert --profile rick \
  -c analyticsIp=YOUR.DIGITALOCEAN.IP \
  -c budgetEmail=you@example.com \
  -c cutoverStage=pre
```

`RickrodCert` does not finish until ACM can see the validation CNAME on the public internet. That record is created in the new Route 53 zone, which is not authoritative yet. While the deploy is waiting, copy the CNAME into the DNS host that is authoritative today (see the checklist). When the certificate status is `ISSUED`, the deploy completes.

Then deploy the rest, still in `pre`. In `pre`, apex and `www` in the new zone point at the DigitalOcean IP, same as the live site. The CloudFront distribution exists so it can be tested on its `cloudfront.net` hostname.

```bash
cdk deploy --all --profile rick \
  -c analyticsIp=YOUR.DIGITALOCEAN.IP \
  -c budgetEmail=you@example.com \
  -c cutoverStage=pre
```

Build the site and publish once with the admin profile. Later, GitHub Actions uses the narrower role.

```bash
cd ..
npm run build
export AWS_PROFILE=rick
export AWS_REGION=us-east-2
export AWS_S3_BUCKET=BUCKET_NAME_OUTPUT
export AWS_CLOUDFRONT_DISTRIBUTION_ID=DISTRIBUTION_ID_OUTPUT
./scripts/sync-site.sh
```

Open the `DistributionDomainName` output over HTTPS before changing any nameserver. Pass the same `-c` values on every later deploy. If you omit `analyticsIp`, a real account will fail the synth instead of silently reverting the record to the placeholder.

An account can only have one IAM OIDC provider for `token.actions.githubusercontent.com`. If the deploy says the provider already exists, import it:

```bash
cdk deploy RickrodCicd --profile rick \
  -c githubOidcProviderArn=arn:aws:iam::ACCOUNT:oidc-provider/token.actions.githubusercontent.com \
  -c analyticsIp=YOUR.DIGITALOCEAN.IP \
  -c budgetEmail=you@example.com
```

## GitHub repository variables

After the first deploy, in the GitHub repo: Settings, Secrets and variables, Actions, Variables. These are variables, not secrets. There is no access key.

| Variable | Stack output |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | `RickrodCicd` `DeployRoleArn` |
| `AWS_S3_BUCKET` | `RickrodSite` `BucketName` |
| `AWS_CLOUDFRONT_DISTRIBUTION_ID` | `RickrodSite` `DistributionId` |

The trust policy allows `repo:rickrodness/rickrod-fit:ref:refs/heads/main` only. Renaming the repo or deploying from another branch will fail the assume-role call until the CDK context and the stack are updated.

Pushes to `main` build `out/`, assume the role, sync with the cache headers in `scripts/sync-site.sh`, and invalidate `/*`. If any of the three variables is missing, the deploy job prints a notice and exits successfully. That keeps CI green before the first real deploy.

## DNS cutover checklist

The domain currently points at the DigitalOcean server. The registrar is unknown, so the nameserver change is a manual step. Do it last.

`cutoverStage=pre` is the safe default. Apex and `www` in the new zone point at the same IPv4 as `analytics`. Switching nameservers in that state does not move the website. `cutoverStage=live` is the step that points apex and `www` at CloudFront. `analytics` points at the DigitalOcean IP in both stages.

1. Inventory the live DNS. Export every record from the current host: apex, `www`, MX, TXT, CAA, and every subdomain (`analytics`, `reporting`, `collector`, anything else). This app creates `analytics`, and apex/`www`. Anything you do not copy stops resolving when the nameservers change.
2. Put the DigitalOcean IPv4 in `-c analyticsIp=...`. Do not deploy `203.0.113.10`. It is a documentation address.
3. On the server, before the switch, answer for `analytics.rickrod.fit` on HTTPS. A DNS record is not enough if Nginx only has a certificate and a `server_name` for the apex. Check with `curl --resolve analytics.rickrod.fit:443:THE_IP https://analytics.rickrod.fit/`.
4. `cdk bootstrap` both regions, then `cdk deploy RickrodDns RickrodCert` with `-c cutoverStage=pre` and the real IP and email. Copy the ACM validation CNAME from the new zone into the current DNS host while the cert deploy is waiting. `aws acm describe-certificate --region us-east-1` shows the name and value. Wait until the status is `ISSUED`.
5. Deploy the remaining stacks with `--all` and `cutoverStage=pre`. Add any extra A records before the nameserver change, for example `-c extraARecords=reporting=THE_IP,collector=THE_IP`. MX and TXT are not created by this app. Add those in the Route 53 console if they exist today. Do not add a CAA record that allows only `amazon.com`. The analytics host likely renews with Let's Encrypt, and that CAA would block the renewal. If you add CAA later, allow both `amazon.com` and `letsencrypt.org`.
6. Read `NameServers` from the `RickrodDns` output. Do not change the registrar yet. Smoke-test the distribution on its `cloudfront.net` hostname.
7. At the current DNS host, lower TTLs on the apex, `www`, and any record you copied to 60–300 seconds. Wait out the previous TTL. The pre-cutover zone already agrees with the current apex, so a long cache still reaches the same server. The short TTL matters for the later flip to CloudFront, and for fixing a record you forgot.
8. Change the registrar nameservers to the four Route 53 name servers. This is the moment public DNS moves. With `cutoverStage=pre`, `https://rickrod.fit` should still be the current site, and `https://analytics.rickrod.fit` should be the analytics app. Check mail and any TXT-backed service. If something is missing, add it in the new zone. Do not flip nameservers back and forth.
9. Deploy again with `-c cutoverStage=live`, and the same IP and email. Apex and `www` become alias records to CloudFront. `analytics` stays on the DigitalOcean IP.
10. Verify `https://rickrod.fit` is this site, `http://` redirects to `https://`, `https://www.rickrod.fit` 301s to the apex, a missing path returns the custom 404 rather than XML, and `https://analytics.rickrod.fit` still loads. HSTS is sent with `includeSubDomains`. Every hostname in the zone needs a working HTTPS certificate before this flip, or browsers will refuse the HTTP fallback.

If you cannot add a record at the current DNS host, use the fallback: deploy `RickrodDns` with `cutoverStage=pre`, copy MX and TXT into that zone, lower TTL, switch nameservers while the apex still points at DigitalOcean, then validate the certificate and deploy the rest. The live site stays on the old server until `cutoverStage=live`.

To back out before the nameserver change, do nothing. The old DNS is still live. After the nameserver change but before `live`, the site is still DigitalOcean. After `live`, deploy `cutoverStage=pre` again and the apex returns to the DigitalOcean IP within the record TTL.

Deleting the DNS stack does not delete the hosted zone. The zone is retained so a stack delete cannot drop the domain. It costs $0.50 a month until you delete it by hand. The bucket is retained for the same reason.

## Monthly cost

Rough steady-state bill for a low-traffic portfolio in `us-east-2`, CloudFront price class 100 (United States, Canada, Europe, Israel):

| Piece | About |
| --- | --- |
| Route 53 hosted zone | $0.50 |
| Route 53 queries | under $0.10 |
| S3 storage and requests | under $0.20 |
| CloudFront | $0 to about $1. New accounts often sit in the free tier. Data transfer from S3 to CloudFront is free. |
| ACM, CloudFront Functions at this volume, Budgets | $0 |
| **Typical** | **about $1 to $3** |
| **Budget alarm** | **$10, account-wide** |

Not in this design, on purpose: a NAT gateway (about $32 before any traffic), a load balancer (about $16), a WAF web ACL (about $5 before rules), and a dedicated CloudFront IP. The distribution uses SNI. The budget is account-wide, so a noisy account will trip a $10 alarm immediately. Raise `amount` in `infra/stacks/budget_stack.py` if this account is not dedicated to the site.

## Add a blog post or a project

Posts are MDX files in `content/blog/`. Add `content/blog/my-note.mdx`:

```mdx
---
title: A title
description: One sentence for the index, the RSS item, and the meta description.
date: 2026-12-16
tags:
  - aws
draft: true
---

The body is MDX.
```

`draft: true` keeps the post out of the RSS feed and the sitemap. While `showDrafts` is `true` in `content/site.ts`, the post still renders on the blog with a Draft note. Set `showDrafts` to `false` to hide drafts. Rebuild. No component edit.

Projects are objects in `content/projects.ts`. The index and `/projects/[slug]/` pick up a new object on the next build. Home-page highlights are a separate list in `content/home.ts`. The Now page is `content/now.ts`. The public email is `CONTACT_EMAIL` in `content/site.ts`. The resume file is `public/resume/rick-rodness-resume.pdf`. Replacing the PDF does not require a code change.

## Placeholders to fill before launch

- `CONTACT_EMAIL` in `content/site.ts` (`TODO_SET_CONTACT_EMAIL@example.com`).
- `LINKEDIN_URL` in `content/site.ts`, if you want the link.
- `analyticsIp` and `budgetEmail` CDK context. The committed defaults are not real.
- `public/resume/rick-rodness-resume.pdf` is a one-page stand-in.
- The Terminal case study in `content/projects.ts`. The public README does not describe the repo.
- Life OS has no repository yet.
- `showDrafts` is `true`, so the starter post "Rebuilding rickrod.fit on AWS" is visible. It is a draft outline, and it is already excluded from RSS and the sitemap.
- Extra DNS records (MX, TXT, `reporting`, `collector`) are not in the stacks.
- GitHub Actions variables, after the first deploy. Until then the deploy workflow skips.
- The contact form has no backend. It opens a `mailto:` draft.
