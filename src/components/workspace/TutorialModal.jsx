"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Globe, Maximize2, Play, Sparkles, X } from "lucide-react";
import TutorialVideoPlayerModal from "@/components/shared/TutorialVideoPlayerModal";

const QUICK_STEPS = [
  { num: "01", title: "Import SVG / DXF", accent: "#FB6107" },
  { num: "02", title: "Set Sheet & Gap", accent: "#5271FF" },
  { num: "03", title: "Start Nesting", accent: "#C6F36B" },
  { num: "04", title: "Export Cut-Ready", accent: "#C5B8F5" },
];

export default function TutorialModal({ open, onClose }) {
  const [playingFullscreen, setPlayingFullscreen] = useState(false);
  const [language, setLanguage] = useState("en");
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setEntered(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    setEntered(false);
    const t = setTimeout(() => setMounted(false), 260);
    return () => clearTimeout(t);
  }, [open]);

  if (!mounted) return null;

  function handleCloseAll() {
    setPlayingFullscreen(false);
    setEntered(false);
    setTimeout(() => {
      onClose?.();
    }, 240);
  }

  return (
    <>
      {/* Compact Viewport-Safe Intro Modal */}
      {!playingFullscreen && (
        <div
          className={`fixed inset-0 z-[1350] flex items-center justify-center bg-[#101217]/65 p-3 backdrop-blur-xs transition-opacity duration-300 ease-out sm:p-4 ${
            entered ? "opacity-100" : "opacity-0"
          }`}
          onClick={handleCloseAll}
          role="dialog"
          aria-modal="true"
          aria-label="DottNest Workspace Tutorial"
        >
          <div
            className={`flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white text-[#101217] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              entered ? "translate-y-0 scale-100 opacity-100" : "translate-y-4 scale-90 opacity-0"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 bg-[#101217] px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FB6107] text-white shadow-xs">
                  <Play size={16} fill="currentColor" />
                </span>
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#C6F36B]">
                    <Sparkles size={11} /> 5-Min Walkthrough
                  </div>
                  <h2 className="text-base font-extrabold tracking-tight text-white">
                    How to use DottNest Workspace
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAll}
                aria-label="Close tutorial"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
              >
                <X size={15} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
              {/* Language Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20242C]/70">
                  <Globe size={14} className="text-[#5271FF]" /> Choose tutorial language:
                </span>
                <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#FAFAF8] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition ${
                      language === "en" ? "bg-[#101217] !text-white" : "!text-[#20242C]/75 hover:!text-[#101217]"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage("hi")}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition ${
                      language === "hi" ? "bg-[#101217] !text-white" : "!text-[#20242C]/75 hover:!text-[#101217]"
                    }`}
                  >
                    हिन्दी
                  </button>
                </div>
              </div>

              {/* Clickable 16:9 Preview Thumbnail */}
              <button
                type="button"
                onClick={() => setPlayingFullscreen(true)}
                className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#101217] text-left shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/og/dottnest-workspace.jpg"
                  alt="DottNest Workspace Tutorial Preview"
                  className="h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.02] group-hover:opacity-65"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-t from-[#101217]/80 via-[#101217]/30 to-transparent">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FB6107] text-white shadow-[0_12px_30px_rgba(251,97,7,0.45)] transition duration-200 group-hover:scale-110">
                    <Play size={22} fill="currentColor" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#101217]/85 px-3.5 py-1 text-xs font-bold text-white shadow-sm">
                    <Maximize2 size={12} className="text-[#C6F36B]" /> Watch full-screen tutorial
                  </span>
                </div>
              </button>

              <p className="text-xs leading-relaxed text-[#20242C]/80 sm:text-sm">
                Learn how to import SVG or ASCII DXF files, set sheet dimensions and part gap, configure clamp
                keep-outs, run true-shape nesting, and export cut-ready layouts.
              </p>

              {/* Compact 4-Step Pills */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {QUICK_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] px-3 py-2.5"
                  >
                    <span
                      className="inline-flex h-5 items-center rounded-md px-1.5 font-mono text-[10px] font-extrabold text-[#101217]"
                      style={{ backgroundColor: step.accent }}
                    >
                      {step.num}
                    </span>
                    <div className="mt-1.5 text-[11px] font-bold leading-snug text-[#101217]">
                      {step.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#E5E7EB] bg-[#FAFAF8] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => setPlayingFullscreen(true)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#5271FF] px-5 text-xs font-bold !text-white shadow-xs transition hover:bg-[#415ee6]"
              >
                <Play size={13} fill="currentColor" /> Watch video
              </button>
              <button
                type="button"
                onClick={handleCloseAll}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#FB6107] px-5 text-xs font-bold !text-white shadow-xs transition hover:bg-[#e55604]"
              >
                Start nesting <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared YouTube-Style Full-Screen Video Player */}
      <TutorialVideoPlayerModal
        open={playingFullscreen}
        initialLanguage={language}
        onClose={() => setPlayingFullscreen(false)}
      />
    </>
  );
}
