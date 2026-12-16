import { ContactForm } from "@/components/contact-form";
import { Shell } from "@/components/shell";
import { CONTACT_EMAIL, contactEmailIsPlaceholder } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Email Rick Rodness. The on-site form opens a mail draft. A hosted form endpoint comes in a later phase.",
  path: "/contact/",
});

export default function ContactPage() {
  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Contact</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">Write to me</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          The form backend comes in a later phase. For now this opens an email. Nothing on this page is stored.
        </p>
        <p className="mt-6">
          <a className="text-lg underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
        </p>
        {contactEmailIsPlaceholder ? (
          <p className="mt-4 max-w-2xl border border-note-line bg-note px-4 py-3 text-sm" role="note">
            That address is a placeholder in the repository. It does not reach anyone until it is replaced in{" "}
            <span className="font-mono">content/site.ts</span>.
          </p>
        ) : null}
        <ContactForm />
      </Shell>
    </main>
  );
}
