/**
 * Home page copy. Highlights point at routes defined in content/projects.ts
 * and content/now.ts. Edit the words here; the page layout stays put.
 */

export const home = {
  eyebrow: "New grad · Software engineering and solutions engineering",
  lede: "Careful software for health, data, and the web.",
  pitch:
    "I’m a UC San Diego computer science graduate (B.S. Computer Science and Engineering, 2026). I focus on software engineering, cybersecurity, and data engineering. The tools I reach for first are Python, SQL, Git, and C++. I’m open to hybrid roles in California and to remote.",
  primaryCta: { href: "/projects/", label: "Selected work" },
  secondaryCta: { href: "/services/", label: "Services" },
  highlights: [
    {
      index: "01",
      href: "/projects/cse-135-analytics/",
      kicker: "Shipped",
      title: "Web analytics platform",
      detail: "CSE 135. Node.js, MySQL, charts, and permission-checked PDF reports.",
    },
    {
      index: "02",
      href: "/projects/rickrod-fit/",
      kicker: "In progress",
      title: "This site, as infrastructure",
      detail: "Static Next.js on S3 and CloudFront, defined with AWS CDK.",
    },
    {
      index: "03",
      href: "/now/",
      kicker: "Training",
      title: "Marathon and Ironman",
      detail: "Lifting and running, with both races on the list.",
    },
  ],
} as const;
