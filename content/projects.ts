/**
 * Case studies. Add an object to publish a project page.
 * The home page highlights are separate, in content/home.ts.
 */

export type ProjectStatus = "shipped" | "in-progress" | "coming-soon" | "placeholder";

export type ProjectLink = {
  label: string;
  href: string;
};

export type Project = {
  slug: string;
  title: string;
  status: ProjectStatus;
  context: string;
  lede: string;
  stack: string[];
  problem: string;
  approach: string[];
  outcome: string[];
  links: ProjectLink[];
  /** Shown above the write-up when the reader needs a caveat. */
  note?: string;
};

export const statusLabel: Record<ProjectStatus, string> = {
  shipped: "Shipped",
  "in-progress": "In progress",
  "coming-soon": "Coming soon",
  placeholder: "Write-up needed",
};

export const projects: Project[] = [
  {
    slug: "cse-135-analytics",
    title: "CSE 135 web analytics platform",
    status: "shipped",
    context: "UC San Diego, CSE 135",
    lede: "A course analytics platform: collect events, control who can see which report, and export a PDF without bypassing those permissions.",
    stack: [
      "Node.js",
      "Express",
      "EJS",
      "MySQL",
      "Chart.js",
      "Puppeteer",
      "Nginx",
      "DigitalOcean",
    ],
    problem:
      "The class project had to close the loop between event collection and a report a viewer could actually use. The hard part was not the charts. It was making sure a viewer, an analyst, and a super-admin did not all see the same thing, including on export.",
    approach: [
      "The app is server-rendered with Express and EJS, backed by MySQL. Authentication is database-backed. Authorization is enforced in route middleware, not only by hiding links.",
      "Three report areas: performance, user behavior, and platform health. Each has KPI cards, Chart.js views, tables, and a short written read. Saved report routes give viewers a read-only cut of the same material.",
      "PDF export uses Puppeteer against the report template. Export files are stored with metadata and served through a permission check, so a guessed URL is not a way around the role.",
      "A session-journey view lists the events of one busy session in order. Analysts see it only when their scope includes behavior. Nginx on DigitalOcean terminates HTTPS.",
    ],
    outcome: [
      "Roles in the shipped app: super-admin, scoped analyst, and viewer. Analyst scopes are performance, behavior, and platform health.",
      "The app is moving off the apex domain. After the DNS cutover it will live at analytics.rickrod.fit. The repository is public.",
    ],
    links: [
      { label: "Repository", href: "https://github.com/rickrodness/cse135-hw5" },
      { label: "analytics.rickrod.fit", href: "https://analytics.rickrod.fit" },
    ],
    note: "analytics.rickrod.fit starts resolving after the DNS cutover. Until then the hostname is the planned address, not a promise that it already answers.",
  },
  {
    slug: "terminal",
    title: "Terminal",
    status: "placeholder",
    context: "Personal project",
    lede: "Public repository: rickrodness/terminal. This page is a placeholder until the project is written up.",
    stack: [],
    // TODO(rick): replace this case study. The README does not describe the project.
    problem:
      "Placeholder. The public README is a single line, “Terminal — See SPEC.md”, and SPEC.md is not in the repository. This page does not invent a description.",
    approach: [],
    outcome: [],
    links: [{ label: "Repository", href: "https://github.com/rickrodness/terminal" }],
    note: "Replace this write-up in content/projects.ts before treating the page as a case study.",
  },
  {
    slug: "rickrod-fit",
    title: "rickrod.fit on AWS",
    status: "in-progress",
    context: "Personal, phase 1",
    lede: "This site. A static portfolio on S3 and CloudFront, with the infrastructure in AWS CDK and deploys from GitHub Actions.",
    stack: [
      "Next.js",
      "TypeScript",
      "Tailwind",
      "AWS CDK",
      "S3",
      "CloudFront",
      "Route 53",
      "IAM OIDC",
      "GitHub Actions",
    ],
    problem:
      "The domain points at one DigitalOcean server that also runs the analytics app. A portfolio and a class project should not share one box, one deploy, and one set of credentials. I also wanted a system I could draw on a whiteboard for the Solutions Architect exam.",
    approach: [
      "The site is a Next.js static export. Production has no Node server. Pages are content files, so a new post or project does not require a component edit.",
      "Files sit in a private S3 bucket in us-east-2. CloudFront reads them with Origin Access Control. The bucket blocks public access and does not have website hosting turned on.",
      "The TLS certificate is in us-east-1, because CloudFront will not attach a certificate from another region. A viewer-request function maps clean URLs to index.html and sends www to the apex.",
      "GitHub Actions assumes a role with OIDC, trusted only for rickrodness/rickrod-fit on main. The role can sync this bucket and invalidate this distribution. It cannot do anything else. There are no access keys in the repo.",
      "DNS is a new Route 53 zone. Creating it does not move the live domain. The cutover is a separate, documented step, and analytics.rickrod.fit keeps pointing at the existing server.",
    ],
    outcome: [
      "Phase 1 is this repository: the site builds, the stacks synthesize, and CI can deploy once the role ARN and bucket exist. Nothing here has been deployed to AWS.",
      "Left for later: the contact form backend, Life OS dashboards, and a WAF if the bill stays quiet.",
    ],
    links: [
      { label: "Repository", href: "https://github.com/rickrodness/rickrod-fit" },
      {
        label: "Architecture notes",
        href: "https://github.com/rickrodness/rickrod-fit/blob/main/docs/ARCHITECTURE.md",
      },
    ],
    note: "A longer draft outline lives in the blog and is excluded from the RSS feed and the sitemap.",
  },
  {
    slug: "life-os",
    title: "Life OS dashboards",
    status: "coming-soon",
    context: "Personal",
    lede: "Live GitHub and Strava stats in one view. Not built yet.",
    stack: [],
    problem:
      "Coding and training already produce data. It lives in two products that were not designed to sit next to each other. I want a dashboard I control, for GitHub activity and Strava fitness stats.",
    approach: [
      "Start with read-only stats and a page I can regenerate. No accounts until there is a reason to have them.",
    ],
    outcome: ["Not started. This entry is here so the idea is not only in a notes app."],
    links: [],
    note: "No repository yet.",
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
