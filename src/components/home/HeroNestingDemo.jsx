"use client";

import { useState } from "react";
import { ArrowRight, RotateCw, Sliders } from "lucide-react";
import Link from "next/link";

const SHAPES = [
  { id: "arc", label: "Arc Bracket", d: "M 12 12 H 92 V 36 H 38 V 84 H 12 Z", fill: "#FB6107" },
  { id: "ring", label: "Flange Ring", d: "M 130 16 A 34 34 0 1 0 130 84 A 34 34 0 1 0 130 16 Z M 130 34 A 16 16 0 1 1 130 66 A 16 16 0 1 1 130 34 Z", fill: "#5271FF" },
  { id: "tab", label: "Gusset Plate", d: "M 184 14 L 254 14 L 254 44 L 214 84 L 184 84 Z", fill: "#C6F36B" },
  { id: "letter", label: "Signage Glyph", d: "M 274 14 H 336 V 32 H 294 V 44 H 328 V 60 H 294 V 84 H 274 Z", fill: "#C5B8F5" },
];

export default function HeroEditorialCanvas() {
  const [kerf, setKerf] = useState(2);
  const [rotated, setRotated] = useState(false);

  const gapOffset = kerf * 2.5;

  return (
    <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#101217]/60">
          <Sliders size={14} className="text-[#FB6107]" />
          Interactive Vector Studio
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-[#101217]/75">
            <span>Kerf: {kerf}mm</span>
            <input
              type="range"
              min={0}
              max={6}
              value={kerf}
              onChange={(e) => setKerf(Number(e.target.value))}
              className="h-1.5 w-20 cursor-pointer accent-[#FB6107]"
            />
          </label>
          <button
            type="button"
            onClick={() => setRotated((r) => !r)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              rotated
                ? "border-[#101217] bg-[#101217] text-white"
                : "border-[#E5E7EB] bg-[#FAFAF8] text-[#101217] hover:border-[#101217]/40"
            }`}
          >
            <RotateCw size={12} /> {rotated ? "Rotated 90°" : "Auto-rotate"}
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] p-4">
        <svg viewBox="0 0 360 110" className="h-auto w-full" role="img" aria-label="Interactive vector contour preview">
          {SHAPES.map((s, idx) => {
            const tx = idx * gapOffset;
            const rotTransform = rotated ? `rotate(${idx % 2 === 0 ? 6 : -6} ${70 + idx * 75} 50)` : "";
            return (
              <g key={s.id} transform={`translate(${tx}, 0) ${rotTransform}`} className="transition-transform duration-300">
                <path
                  d={s.d}
                  fill={s.fill}
                  fillOpacity="0.28"
                  stroke="#101217"
                  strokeWidth="1.5"
                  fillRule="evenodd"
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {SHAPES.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#101217]"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.fill }} />
              {s.label}
            </span>
          ))}
        </div>
        <Link
          href="/workspace"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FB6107] hover:underline"
        >
          Launch full solver <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}
