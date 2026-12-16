import { SITE_NAME, SITE_UPDATED, SITE_URL, defaultDescription } from "@/content/site";
import type { Post } from "@/lib/posts";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function rfc822(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toUTCString();
}

/**
 * RSS 2.0 for published posts. Drafts are omitted by the caller.
 * The file is generated at build time by app/feed.xml/route.ts.
 */
export function buildFeed(posts: Post[]): string {
  const self = `${SITE_URL}/feed.xml`;
  const updated = posts[0]?.date ?? SITE_UPDATED;
  const items = posts
    .map((post) => {
      const link = `${SITE_URL}/blog/${post.slug}/`;
      const categories = post.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${rfc822(post.date)}</pubDate>
      <description>${escapeXml(post.description)}</description>
${categories}
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}/</link>
    <description>${escapeXml(defaultDescription)}</description>
    <language>en-us</language>
    <lastBuildDate>${rfc822(updated)}</lastBuildDate>
    <atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}
