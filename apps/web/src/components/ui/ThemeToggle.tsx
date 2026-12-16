"use client";
import { Moon, Sun } from "lucide-react";

// Both icons are rendered on the server; CSS picks the visible one from the
// `dark` class on <html>, so there is no mount guard and no hydration mismatch.
export default function ThemeToggle({ className = "" }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    try {
      localStorage.theme = dark ? "dark" : "light";
    } catch {
      // Storage may be unavailable; the theme still applies for this page.
    }
  }
  return (
    <button
      type="button"
      className={"icon-btn theme-toggle " + className}
      onClick={toggle}
      aria-label="Ganti tema terang atau gelap / Toggle light or dark theme"
      title="Light / dark"
    >
      <Sun aria-hidden="true" className="hidden dark:block" />
      <Moon aria-hidden="true" className="dark:hidden" />
    </button>
  );
}
