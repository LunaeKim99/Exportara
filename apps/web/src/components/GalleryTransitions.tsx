"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";

type AppRouter = ReturnType<typeof useRouter>;

const photo = (slug: string) => `[data-gallery-photo="${CSS.escape(slug)}"]`;
const normalizePath = (path: string) => path.replace(/\/$/, "") || "/";

let currentPath = "";
let transitionRunning = false;
let activeRouter: AppRouter | null = null;
let popstateRegistered = false;

function clearActiveMedia() {
  document
    .querySelectorAll("[data-media-active]")
    .forEach(el => el.removeAttribute("data-media-active"));
}

function waitFor(selector: string, timeout = 3000) {
  return new Promise<Element | null>(resolve => {
    const found = document.querySelector(selector);
    if (found) {
      resolve(found);
      return;
    }
    const timer = setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);
    const observer = new MutationObserver(() => {
      const arrived = document.querySelector(selector);
      if (!arrived) return;
      observer.disconnect();
      clearTimeout(timer);
      resolve(arrived);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

async function runViewTransition(
  slug: string,
  back: boolean,
  navigate: () => void,
) {
  if (typeof document.startViewTransition !== "function") {
    navigate();
    return;
  }
  if (transitionRunning) return;
  transitionRunning = true;

  const fromScope = back ? ".activityStory" : ".activityPair";
  const toScope = back ? ".activityPair" : ".activityStory";

  clearActiveMedia();
  document
    .querySelector(`${fromScope} ${photo(slug)}`)
    ?.setAttribute("data-media-active", "");

  try {
    const transition = document.startViewTransition(async () => {
      navigate();
      const arrived = await waitFor(`${toScope} ${photo(slug)}`);
      clearActiveMedia();
      arrived?.setAttribute("data-media-active", "");
      await new Promise(resolve => setTimeout(resolve, 0));
      if (back && arrived)
        arrived.scrollIntoView({ block: "center", behavior: "instant" });
      else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      if (arrived instanceof HTMLImageElement) await arrived.decode().catch(() => {});
    });

    await transition.finished;
  } catch {
  } finally {
    clearActiveMedia();
    transitionRunning = false;
  }
}

function handleGalleryPopState(event: PopStateEvent) {
  if (!activeRouter || typeof document.startViewTransition !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || transitionRunning) {
    return;
  }

  const newPath = normalizePath(location.pathname);
  const oldPath = normalizePath(currentPath);
  if (newPath === oldPath) return;

  let slug: string | null = null;
  let back = false;
  const oldDetail = oldPath.match(/^\/galeri\/([^/]+)$/);
  const newDetail = newPath.match(/^\/galeri\/([^/]+)$/);
  if (oldDetail && newPath === "/galeri") {
    slug = decodeURIComponent(oldDetail[1]);
    back = true;
  } else if (oldPath === "/galeri" && newDetail) {
    slug = decodeURIComponent(newDetail[1]);
    back = false;
  } else {
    return;
  }

  // Stop Next.js App Router's popstate listener (registered after this one)
  // from swapping the tree before startViewTransition captures the old frame.
  event.stopImmediatePropagation();
  const router = activeRouter;
  const targetUrl = newPath + location.search + location.hash;
  void runViewTransition(slug, back, () => {
    router.replace(targetUrl, { scroll: false });
  }).finally(() => {
    currentPath = newPath;
  });
}

function ensurePopStateListener() {
  if (popstateRegistered || typeof window === "undefined") return;
  popstateRegistered = true;
  window.addEventListener("popstate", handleGalleryPopState, true);
}

// Register at module evaluation so it precedes AppRouter's popstate listener
// in window's listener list (Chromium invokes AT_TARGET listeners in insertion order).
ensurePopStateListener();

export default function GalleryTransitions() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    currentPath = normalizePath(pathname);
  }, [pathname]);

  useEffect(() => {
    ensurePopStateListener();
    activeRouter = router;
    currentPath = normalizePath(location.pathname);
    if (typeof document.startViewTransition !== "function") {
      return () => {
        if (activeRouter === router) activeRouter = null;
      };
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    async function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        reduce.matches
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[data-gallery-link]")
          : null;
      const slug = link?.dataset.galleryLink;
      if (!link || !slug || link.target || link.hasAttribute("download")) return;

      const back = link.dataset.galleryDirection === "back";
      const href = back ? "/galeri" : `/galeri/${slug}`;
      if (href === normalizePath(location.pathname)) return;

      // Without View Transitions, let the browser navigate the link normally.
      if (typeof document.startViewTransition !== "function") return;

      event.preventDefault();
      await runViewTransition(slug, back, () => {
        router.push(href, { scroll: false });
      });
    }

    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      clearActiveMedia();
      transitionRunning = false;
      currentPath = normalizePath(location.pathname);
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      if (activeRouter === router) activeRouter = null;
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  return null;
}
