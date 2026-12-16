import Link from "next/link";
import { Shell } from "@/components/shell";
import { showDrafts } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { formatDate, getTags, getVisiblePosts, tagLabel } from "@/lib/posts";

export const metadata = pageMetadata({
  title: "Blog",
  description: "Notes from Rick Rodness on building software and the infrastructure under it.",
  path: "/blog/",
});

export default function BlogPage() {
  const posts = getVisiblePosts();
  const tags = getTags(posts);

  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Blog</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">Notes</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Notes on building. {showDrafts ? "Drafts are marked and still listed." : "Drafts stay off this page."} Published posts are in the{" "}
          <Link className="underline underline-offset-4" href="/feed.xml">
            RSS feed
          </Link>
          .
        </p>
        {tags.length > 0 ? (
          <ul className="mt-8 flex flex-wrap gap-3" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/blog/tag/${tag}/`}
                  className="inline-flex min-h-11 items-center border border-line px-3 font-mono text-xs uppercase tracking-[0.14em] hover:border-accent"
                >
                  {tagLabel(tag)}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {posts.length === 0 ? (
          <p className="mt-12 max-w-xl text-lg">Notes from building will land here.</p>
        ) : (
          <ol className="mt-12 border-b border-line">
            {posts.map((post) => (
              <li key={post.slug} className="border-t border-line">
                <Link href={`/blog/${post.slug}/`} className="group block py-7">
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-faint">
                    {formatDate(post.date)}
                    {post.draft ? " · Draft" : ""}
                    {" · "}
                    {post.tags.map(tagLabel).join(", ")}
                  </span>
                  <span className="mt-2 block font-serif text-3xl tracking-tight group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">
                    {post.title}
                  </span>
                  <span className="mt-2 block max-w-2xl text-muted">{post.description}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Shell>
    </main>
  );
}
