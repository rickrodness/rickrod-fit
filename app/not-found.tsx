import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-24 sm:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">404</p>
      <h1 className="mt-4 max-w-xl font-serif text-5xl tracking-tight">This page is not on the site.</h1>
      <p className="mt-4 max-w-xl text-lg text-muted">The link may be old, or the page was never published.</p>
      <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
        <Link className="underline underline-offset-4" href="/">
          Go home
        </Link>
        <Link className="underline underline-offset-4" href="/projects/">
          See projects
        </Link>
      </p>
    </main>
  );
}
