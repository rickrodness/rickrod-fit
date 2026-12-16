/**
 * Public site configuration. Components read this file.
 * Change the email, nav, or draft visibility here, not in the layout.
 */

export const SITE_NAME = "Rick Rodness";
export const SITE_URL = "https://rickrod.fit";
export const SITE_DOMAIN = "rickrod.fit";
export const SITE_UPDATED = "2026-12-16";

/**
 * TODO(rick): replace this before sharing the site.
 * The contact page, the footer, and the mailto form all read this constant.
 */
export const CONTACT_EMAIL = "TODO_SET_CONTACT_EMAIL@example.com";

export const contactEmailIsPlaceholder =
  CONTACT_EMAIL.includes("TODO") || CONTACT_EMAIL.endsWith("@example.com");

/** TODO(rick): paste a LinkedIn URL, or leave this empty to hide the link. */
export const LINKEDIN_URL = "";

export const GITHUB_URL = "https://github.com/rickrodness";
export const REPO_URL = "https://github.com/rickrodness/rickrod-fit";

export const RESUME_PATH = "/resume/rick-rodness-resume.pdf";

/**
 * Draft posts stay out of the RSS feed and the sitemap either way.
 * While this is true they still render on the blog, with a Draft label,
 * so the starter outline is visible. Set it to false to hide drafts.
 */
export const showDrafts = true;

export const nav = [
  { href: "/projects/", label: "Projects" },
  { href: "/about/", label: "About" },
  { href: "/services/", label: "Services" },
  { href: "/blog/", label: "Blog" },
  { href: "/now/", label: "Now" },
  { href: "/resume/", label: "Resume" },
  { href: "/contact/", label: "Contact" },
] as const;

export const contactTopics = [
  "Software engineering role",
  "Solutions engineering role",
  "Health and fitness dashboard",
  "Security review",
  "Something else",
] as const;

export const defaultDescription =
  "Rick Rodness is a UC San Diego computer science graduate building software for health, data, and the web. Open to software engineering and solutions engineering roles.";
