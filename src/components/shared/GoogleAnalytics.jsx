"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export const GA_MEASUREMENT_ID = "G-5FS60F786D";

export function GoogleAnalyticsTracker() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Initial page_view is already sent by gtag('config', ...) in <head>
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (typeof window === "undefined" || typeof window.gtag !== "function") {
      return;
    }

    const search = window.location.search;
    const pagePath = search ? `${pathname}${search}` : pathname;

    window.gtag("config", GA_MEASUREMENT_ID, {
      page_path: pagePath,
    });
  }, [pathname]);

  return null;
}
