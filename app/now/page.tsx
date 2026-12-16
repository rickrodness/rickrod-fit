import { Shell } from "@/components/shell";
import { nowItems, nowUpdated } from "@/content/now";
import { pageMetadata } from "@/lib/metadata";
import { formatDate } from "@/lib/posts";

export const metadata = pageMetadata({
  title: "Now",
  description: "What Rick Rodness is working on: the job search, this site, AWS, and training.",
  path: "/now/",
});

export default function NowPage() {
  return (
    <main id="main">
      <Shell className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Now</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">What I’m doing</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          A short public log. Updated {formatDate(nowUpdated)}.
        </p>
        <ol className="mt-10 max-w-2xl border-b border-line">
          {nowItems.map((item) => (
            <li key={item.area} className="border-t border-line py-6">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-accent">{item.area}</h2>
              <p className="mt-2 text-lg leading-relaxed">{item.text}</p>
            </li>
          ))}
        </ol>
      </Shell>
    </main>
  );
}
