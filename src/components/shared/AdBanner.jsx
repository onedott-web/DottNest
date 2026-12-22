"use client";

import { useEffect, useRef } from "react";

export default function AdBanner({
  slot,
  format = "auto",
  fullWidthResponsive = true,
  className = "",
}) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!slot || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore if AdSense script is blocked or not yet loaded
    }
  }, [slot]);

  if (!slot) return null;

  return (
    <div
      className={`my-6 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white/80 p-2 text-center ${className}`}
      aria-label="Advertisement"
    >
      <ins
        className="adsbygoogle block min-h-[90px] w-full"
        data-ad-client="ca-pub-5162289536932866"
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
      />
    </div>
  );
}
