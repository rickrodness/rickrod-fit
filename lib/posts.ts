import "server-only";

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { showDrafts } from "@/content/site";

const POSTS_DIR = path.join(process.cwd(), "content", "blog");

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  draft: boolean;
  body: string;
  readingMinutes: number;
};

const TAG_LABELS: Record<string, string> = {
  aws: "AWS",
  cdk: "CDK",
  nextjs: "Next.js",
};

export function tagLabel(tag: string): string {
  return TAG_LABELS[tag] ?? tag;
}

function readingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function assertPost(slug: string, data: Record<string, unknown>, body: string): Post {
  const title = data.title;
  const description = data.description;
  const date = data.date;
  const tags = data.tags;
  const draft = data.draft === true;

  if (typeof title !== "string" || title.length === 0) {
    throw new Error(`content/blog/${slug}.mdx is missing a title`);
  }
  if (typeof description !== "string" || description.length === 0) {
    throw new Error(`content/blog/${slug}.mdx is missing a description`);
  }
  // gray-matter parses an unquoted YAML date as a Date, not a string.
  const dateString =
    typeof date === "string"
      ? date
      : date instanceof Date && !Number.isNaN(date.getTime())
        ? date.toISOString().slice(0, 10)
        : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    throw new Error(`content/blog/${slug}.mdx needs a date in YYYY-MM-DD form`);
  }
  if (!Array.isArray(tags) || tags.length === 0 || tags.some((tag) => typeof tag !== "string")) {
    throw new Error(`content/blog/${slug}.mdx needs a non-empty tags list`);
  }

  return {
    slug,
    title,
    description,
    date: dateString,
    tags,
    draft,
    body,
    readingMinutes: readingMinutes(body),
  };
}

/**
 * Reads MDX at build time. Static export runs Server Components during
 * `next build`, so this never executes on a request in production.
 */
export function getAllPosts(): Post[] {
  if (!fs.existsSync(POSTS_DIR)) return [];

  const files = fs.readdirSync(POSTS_DIR).filter((file) => file.endsWith(".mdx"));
  const posts = files.map((file) => {
    const slug = file.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
    const { data, content } = matter(raw);
    return assertPost(slug, data, content);
  });

  return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** Drafts included only when content/site.ts sets showDrafts. */
export function getVisiblePosts(): Post[] {
  return getAllPosts().filter((post) => showDrafts || !post.draft);
}

/** Published posts only. RSS and the sitemap use this, not the visible list. */
export function getPublishedPosts(): Post[] {
  return getAllPosts().filter((post) => !post.draft);
}

export function getPost(slug: string): Post | undefined {
  const post = getAllPosts().find((entry) => entry.slug === slug);
  if (!post) return undefined;
  if (post.draft && !showDrafts) return undefined;
  return post;
}

export function getTags(posts: Post[]): string[] {
  return [...new Set(posts.flatMap((post) => post.tags))].sort();
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
