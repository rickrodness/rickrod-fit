import { getPublishedPosts } from "@/lib/posts";
import { buildFeed } from "@/lib/rss";

export const dynamic = "force-static";

export function GET() {
  const xml = buildFeed(getPublishedPosts());
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
