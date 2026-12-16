import Link from "next/link";
import {
  CONTACT_EMAIL,
  contactEmailIsPlaceholder,
  GITHUB_URL,
  LINKEDIN_URL,
  REPO_URL,
  RESUME_PATH,
  SITE_NAME,
} from "@/content/site";
import { profile } from "@/content/profile";
import { Shell } from "@/components/shell";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <Shell className="grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <p className="font-serif text-xl">{SITE_NAME}</p>
          <p className="mt-2 text-sm text-muted">
            {profile.degree}, {profile.school}, {profile.year}
          </p>
        </div>
        <div className="text-sm">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-faint">Contact</p>
          <a className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>
            {contactEmailIsPlaceholder ? "Email placeholder" : CONTACT_EMAIL}
          </a>
          {contactEmailIsPlaceholder ? (
            <p className="text-sm text-muted">The address in the repo is not a real inbox yet.</p>
          ) : null}
        </div>
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-faint">Elsewhere</p>
          <ul className="mt-2 text-sm">
            <li>
              <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={GITHUB_URL} rel="me noreferrer">
                GitHub
              </a>
            </li>
            {LINKEDIN_URL ? (
              <li>
                <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={LINKEDIN_URL} rel="me noreferrer">
                  LinkedIn
                </a>
              </li>
            ) : null}
            <li>
              <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/feed.xml">
                RSS
              </Link>
            </li>
            <li>
              <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={RESUME_PATH}>
                Resume PDF
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={REPO_URL} rel="noreferrer">
                Source
              </a>
            </li>
          </ul>
        </div>
      </Shell>
    </footer>
  );
}
