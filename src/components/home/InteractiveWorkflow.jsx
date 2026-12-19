"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Import SVG or DXF",
    summary: "Drop in vector signage, laser parts, or CAD profiles.",
    detail:
      "DottNest parses curved Bezier paths, inner cutouts, and physical units (mm or in) directly in your browser—no server upload.",
    tag: "Vector Input",
    accent: "#FB6107",
    specs: ["SVG & ASCII DXF", "Bezier + Hole Parsing", "100% Browser-Local"],
  },
  {
    num: "02",
    title: "Set sheet & kerf",
    summary: "Pick standard or custom dimensions with exact clearance.",
    detail:
      "Choose 4×8 ft, 4×4 ft, or custom sheets, set millimeter part-to-part kerf, and mark clamp keep-out zones.",
    tag: "Sheet Rules",
    accent: "#5271FF",
    specs: ["4×8 ft / Custom Sheets", "Gap + Kerf Modes", "Clamp Keep-Out Zones"],
  },
  {
    num: "03",
    title: "Run true-shape nesting",
    summary: "Pack irregular contours into concavities.",
    detail:
      "Evaluate true polygon geometry with 0°/180° grain lock, 90° steps, or auto rotation and automatic multi-sheet overflow.",
    tag: "True-Shape Solver",
    accent: "#C6F36B",
    specs: ["Concave Pocket Packing", "Grain-Lock Rotation", "Multi-Sheet Overflow"],
  },
  {
    num: "04",
    title: "Inspect & export",
    summary: "Verify zero collisions and download cut-ready files.",
    detail:
      "Nudge or lock individual parts, review utilization per sheet, and export validated SVG or ASCII DXF R2000 (single sheet or ZIP archive).",
    tag: "Cut-Ready Output",
    accent: "#C5B8F5",
    specs: ["0 Collisions Verified", "SVG & DXF R2000", "Multi-Sheet ZIP"],
  },
];

export default function InteractiveWorkflow() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef([]);
  const current = STEPS[active];

  useEffect(() => {
    const els = stepRefs.current.filter(Boolean);
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) setActive(idx);
          }
        });
      },
      { rootMargin: "-20% 0px -30% 0px", threshold: 0.1 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const progressPct = ((active + 1) / STEPS.length) * 100;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
      {/* Left: Sticky Live Readout (pins until the last step on the right finishes) */}
      <div className="lg:sticky lg:top-28">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 text-[#101217] shadow-[0_20px_50px_-15px_rgba(16,18,23,0.08)] sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#101217] transition-colors duration-300"
              style={{ backgroundColor: current.accent }}
            >
              Step {current.num} · {current.tag}
            </span>
            <span className="font-mono text-xs font-semibold text-[#20242C]/50">
              {active + 1} / {STEPS.length}
            </span>
          </div>

          {/* Scroll Progress Bar */}
          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: current.accent }}
            />
          </div>

          <h3 className="mt-6 text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">
            {current.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">{current.detail}</p>

          <div className="mt-6 space-y-2">
            {current.specs.map((spec) => (
              <div
                key={spec}
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] px-3.5 py-2.5 text-xs font-medium text-[#101217]"
              >
                <Check size={14} className="shrink-0 text-[#FB6107]" />
                <span>{spec}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 border-t border-[#E5E7EB] pt-5">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-full bg-[#FB6107] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#e55604]"
            >
              Open workspace <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Right: Scrolling Step Timeline */}
      <div className="relative space-y-6 pb-12 before:absolute before:bottom-16 before:left-5 before:top-6 before:w-px before:bg-[#E5E7EB] sm:before:left-6 lg:pb-20">
        {STEPS.map((step, idx) => {
          const isActive = idx === active;
          return (
            <div
              key={step.num}
              ref={(el) => {
                stepRefs.current[idx] = el;
              }}
              data-step-index={idx}
              onClick={() => setActive(idx)}
              className={`relative cursor-pointer pl-14 transition-all duration-300 sm:pl-16 ${
                isActive ? "opacity-100" : "opacity-55 hover:opacity-85"
              }`}
            >
              {/* Timeline Node */}
              <span
                className={`absolute left-0 top-6 flex h-10 w-10 items-center justify-center rounded-2xl border font-mono text-xs font-bold transition-all duration-300 sm:h-12 sm:w-12 ${
                  isActive
                    ? "scale-105 border-[#101217] text-[#101217] shadow-md"
                    : "border-[#E5E7EB] bg-white text-[#101217]/60"
                }`}
                style={isActive ? { backgroundColor: step.accent } : undefined}
              >
                {step.num}
              </span>

              {/* Step Card */}
              <div
                className={`rounded-3xl border p-6 transition-all duration-300 sm:p-7 ${
                  isActive
                    ? "border-[#101217]/25 bg-white shadow-[0_16px_40px_-15px_rgba(16,18,23,0.12)]"
                    : "border-[#E5E7EB] bg-white/70"
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wider text-[#20242C]/50">
                  {step.tag}
                </div>
                <h4 className="mt-1.5 text-xl font-extrabold text-[#101217]">{step.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-[#20242C]/80">{step.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
