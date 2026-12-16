"use client";

import { useLayoutEffect, useRef } from "react";

const STORAGE_KEY = "theme";

function storedTheme(): "light" | "dark" {
  try {
    return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function applyTheme(theme: "light" | "dark") {
  document.documentElement.classList.toggle("light", theme === "light");
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode can reject storage. The class still updates for this view.
  }
}

/**
 * Re-applies the stored theme after hydration. The inline script in the
 * root layout handles the first paint. React may reset the class on
 * `<html>` to the server markup, which is dark-by-default and has no
 * `light` class. This runs before the browser paints that correction.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyTheme(storedTheme());
  }, []);
  return null;
}

export function ThemeToggle() {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    // The label is CSS. aria-pressed has to follow localStorage, which
    // the server cannot read. Update the attribute directly so this does
    // not schedule a second render.
    buttonRef.current?.setAttribute("aria-pressed", storedTheme() === "light" ? "true" : "false");
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="inline-flex min-h-11 items-center px-2 font-mono text-xs uppercase tracking-[0.14em] text-muted hover:text-fg"
      aria-pressed="false"
      onClick={() => {
        const next = document.documentElement.classList.contains("light") ? "dark" : "light";
        applyTheme(next);
        buttonRef.current?.setAttribute("aria-pressed", next === "light" ? "true" : "false");
      }}
    >
      <span className="when-dark">Light</span>
      <span className="when-light">Dark</span>
      <span className="sr-only"> color theme</span>
    </button>
  );
}
