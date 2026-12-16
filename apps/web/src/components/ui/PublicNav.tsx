"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { House, Info, BookOpen, Images, Menu, X, LogIn } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export function useLanguage() {
  const [en, setEn] = useState(false);
  useEffect(() => {
    try {
      setEn(localStorage.getItem("lang") === "en");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
  }, [en]);
  function changeLang(value: boolean) {
    setEn(value);
    try {
      localStorage.setItem("lang", value ? "en" : "id");
    } catch {}
  }
  return { en, changeLang };
}

export default function PublicNav({
  en,
  changeLang,
}: {
  en: boolean;
  changeLang: (en: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const links = [
    { href: "/", label: en ? "Home" : "Beranda", Icon: House },
    { href: "/tentang", label: en ? "About Exportara" : "Tentang Exportara", Icon: Info },
    { href: "/panduan", label: en ? "Export guide" : "Panduan ekspor", Icon: BookOpen },
    { href: "/galeri", label: en ? "Gallery" : "Galeri", Icon: Images },
  ];
  useEffect(() => {
    if (!expanded) return;
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) setExpanded(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setExpanded(false);
        toggle.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);
  return (
    <header ref={header} className="floating">
      <nav aria-label={en ? "Main navigation" : "Navigasi utama"}>
        <a href={"/login" + (en ? "?lang=en" : "")}>
          <LogIn />
          {en ? "Log in" : "Masuk"}
        </a>
        <ThemeToggle className="theme-toggle-nav" />
        <button
          ref={toggle}
          aria-expanded={expanded}
          aria-controls="site-links"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <X /> : <Menu />} Menu
        </button>
      </nav>
      <div hidden={!expanded} id="site-links" className="navpanel">
        {links.map(({ href, label, Icon }) => (
          <a
            key={href}
            aria-current={pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined}
            className="navlink"
            href={href}
            onClick={() => setExpanded(false)}
          >
            <Icon aria-hidden="true" />
            {label}
          </a>
        ))}
        <div
          className="languages"
          role="group"
          aria-label={en ? "Language" : "Bahasa"}
        >
          <button
            aria-pressed={!en}
            lang="id"
            onClick={() => changeLang(false)}
          >
            Indonesia
          </button>
          <button aria-pressed={en} lang="en" onClick={() => changeLang(true)}>
            English
          </button>
        </div>
      </div>
    </header>
  );
}
