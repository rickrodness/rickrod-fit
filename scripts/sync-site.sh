#!/usr/bin/env bash
# Publish out/ to the private bucket and invalidate CloudFront.
#
# Credentials come from the environment. On a Mac that is the rick admin
# profile. In GitHub Actions it is the OIDC deploy role. This script does
# not read or store keys.
#
# Cache-Control is object metadata, which the CloudFront cache policy
# honors. Hashed files under _next/static can be cached for a year.
# HTML, the feed, the sitemap, and robots.txt must revalidate.
#
# `aws s3 sync --delete` does not delete keys excluded by the filters
# (AWS CLI documents that). Each sync below owns one class of object, so
# a removed HTML page is deleted and a removed hashed chunk is deleted,
# without the two syncs erasing each other.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${OUT:-$ROOT/out}"

: "${AWS_S3_BUCKET:?Set AWS_S3_BUCKET to the SiteBucket output.}"
: "${AWS_CLOUDFRONT_DISTRIBUTION_ID:?Set AWS_CLOUDFRONT_DISTRIBUTION_ID to the distribution output.}"

export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-2}"
export AWS_REGION="${AWS_REGION:-$AWS_DEFAULT_REGION}"

for required in index.html 404.html feed.xml sitemap.xml robots.txt; do
  if [[ ! -f "$OUT/$required" ]]; then
    echo "Missing $OUT/$required. Run npm run build first." >&2
    exit 1
  fi
done

aws s3 sync "$OUT/_next/static" "s3://${AWS_S3_BUCKET}/_next/static" \
  --delete \
  --only-show-errors \
  --cache-control "public,max-age=31536000,immutable"

aws s3 sync "$OUT" "s3://${AWS_S3_BUCKET}" \
  --delete \
  --only-show-errors \
  --exclude "_next/static/*" \
  --exclude "*.html" \
  --exclude "feed.xml" \
  --exclude "sitemap.xml" \
  --exclude "robots.txt" \
  --cache-control "public,max-age=86400"

aws s3 sync "$OUT" "s3://${AWS_S3_BUCKET}" \
  --delete \
  --only-show-errors \
  --exclude "*" \
  --include "*.html" \
  --cache-control "public,max-age=0,must-revalidate" \
  --content-type "text/html; charset=utf-8"

aws s3 cp "$OUT/feed.xml" "s3://${AWS_S3_BUCKET}/feed.xml" \
  --only-show-errors \
  --cache-control "public,max-age=0,must-revalidate" \
  --content-type "application/rss+xml; charset=utf-8"

aws s3 sync "$OUT" "s3://${AWS_S3_BUCKET}" \
  --only-show-errors \
  --exclude "*" \
  --include "sitemap.xml" \
  --include "robots.txt" \
  --cache-control "public,max-age=0,must-revalidate"

# /* is a single invalidation path for billing purposes.
aws cloudfront create-invalidation \
  --distribution-id "$AWS_CLOUDFRONT_DISTRIBUTION_ID" \
  --paths "/*" \
  --output text \
  --query "Invalidation.Id"

echo "Published s3://${AWS_S3_BUCKET} and invalidated ${AWS_CLOUDFRONT_DISTRIBUTION_ID}."
