import Link from "next/link";
import { Shell } from "@/components/shell";
import { home } from "@/content/home";
import { profile, skills } from "@/content/profile";
import { pageMetadata } from "@/lib/metadata";
import { defaultDescription } from "@/content/site";

export const metadata = pageMetadata({
  title: "Rick Rodness",
  description: defaultDescription,
  path: "/",
  absoluteTitle: true,
});

export default function HomePage() {
  return (
    <main id="main">
      <Shell className="py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">{home.eyebrow}</p>
        <h1 className="mt-6 max-w-4xl font-serif text-6xl leading-[0.92] tracking-tight text-balance sm:text-8xl">
          {profile.name}
        </h1>
        <p className="mt-8 max-w-2xl font-serif text-2xl italic leading-snug text-balance sm:text-3xl">
          {home.lede}
        </p>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{home.pitch}</p>
        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
          <Link
            href={home.primaryCta.href}
            className="inline-flex min-h-11 items-center bg-accent px-5 text-sm font-medium text-accent-fg hover:bg-fg hover:text-bg"
          >
            {home.primaryCta.label}
          </Link>
          <Link
            href={home.secondaryCta.href}
            className="inline-flex min-h-11 items-center text-sm underline decoration-accent underline-offset-4"
          >
            {home.secondaryCta.label}
          </Link>
        </div>
        <ul className="mt-10 flex flex-wrap gap-x-4 gap-y-2 font-mono text-xs uppercase tracking-[0.16em] text-faint">
          {skills.strongest.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      </Shell>
      <section aria-labelledby="highlights-heading" className="border-t border-line">
        <Shell className="py-12 sm:py-16">
          <h2 id="highlights-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Right now
          </h2>
          <ol className="mt-6">
            {home.highlights.map((item) => (
              <li key={item.href} className="border-t border-line">
                <Link href={item.href} className="group grid gap-2 py-6 sm:grid-cols-[4rem_1fr_auto] sm:items-baseline sm:gap-6">
                  <span className="font-mono text-sm text-accent">{item.index}</span>
                  <span>
                    <span className="block font-serif text-3xl tracking-tight group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">
                      {item.title}
                    </span>
                    <span className="mt-2 block max-w-xl text-muted">{item.detail}</span>
                  </span>
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-faint">{item.kicker}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Shell>
      </section>
    </main>
  );
}
