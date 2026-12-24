"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { isAdAllowedPath } from "./AdSenseScript";

export default function AdBanner({
  slot,
  format = "auto",
  fullWidthResponsive = true,
  className = "",
}) {
  const pathname = usePathname();
  const allowed = isAdAllowedPath(pathname);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!allowed || !slot || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore if AdSense script is blocked or not yet loaded
    }
  }, [allowed, slot]);

  if (!allowed || !slot) return null;

  return (
    <aside
      className={`my-6 w-full max-w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white/85 px-3 py-2.5 text-center sm:my-8 sm:px-5 sm:py-3 ${className}`}
      aria-label="Advertisement"
    >
      <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#101217]/40 uppercase">
        Advertisement
      </p>
      <div className="w-full max-w-full overflow-hidden">
        <ins
          className="adsbygoogle block min-h-[90px] w-full sm:min-h-[100px]"
          style={{ display: "block", width: "100%" }}
          data-ad-client="ca-pub-5162289536932866"
          data-ad-slot={slot}
          data-ad-format={format}
          data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
        />
      </div>
    </aside>
  );
}
