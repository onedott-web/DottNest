"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const ADSENSE_CLIENT_ID = "ca-pub-5162289536932866";

export function isAdAllowedPath(pathname) {
  if (!pathname) return false;
  if (pathname === "/") return true;
  if (pathname === "/help" || pathname.startsWith("/help/")) return true;
  if (pathname === "/privacy" || pathname.startsWith("/privacy/")) return true;
  if (pathname === "/terms" || pathname.startsWith("/terms/")) return true;
  if (pathname === "/use-cases" || pathname.startsWith("/use-cases/")) return true;
  return false;
}

export function AdSenseScript() {
  const pathname = usePathname();
  const allowed = isAdAllowedPath(pathname);

  useEffect(() => {
    if (!allowed || typeof document === "undefined") return;

    const existing = document.querySelector(
      `script[data-dn-adsense="${ADSENSE_CLIENT_ID}"]`,
    );
    if (existing) return;

    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
    script.dataset.dnAdsense = ADSENSE_CLIENT_ID;
    document.head.appendChild(script);
  }, [allowed]);

  return null;
}
