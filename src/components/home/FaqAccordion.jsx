"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "What file formats does DottNest support?",
    a: "DottNest imports standard SVG files (with curved paths, transforms, and physical units) and ASCII DXF files (polylines, bulges, splines, lines, and arcs). You can export cut-ready SVG or ASCII DXF R2000 layouts (single sheet or ZIP archive), plus .dottnest project backups.",
  },
  {
    q: "Does DottNest upload my CAD or SVG files to a server?",
    a: "No. All geometry parsing, nesting, collision checking, and file export run locally in your browser. Your design files never leave your machine. Only your account login data, optional saved workspace settings, and submitted feedback are stored on our servers.",
  },
  {
    q: "Can I nest across multiple sheets or set keep-out zones?",
    a: "Yes. When parts exceed a single sheet, DottNest automatically overflows into additional sheets. You can also define clamp or defect keep-out zones before running the solver.",
  },
  {
    q: "How does rotation and part gap work?",
    a: "You can choose None (0°), Orthogonal (0°/90°/180°/270°), 45° steps, 15° steps, or Auto rotation, lock grain direction along X or Y, and set part-gap clearance (with optional kerf in Conservative mode) in millimeters or inches.",
  },
  {
    q: "Is DottNest free to use?",
    a: "Yes. DottNest is free to use in your browser. Create an account to save your workspace preferences and access the full nesting studio.",
  },
];

export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className={`rounded-2xl border transition-all duration-300 ${
              isOpen
                ? "border-[#FB6107]/40 bg-[#FAFAF8] shadow-[0_12px_30px_-12px_rgba(16,18,23,0.08)]"
                : "border-[#E5E7EB] bg-white hover:border-[#101217]/25"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors duration-300 ${
                    isOpen ? "bg-[#FB6107] text-white" : "bg-[#FAFAF8] text-[#101217]/60"
                  }`}
                >
                  0{idx + 1}
                </span>
                <span className="text-sm font-bold text-[#101217] sm:text-base">{item.q}</span>
              </div>
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                  isOpen
                    ? "rotate-180 border-[#FB6107]/30 bg-[#FB6107]/10 text-[#FB6107]"
                    : "border-[#E5E7EB] bg-[#FAFAF8] text-[#101217]/60"
                }`}
              >
                <ChevronDown size={16} />
              </span>
            </button>

            <div
              className={`grid transition-all duration-300 ease-out ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 pl-[3.75rem] text-sm leading-relaxed text-[#20242C]/80 sm:px-6 sm:pb-5 sm:pl-[4.25rem]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

