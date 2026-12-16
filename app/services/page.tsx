import Link from "next/link";
import { Shell } from "@/components/shell";
import { services, servicesIntro } from "@/content/services";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Services",
  description:
    "Health and fitness dashboards, and security reviews for websites and small businesses. Security work happens only under a signed, written scope and authorization.",
  path: "/services/",
});

export default function ServicesPage() {
  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Services</p>
        <h1 className="mt-3 max-w-3xl font-serif text-5xl tracking-tight sm:text-6xl">Two ways to work together</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{servicesIntro}</p>

        <div className="mt-12 space-y-16">
          {services.map((service, index) => (
            <article key={service.slug} id={service.slug} className="border-t border-line pt-8">
              <p className="font-mono text-sm text-accent">{String(index + 1).padStart(2, "0")}</p>
              <h2 className="mt-3 max-w-3xl font-serif text-4xl tracking-tight">{service.title}</h2>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed">{service.summary}</p>
              <p className="mt-4 max-w-2xl text-muted">
                <span className="font-medium text-fg">Who it’s for. </span>
                {service.whoFor}
              </p>

              {service.callout ? (
                <p className="mt-6 max-w-2xl border border-note-line bg-note px-4 py-3 text-base leading-relaxed" role="note">
                  {service.callout}
                </p>
              ) : null}

              <div className="mt-8 grid gap-8 md:grid-cols-2">
                <section aria-labelledby={`${service.slug}-includes`}>
                  <h3 id={`${service.slug}-includes`} className="font-mono text-xs uppercase tracking-[0.16em] text-faint">
                    Includes
                  </h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                    {service.includes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
                <section aria-labelledby={`${service.slug}-boundaries`}>
                  <h3 id={`${service.slug}-boundaries`} className="font-mono text-xs uppercase tracking-[0.16em] text-faint">
                    Boundaries
                  </h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                    {service.boundaries.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-14 border-t border-line pt-6">
          <Link className="underline underline-offset-4" href="/contact/">
            Start with an email
          </Link>
        </p>
      </Shell>
    </main>
  );
}
