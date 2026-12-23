"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SCROLL_STORAGE_KEY = "dn:scroll-positions";

function readScrollMap() {
  try {
    const raw = sessionStorage.getItem(SCROLL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeScrollMap(map) {
  try {
    sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function ScrollManager() {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const isPopStateRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Disable browser automatic scroll restoration so we control push vs popstate reliably
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const onPopState = () => {
      isPopStateRef.current = true;
    };

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const map = readScrollMap();
        map[prevPathnameRef.current] = window.scrollY;
        writeScrollMap(map);
      });
    };

    window.addEventListener("popstate", onPopState);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (prevPathnameRef.current === pathname) return;

    prevPathnameRef.current = pathname;
    const wasPopState = isPopStateRef.current;
    isPopStateRef.current = false;

    const targetY = wasPopState ? (readScrollMap()[pathname] ?? 0) : 0;

    // Wait a frame so any route-change body overflow locks (e.g. mobile drawer) are cleared
    const id = window.requestAnimationFrame(() => {
      if (!wasPopState && window.location.hash) {
        const target = document.getElementById(window.location.hash.slice(1));
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
          return;
        }
      }
      window.scrollTo({ top: targetY, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = targetY;
      document.body.scrollTop = targetY;
    });

    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
