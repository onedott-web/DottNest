"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Maximize2, Play, Sparkles } from "lucide-react";
import TutorialVideoPlayerModal from "@/components/shared/TutorialVideoPlayerModal";

export default function HomeTutorialSection() {
  const [playingFullscreen, setPlayingFullscreen] = useState(false);

  return (
    <>
      <section id="tutorial" className="scroll-mt-20 border-b border-[#E5E7EB] bg-white py-16 sm:py-20">
        <div className="dn-wrap">
          <div className="grid items-center gap-8 rounded-3xl border border-[#101217] bg-[#101217] p-7 text-white shadow-[0_24px_60px_-15px_rgba(16,18,23,0.3)] sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            {/* Left Copy */}
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F36B]">
                <Sparkles size={12} /> 5-Minute Walkthrough
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                See DottNest in <span className="text-[#FB6107]">action.</span>
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                Watch the complete walkthrough of importing vector files, setting sheet clearances &amp; clamp
                keep-outs, running true-shape nesting, and exporting cut-ready layouts.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs font-medium text-white/85 sm:text-sm">
                {[
                  "Import SVG or ASCII DXF with physical scale",
                  "Set part gap, kerf, and clamp keep-out zones",
                  "Export validated SVG or DXF R2000 layouts",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C6F36B]/15 text-[#C6F36B]">
                      <Check size={12} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPlayingFullscreen(true)}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#FB6107] px-6 text-xs font-bold !text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#e55604]"
                >
                  <Play size={14} fill="currentColor" /> Watch tutorial
                </button>
                <Link
                  href="/workspace"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 text-xs font-semibold !text-white transition hover:-translate-y-0.5 hover:bg-white/20"
                >
                  Try it yourself <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Right Clickable Video Preview */}
            <button
              type="button"
              onClick={() => setPlayingFullscreen(true)}
              className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-[#0B0D11] text-left shadow-2xl"
              aria-label="Play DottNest tutorial video"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/og/dottnest-workspace.jpg"
                alt="DottNest Workspace Tutorial Preview"
                className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-65"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-t from-[#101217]/80 via-[#101217]/25 to-transparent">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#FB6107] text-white shadow-[0_12px_32px_rgba(251,97,7,0.5)] transition duration-200 group-hover:scale-110">
                  <Play size={24} fill="currentColor" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#101217]/85 px-3.5 py-1 text-xs font-bold text-white">
                  <Maximize2 size={12} className="text-[#C6F36B]" /> Play full-screen
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Shared YouTube-Style Full-Screen Video Player */}
      <TutorialVideoPlayerModal open={playingFullscreen} onClose={() => setPlayingFullscreen(false)} />
    </>
  );
}
