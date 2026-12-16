import Link from "next/link";
import { Shell } from "@/components/shell";
import { projects, statusLabel } from "@/content/projects";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Projects",
  description: "Case studies from Rick Rodness: a web analytics platform, this AWS site, and what is coming next.",
  path: "/projects/",
});

export default function ProjectsPage() {
  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Projects</p>
        <h1 className="mt-3 max-w-3xl font-serif text-5xl tracking-tight sm:text-6xl">Selected work</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          The analytics platform shipped. This site is the build in progress. Terminal still needs a write-up, and Life OS has not been started.
        </p>
        <ol className="mt-12 border-b border-line">
          {projects.map((project, index) => (
            <li key={project.slug} className="border-t border-line">
              <Link
                href={`/projects/${project.slug}/`}
                className="group grid gap-3 py-8 sm:grid-cols-[4rem_1fr] sm:gap-6"
              >
                <span className="font-mono text-sm text-accent">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="font-serif text-3xl tracking-tight group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4 sm:text-4xl">
                      {project.title}
                    </span>
                    <span className="font-mono text-xs uppercase tracking-[0.16em] text-faint">
                      {statusLabel[project.status]}
                    </span>
                  </span>
                  <span className="mt-3 block max-w-2xl text-muted">{project.lede}</span>
                  {project.stack.length > 0 ? (
                    <span className="mt-3 block font-mono text-xs uppercase tracking-[0.12em] text-faint">
                      {project.stack.join(" · ")}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Shell>
    </main>
  );
}
