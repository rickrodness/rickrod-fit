"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { nav, SITE_DOMAIN } from "@/content/site";
import { Shell } from "@/components/shell";
import { ThemeToggle } from "@/components/theme";

function normalize(path: string): string {
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path;
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const current = normalize(pathname || "/");

  return (
    <ul className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-5">
      {nav.map((item) => {
        const active = current === normalize(item.href) || current.startsWith(`${normalize(item.href)}/`);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={`inline-flex min-h-11 items-center text-sm ${
                active ? "text-fg underline decoration-accent decoration-2 underline-offset-8" : "text-muted hover:text-fg"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const root = menuRef.current;
    const focusable = root?.querySelectorAll<HTMLElement>("a, button");
    focusable?.[0]?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [open]);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-md">
      <Shell className="flex min-h-16 items-center justify-between gap-3">
        <Link href="/" className="group min-w-0" aria-label="Rick Rodness, home">
          <span className="flex items-baseline gap-2">
            <span className="font-serif text-lg tracking-tight text-fg">Rick Rodness</span>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.16em] text-accent sm:inline">{SITE_DOMAIN}</span>
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label="Primary" className="hidden lg:block">
            <NavLinks />
          </nav>
          <ThemeToggle />
          <button
            ref={buttonRef}
            type="button"
            className="inline-flex min-h-11 items-center px-2 font-mono text-xs uppercase tracking-[0.14em] text-muted lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </Shell>
    </header>
      {/* Sibling of the header, not a child. backdrop-filter on the header
          would trap a nested fixed menu inside the header's box. */}
      {open ? (
        <div
          ref={menuRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex flex-col bg-bg lg:hidden"
        >
          <div className="flex h-16 items-center justify-between border-b border-line px-5">
            <p id={titleId} className="font-serif text-lg">
              Menu
            </p>
            <button
              type="button"
              className="inline-flex min-h-11 items-center px-2 font-mono text-xs uppercase tracking-[0.14em]"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>
          <nav aria-label="Mobile" className="px-5 py-6">
            <NavLinks onNavigate={() => setOpen(false)} />
          </nav>
        </div>
      ) : null}
    </>
  );
}
