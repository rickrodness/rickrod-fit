import Link from "next/link";
import { Shell } from "@/components/shell";
import { interests, profile, skills } from "@/content/profile";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "About",
  description: `${profile.name}, ${profile.degree}, ${profile.school}, ${profile.year}. Software engineering, cybersecurity, and data engineering.`,
  path: "/about/",
});

export default function AboutPage() {
  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">About</p>
        <h1 className="mt-3 max-w-3xl font-serif text-5xl tracking-tight sm:text-6xl">Who I am</h1>
        <div className="mt-8 max-w-2xl space-y-5 text-lg leading-relaxed">
          <p>
            I’m {profile.name}, a new graduate of {profile.schoolLong}. {profile.degree}, {profile.year}.
            The work I want is in {profile.focus[0].toLowerCase()}, {profile.focus[1].toLowerCase()}, and{" "}
            {profile.focus[2].toLowerCase()}.
          </p>
          <p>
            The tools I reach for first are {skills.strongest.join(", ")}. I also work in{" "}
            {skills.also.slice(0, -1).join(", ")} and {skills.also.at(-1)?.toLowerCase()}. I like problems
            where the data model and the permissions matter as much as the screen.
          </p>
          <p>{profile.availability} I like work where I can sit with a person, understand the system, and leave it clearer.</p>
        </div>

        <section className="mt-14 border-t border-line pt-8" aria-labelledby="focus-heading">
          <h2 id="focus-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Focus
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {profile.focus.map((item) => (
              <li key={item} className="border border-line px-3 py-2 text-sm">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 border-t border-line pt-8" aria-labelledby="tools-heading">
          <h2 id="tools-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Tools
          </h2>
          <dl className="mt-4 max-w-2xl space-y-4">
            <div>
              <dt className="font-medium">Strongest</dt>
              <dd className="text-muted">{skills.strongest.join(" · ")}</dd>
            </div>
            <div>
              <dt className="font-medium">Also</dt>
              <dd className="text-muted">{skills.also.join(" · ")}</dd>
            </div>
          </dl>
        </section>

        <section className="mt-12 border-t border-line pt-8" aria-labelledby="interests-heading">
          <h2 id="interests-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            What I build around
          </h2>
          <ul className="mt-6 max-w-2xl divide-y divide-line border-y border-line">
            {interests.map((interest) => (
              <li key={interest.title} className="py-5">
                <p className="font-serif text-2xl">{interest.title}</p>
                <p className="mt-2 text-muted">{interest.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link className="underline underline-offset-4" href="/projects/">
            Projects
          </Link>
          <Link className="underline underline-offset-4" href="/now/">
            Now
          </Link>
          <Link className="underline underline-offset-4" href="/resume/">
            Resume
          </Link>
        </p>
      </Shell>
    </main>
  );
}
