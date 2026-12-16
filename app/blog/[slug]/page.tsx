import Link from "next/link";
import { notFound } from "next/navigation";
import { PostBody } from "@/components/mdx";
import { Shell } from "@/components/shell";
import { pageMetadata } from "@/lib/metadata";
import { formatDate, getPost, getVisiblePosts, tagLabel } from "@/lib/posts";

export function generateStaticParams() {
  return getVisiblePosts().map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}/`,
    noIndex: post.draft,
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-faint">
          <Link className="underline underline-offset-4" href="/blog/">
            Blog
          </Link>
          {" · "}
          {formatDate(post.date)}
          {" · "}
          {post.readingMinutes} min
        </p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl tracking-tight text-balance sm:text-6xl">{post.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{post.description}</p>
        <ul className="mt-4 flex flex-wrap gap-3" aria-label="Tags">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Link className="font-mono text-xs uppercase tracking-[0.14em] text-accent underline underline-offset-4" href={`/blog/tag/${tag}/`}>
                {tagLabel(tag)}
              </Link>
            </li>
          ))}
        </ul>
        {post.draft ? (
          <p className="mt-8 max-w-2xl border border-note-line bg-note px-4 py-3 text-sm" role="note">
            Draft outline. Not a finished post, and not included in the RSS feed or the sitemap.
          </p>
        ) : null}
        <div className="mt-10">
          <PostBody source={post.body} />
        </div>
      </Shell>
    </main>
  );
}
