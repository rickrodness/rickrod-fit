import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { pageMetadata } from "@/lib/metadata";
import { formatDate, getTags, getVisiblePosts, tagLabel } from "@/lib/posts";

export function generateStaticParams() {
  return getTags(getVisiblePosts()).map((tag) => ({ tag }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const label = tagLabel(tag);
  const posts = getVisiblePosts().filter((post) => post.tags.includes(tag));
  return pageMetadata({
    title: label,
    description: `Posts tagged ${label}.`,
    path: `/blog/tag/${tag}/`,
    noIndex: posts.length === 0 || posts.every((post) => post.draft),
  });
}

export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const posts = getVisiblePosts().filter((post) => post.tags.includes(tag));
  if (posts.length === 0) notFound();
  const label = tagLabel(tag);

  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          <Link className="underline underline-offset-4" href="/blog/">
            Blog
          </Link>
        </p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">{label}</h1>
        <ol className="mt-10 border-b border-line">
          {posts.map((post) => (
            <li key={post.slug} className="border-t border-line py-6">
              <Link href={`/blog/${post.slug}/`} className="group block">
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-faint">
                  {formatDate(post.date)}
                  {post.draft ? " · Draft" : ""}
                </span>
                <span className="mt-2 block font-serif text-3xl tracking-tight group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">
                  {post.title}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Shell>
    </main>
  );
}
