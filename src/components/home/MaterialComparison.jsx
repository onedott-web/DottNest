"use client";

import { useState } from "react";

export default function MaterialComparison() {
  const [mode, setMode] = useState("nested");

  const isNested = mode === "nested";

  return (
    <div className="rounded-3xl border border-[#101217]/15 bg-white p-6 shadow-xl sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#101217]/60">
            4×8 ft sheet · 24 parts
          </p>
          <h3 className="mt-1 text-xl font-bold text-[#101217]">
            {isNested ? "DottNest true-shape nesting" : "Manual bounding-box layout"}
          </h3>
        </div>

        <div className="inline-flex rounded-full border border-[#101217]/15 bg-[#FAFAF8] p-1">
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !isNested ? "bg-[#101217] text-white" : "text-[#101217]/70 hover:text-[#101217]"
            }`}
          >
            Manual
          </button>
          <button
            type="button"
            onClick={() => setMode("nested")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              isNested ? "bg-[#FB6107] text-white" : "text-[#101217]/70 hover:text-[#101217]"
            }`}
          >
            DottNest
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#101217]/15 bg-[#101217] p-4">
        <svg
          viewBox="0 0 420 180"
          className="h-auto w-full"
          role="img"
          aria-label={isNested ? "Compact true-shape nested sheet" : "Spread out manual sheet"}
        >
          <rect
            x="6"
            y="6"
            width="408"
            height="168"
            rx="8"
            fill="#101217"
            stroke="rgba(255,255,255,0.2)"
            strokeDasharray="4 4"
          />
          {isNested ? (
            <>
              <rect x="16" y="16" width="84" height="72" rx="6" fill="#C6F36B" fillOpacity="0.24" stroke="#C6F36B" strokeWidth="1.5" />
              <rect x="106" y="16" width="68" height="72" rx="6" fill="#FB6107" fillOpacity="0.24" stroke="#FB6107" strokeWidth="1.5" />
              <rect x="180" y="16" width="54" height="72" rx="6" fill="#5271FF" fillOpacity="0.24" stroke="#5271FF" strokeWidth="1.5" />
              <rect x="16" y="94" width="110" height="70" rx="6" fill="#C5B8F5" fillOpacity="0.24" stroke="#C5B8F5" strokeWidth="1.5" />
              <rect x="132" y="94" width="102" height="70" rx="6" fill="#C6F36B" fillOpacity="0.24" stroke="#C6F36B" strokeWidth="1.5" />
              <rect x="244" y="16" width="158" height="148" rx="6" fill="none" stroke="rgba(198,243,107,0.5)" strokeDasharray="5 4" />
              <text x="323" y="88" textAnchor="middle" fill="#C6F36B" fontSize="13" fontWeight="700">
                38% offcut saved
              </text>
              <text x="323" y="106" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10">
                Reusable for next job
              </text>
            </>
          ) : (
            <>
              <rect x="18" y="18" width="90" height="72" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
              <rect x="128" y="22" width="84" height="68" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
              <rect x="234" y="18" width="76" height="74" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
              <rect x="326" y="24" width="76" height="66" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
              <rect x="26" y="108" width="118" height="54" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
              <rect x="166" y="110" width="116" height="52" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
              <rect x="304" y="108" width="94" height="54" rx="6" fill="#E5E7EB" fillOpacity="0.14" stroke="#E5E7EB" strokeWidth="1.2" />
            </>
          )}
        </svg>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-4 border-t border-[#101217]/10 pt-4 text-center sm:text-left">
        <div>
          <div className="text-xs text-[#101217]/60">Sheets required</div>
          <div className="mt-0.5 text-lg font-bold text-[#101217]">
            {isNested ? "1 sheet" : "2 sheets"}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#101217]/60">Usable offcut</div>
          <div className="mt-0.5 text-lg font-bold text-[#101217]">
            {isNested ? "38% intact" : "Scattered"}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#101217]/60">Collision check</div>
          <div className="mt-0.5 text-lg font-bold text-[#101217]">
            {isNested ? "Validated" : "Manual"}
          </div>
        </div>
      </div>
    </div>
  );
}

