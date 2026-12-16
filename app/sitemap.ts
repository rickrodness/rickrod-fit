import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { SITE_UPDATED, SITE_URL } from "@/content/site";
import { getPublishedPosts, getTags } from "@/lib/posts";

export const dynamic = "force-static";

const staticPaths = ["/", "/about/", "/projects/", "/services/", "/blog/", "/now/", "/contact/", "/resume/"];

export default function sitemap(): MetadataRoute.Sitemap {
  const updated = new Date(`${SITE_UPDATED}T00:00:00Z`);
  const pages: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    lastModified: updated,
    changeFrequency: path === "/" ? "monthly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));

  const projectPages: MetadataRoute.Sitemap = projects.map((project) => ({
    url: new URL(`/projects/${project.slug}/`, SITE_URL).toString(),
    lastModified: updated,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const posts = getPublishedPosts();
  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: new URL(`/blog/${post.slug}/`, SITE_URL).toString(),
    lastModified: new Date(`${post.date}T00:00:00Z`),
    changeFrequency: "yearly",
    priority: 0.6,
  }));

  const tagPages: MetadataRoute.Sitemap = getTags(posts).map((tag) => ({
    url: new URL(`/blog/tag/${tag}/`, SITE_URL).toString(),
    lastModified: updated,
    changeFrequency: "monthly",
    priority: 0.4,
  }));

  return [...pages, ...projectPages, ...postPages, ...tagPages];
}
