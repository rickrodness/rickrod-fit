# Architecture

This is the reasoning behind phase 1, written so it can be explained in an interview. The commands and the cutover checklist are in the repository README.

## The shape

A browser asks Route 53 for `rickrod.fit`. After the live cutover, the apex is an alias to a CloudFront distribution. CloudFront terminates TLS, redirects HTTP to HTTPS, and runs a viewer-request function. The function sends `www.rickrod.fit` to the apex and rewrites a clean path such as `/about/` to the object `about/index.html`. CloudFront then signs a GET to a private S3 bucket with Origin Access Control and returns the object with a security-headers policy.

GitHub Actions on `main` assumes an IAM role with OIDC, syncs `out/` to that bucket, and creates one invalidation. There is no Next.js server, no load balancer, and no long-lived access key.

The stacks are split on purpose:

| Stack | Region | What it owns |
| --- | --- | --- |
| `RickrodDns` | us-east-2 | The hosted zone, the `analytics` record, optional extra A records |
| `RickrodCert` | us-east-1 | The ACM certificate for the apex and `www` |
| `RickrodSite` | us-east-2 | The bucket, the distribution, the function, apex and `www` DNS |
| `RickrodCicd` | us-east-2 | The GitHub OIDC provider and the deploy role |
| `RickrodBudget` | us-east-2 | A $10 monthly cost budget |

Route 53 and IAM and CloudFront are global services. The stack region is where the CloudFormation stack lives. The certificate is the exception that is actually regional, and CloudFront will only read it from us-east-1.

## Why a static export

The site is content: pages, a few MDX posts, a PDF. None of that needs a server on the request path. `output: 'export'` writes HTML, CSS, and JS into `out/` at build time. Server Components run during `next build`, which is how the blog reads files from `content/blog/` without a production Node process.

That choice removes a class of work: patching a server, sizing an instance, and paying for an always-on compute service. It also sets a boundary. There is no contact-form API in this phase, because a static host cannot run one. The form opens a `mailto:` link. A later phase can add a Lambda or a third-party form without changing the page structure.

`trailingSlash: true` is paired with the CloudFront function. Next writes `/about/index.html` rather than `/about.html`. The function appends `index.html`. If the Next config changes, the function has to change with it. The Node test in `infra/functions/` locks the rewrite behavior.

Cache Components are off. Next.js 16 turns them on in a fresh app, and they are not supported with a static export.

## Why the bucket is private

S3 website hosting is the old way to serve a static site. It is HTTP-only, and the usual setup makes the bucket public. This bucket has Block Public Access on, SSE-S3 encryption, a policy that denies non-TLS requests, and no website configuration. CloudFront is the only reader.

Origin Access Control is the current mechanism. CloudFront signs each origin request with SigV4 (`SigningBehavior: always`). The bucket policy allows `s3:GetObject` only when the source is this distribution. Origin Access Identity is the older version of the same idea. New distributions should use OAC.

The bucket name is generated. Bucket names are a global namespace, and a fixed name makes the bucket painful to replace. The name is a stack output, which is what the GitHub variable is set from.

Versioning is on so a bad sync can be repaired by copying an older object version back. Noncurrent versions expire after 30 days so the safety net cannot grow the bill. The bucket is retained if the stack is deleted. Emptying it is a deliberate second step.

A missing key comes back as 403, not 404. With Block Public Access, S3 will not tell an anonymous caller (or a caller who is not allowed to list) whether the key is absent or merely forbidden. The distribution maps both 403 and 404 to `/404.html` and sets the viewer status to 404, with a five-minute error cache so a page published moments ago is not stuck as a 404 for a day. The tradeoff: a real bucket-policy bug looks like a missing page. That is better than leaking the key list.

## Why CloudFront is configured this way

HTTPS only. The viewer protocol policy redirects HTTP. The minimum protocol is TLS 1.2 (`TLSv1.2_2021`). HTTP/2 and HTTP/3 are both on. Compression is on. The cache policy is the AWS managed policy `UseOriginCacheControlHeaders`, so the `Cache-Control` metadata from the sync script is what browsers and the edge actually honor. HTML, the feed, the sitemap, and `robots.txt` are `max-age=0, must-revalidate`. Files under `_next/static` are hashed, so they are `max-age=31536000, immutable`. Everything else, including the resume PDF and the share image, is one day.

The price class is 100: United States, Canada, Europe, and Israel. A portfolio does not need every edge location. Price class All costs more for traffic outside those regions and does not make the site faster for the people this one is for.

The certificate is attached with SNI, which is the default. A dedicated IP (the old VIP option) costs hundreds of dollars a month.

The response headers policy sets:

- HSTS for two years, including subdomains, with the preload token. The header does not submit the domain to the preload list. That is a separate manual step, and it should wait until every hostname in the zone has HTTPS, because `includeSubDomains` is sticky in browsers.
- Content-Security-Policy. `script-src` allows `'unsafe-inline'` because the static export inlines Next's bootstrap and the theme script that prevents a flash of the wrong theme. A static host cannot set a per-request nonce, and a hash would change every build. `style-src` allows `'unsafe-inline'` for the few style attributes Next emits. `frame-ancestors 'none'` and `form-action` limited to `'self'` and `mailto:` match what the pages actually do.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `X-Frame-Options: DENY`, for clients that do not read `frame-ancestors`.
- `Permissions-Policy` that turns off camera, microphone, geolocation, and the other powerful features this site does not use.

`X-XSS-Protection` is not set. It is obsolete, and the old filter has caused bugs.

The viewer-request function returns the www redirect itself. That response does not go through the headers policy, so the function sets HSTS and `nosniff` on the redirect. One distribution serves both names. A second distribution just to redirect `www` would be another bill line for the same job.

There is no access log and no WAF. Logs are useful and they are another bucket plus storage. A WAF web ACL is about $5 a month before any rules. Both are reasonable later, after the $10 budget has a few quiet months of real data. They are the wrong default for phase 1.

## Why the certificate is in another region

ACM certificates are regional. CloudFront's control plane only accepts a certificate from us-east-1, even though the bucket is in us-east-2 and the distribution itself is global. `RickrodCert` is a stack in us-east-1. It takes the hosted zone from `RickrodDns` through a cross-region reference and writes the DNS validation CNAMEs into that zone.

Those CNAMEs are not on the public internet until this zone is authoritative, or until they are copied into the DNS host that is authoritative today. CloudFront will not attach a certificate that is still `PENDING_VALIDATION`, and the CloudFormation deploy waits until ACM reports `ISSUED`. That is why the README says to copy the CNAME while the cert deploy is waiting, not after it has already failed.

Bootstrap has to exist in both regions. CDK keeps a small toolkit stack in each one.

## Why DNS is a new zone, and why there are two stages

The registrar is unknown, and the domain already serves a live site on DigitalOcean. Creating a hosted zone does not change who the world asks. Only a nameserver change at the registrar does. The zone is retained on stack delete so a `cdk destroy` cannot drop the domain. It still costs $0.50 a month until someone deletes it by hand.

`cutoverStage` decides what the apex and `www` point at.

- `pre`, the default: A records to the DigitalOcean IPv4, TTL 60 seconds. The new zone agrees with the current site. Switching nameservers does not move the website. There is no AAAA record in this stage because the address we have is IPv4.
- `live`: A and AAAA aliases to CloudFront. This is the step that publishes the portfolio on the apex.

The distribution is created in both stages, with both names on the certificate, so it can be opened on its `cloudfront.net` hostname before any public DNS moves.

`analytics` is an A record to the same IPv4 in both stages. The CSE 135 app stays on that server and moves from the apex to `analytics.rickrod.fit`. The server has to present a certificate for that name. DNS alone will not make HTTPS work if Nginx only knows the apex.

There is no CAA record. A CAA that allows only `amazon.com` would block Let's Encrypt renewals on the DigitalOcean host. If CAA is added later, it needs both `amazon.com` and `letsencrypt.org`.

MX and TXT records are not invented here. They have to be copied from the current zone before the nameserver change, or mail and verification records disappear. Extra A records for names such as `reporting` and `collector` can be passed as `-c extraARecords=reporting=IP,collector=IP`.

The placeholder IP `203.0.113.10` is from the documentation range (TEST-NET-3). `cdk synth` against a real account refuses it, and refuses the placeholder budget email. CI synths with account `123456789012` only when no credentials are present, so the tests and the pull-request workflow can run without an AWS account.

## Why the deploy role is that narrow

GitHub Actions requests a token from `token.actions.githubusercontent.com` and calls `AssumeRoleWithWebIdentity`. The trust policy is `StringEquals` on two claims:

- `aud` is `sts.amazonaws.com`
- `sub` is `repo:rickrodness/rickrod-fit:ref:refs/heads/main`

`StringLike` with a wildcard would let pull requests or other branches deploy. They cannot. The role's identity policy is three statements: list this bucket (and read its region, which the AWS CLI asks for), get/put/delete objects in this bucket, and create or read an invalidation on this distribution. List is granted on the bucket ARN. Object actions are granted on the object ARN. There is no `s3:*`, no `iam:*`, and no `Resource: "*"`.

The OIDC provider thumbprints are pinned so `cdk synth` does not have to call GitHub. IAM no longer uses the thumbprint to validate GitHub's certificate. CloudFormation still requires the property. An account can only have one provider for that URL. If one already exists, pass its ARN and the stack imports it instead of creating a second one.

CDK also creates a small custom-resource role so it can register that provider. GitHub does not assume that role. The tests look for the web-identity role specifically.

Content deploys are not `cdk deploy`. A CDK `BucketDeployment` custom resource would upload files with a Lambda during infrastructure deploys, which couples a content change to a stack update and makes the cache-control split harder to see. The sync script is the deploy. Cache headers are set there, in one place, and the same script runs from a Mac or from Actions.

## Why the budget is account-wide and small

The budget is $10 a month, with email at 50%, 80%, and 100% of actual spend, and at 100% of forecasted spend. Budgets at this size are free.

It is not filtered by the `Project=rickrod-fit` tag. A tag filter does nothing until that tag is activated as a cost-allocation tag in Billing, and activation lags. On a quiet or dedicated account, total spend is the number that matters. On a noisy account, raise the amount or the alarm fires on the first day.

The expensive things this design refuses are the ones that would blow a $10 budget by themselves: NAT gateways, load balancers, a WAF web ACL, and a dedicated CloudFront IP.

## What is left for later

The contact form does not submit anywhere. A next phase can put an API Gateway and a Lambda, or a mail service, behind it. The page already explains that the button opens an email client.

Life OS, the GitHub and Strava dashboards, is a case-study placeholder. It is not a stack yet.

Access logs and a WAF are the two security additions that are easy to justify once the bill is understood. Neither belongs in the first deploy.
