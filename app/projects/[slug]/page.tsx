import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { getProject, projects, statusLabel } from "@/content/projects";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return pageMetadata({
    title: project.title,
    description: project.lede,
    path: `/projects/${project.slug}/`,
  });
}

function Paragraphs({ text }: { text: string }) {
  return text.split(/\n\n+/).map((paragraph) => (
    <p key={paragraph} className="mt-4 max-w-2xl text-lg leading-relaxed">
      {paragraph}
    </p>
  ));
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const index = projects.findIndex((entry) => entry.slug === project.slug);
  const next = projects[(index + 1) % projects.length];

  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
          {statusLabel[project.status]} · {project.context}
        </p>
        <h1 className="mt-3 max-w-3xl font-serif text-5xl tracking-tight text-balance sm:text-6xl">{project.title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{project.lede}</p>

        {project.note ? (
          <p className="mt-8 max-w-2xl border border-note-line bg-note px-4 py-3 text-sm leading-relaxed">{project.note}</p>
        ) : null}

        <table className="mt-10 w-full max-w-2xl border-t border-line text-left text-sm">
          <caption className="sr-only">Project facts</caption>
          <tbody>
            {project.stack.length > 0 ? (
              <tr className="border-b border-line">
                <th scope="row" className="w-32 py-3 pr-4 align-top font-mono text-xs uppercase tracking-[0.14em] text-faint">
                  Stack
                </th>
                <td className="py-3">{project.stack.join(", ")}</td>
              </tr>
            ) : null}
            <tr className="border-b border-line">
              <th scope="row" className="py-3 pr-4 align-top font-mono text-xs uppercase tracking-[0.14em] text-faint">
                Links
              </th>
              <td className="py-3">
                {project.links.length === 0 ? (
                  <span className="text-muted">None yet.</span>
                ) : (
                  <ul className="space-y-1">
                    {project.links.map((link) => (
                      <li key={link.href}>
                        <a className="underline underline-offset-4" href={link.href} rel="noreferrer">
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        <section className="mt-12" aria-labelledby="problem-heading">
          <h2 id="problem-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Problem
          </h2>
          <Paragraphs text={project.problem} />
        </section>

        {project.approach.length > 0 ? (
          <section className="mt-12" aria-labelledby="approach-heading">
            <h2 id="approach-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              Approach
            </h2>
            <ul className="mt-4 max-w-2xl list-disc space-y-3 pl-5 text-lg leading-relaxed">
              {project.approach.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {project.outcome.length > 0 ? (
          <section className="mt-12" aria-labelledby="outcome-heading">
            <h2 id="outcome-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              Outcome
            </h2>
            <ul className="mt-4 max-w-2xl list-disc space-y-3 pl-5 text-lg leading-relaxed">
              {project.outcome.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-sm">
          <Link className="underline underline-offset-4" href="/projects/">
            All projects
          </Link>
          <Link className="underline underline-offset-4" href={`/projects/${next.slug}/`}>
            Next: {next.title}
          </Link>
        </p>
      </Shell>
    </main>
  );
}
