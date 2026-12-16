import { Shell } from "@/components/shell";
import { RESUME_PATH } from "@/content/site";
import { profile } from "@/content/profile";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Resume",
  description: `Resume for ${profile.name}, ${profile.degree}, ${profile.school}, ${profile.year}.`,
  path: "/resume/",
});

export default function ResumePage() {
  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Resume</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">One page</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {profile.degree}, {profile.school}, {profile.year}. The PDF shipped with this repository is a placeholder.
          Replace <span className="font-mono text-base">public/resume/rick-rodness-resume.pdf</span> with the real file.
          The link does not need a code change.
        </p>
        <p className="mt-8">
          <a
            href={RESUME_PATH}
            download
            className="inline-flex min-h-11 items-center bg-accent px-5 text-sm font-medium text-accent-fg hover:bg-fg hover:text-bg"
          >
            Download resume
          </a>
        </p>
      </Shell>
    </main>
  );
}
