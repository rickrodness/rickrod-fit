import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/content/site";

const ogImage = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Rick Rodness",
} as const;

/**
 * Page metadata that keeps the canonical URL and the share image.
 * Setting `openGraph` on a child page replaces the parent's object,
 * so the image has to be repeated here or link previews lose it.
 */
export function pageMetadata({
  title,
  description,
  path,
  noIndex = false,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  absoluteTitle?: boolean;
}): Metadata {
  const url = new URL(path, SITE_URL).toString();
  const fullTitle = absoluteTitle || title === SITE_NAME ? title : `${title} · ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url,
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage.url],
    },
  };
}
