"use client";

import { useState } from "react";

export default function ComparisonSlider() {
  const [split, setSplit] = useState(52);
  const [mode, setMode] = useState("split"); // "split" | "bbox" | "trueshape"

  const effectiveSplit = mode === "bbox" ? 100 : mode === "trueshape" ? 0 : split;

  return (
    <div className="dn-compare-shell">
      <div className="dn-compare-bar">
        <span>Illustrative comparison · Identical L, J, and bracket parts on same sheet</span>
        <div className="dn-compare-toggles" role="group" aria-label="Comparison view mode">
          <button
            type="button"
            className={`dn-demo-btn ${mode === "bbox" ? "is-active" : ""}`}
            onClick={() => setMode("bbox")}
          >
            Bounding Box
          </button>
          <button
            type="button"
            className={`dn-demo-btn ${mode === "split" ? "is-active" : ""}`}
            onClick={() => setMode("split")}
          >
            Split Slider
          </button>
          <button
            type="button"
            className={`dn-demo-btn ${mode === "trueshape" ? "is-active" : ""}`}
            onClick={() => setMode("trueshape")}
          >
            True-Shape NFP
          </button>
        </div>
      </div>

      <div className="dn-compare-stage">
        {/* Base Layer: True-Shape NFP */}
        <svg viewBox="0 0 800 320" className="dn-compare-svg" role="img" aria-label="True-shape NFP nesting comparison">
          <rect x="16" y="16" width="768" height="288" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="28" y="28" width="744" height="264" fill="none" stroke="#CBD5E1" strokeDasharray="5 5" />

          {/* Nested L-shapes interlocking + inner pocket parts */}
          <g fill="#E8F7F0" stroke="#176B50" strokeWidth="1.6">
            <path d="M42 44 H84 V196 H196 V236 H42 Z" />
            <path d="M210 236 H168 V84 H56 V44 H210 Z" transform="translate(46, 0)" />
            {/* Small bracket tucked inside concave L pocket */}
            <rect x="102" y="64" width="66" height="114" rx="4" fill="#D1FAE5" stroke="#176B50" />
            {/* Interlocking J shapes */}
            <path d="M274 44 H320 V236 H226 V196 H274 Z" />
            <path d="M336 44 H428 V84 H382 V236 H336 Z" />
            {/* Hole-packed small circle inside spare pocket */}
            <circle cx="436" cy="182" r="28" fill="#E8F7F0" stroke="#176B50" />
          </g>
          <text x="42" y="276" fill="#176B50" fontSize="12" fontWeight="700" fontFamily="var(--font-geist-mono)">
            TRUE-SHAPE NFP + CONCAVE POCKET COMPACTION
          </text>
        </svg>

        {/* Overlay Layer: Bounding Box Packing clipped to split% */}
        <div className="dn-compare-overlay" style={{ clipPath: `inset(0 ${100 - effectiveSplit}% 0 0)` }}>
          <svg viewBox="0 0 800 320" className="dn-compare-svg" aria-hidden="true">
            <rect x="16" y="16" width="768" height="288" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x="28" y="28" width="744" height="264" fill="none" stroke="#CBD5E1" strokeDasharray="5 5" />

            {/* Bounding boxes blocking inner space */}
            <g fill="rgba(148, 163, 184, 0.16)" stroke="#94A3B8" strokeDasharray="4 3" strokeWidth="1.2">
              <rect x="42" y="44" width="154" height="192" />
              <rect x="210" y="44" width="154" height="192" />
              <rect x="378" y="44" width="66" height="114" />
              <rect x="458" y="44" width="94" height="192" />
              <rect x="566" y="44" width="94" height="192" />
            </g>
            <g fill="#E2E8F0" stroke="#475569" strokeWidth="1.4">
              <path d="M42 44 H84 V196 H196 V236 H42 Z" />
              <path d="M210 44 H252 V196 H364 V236 H210 Z" />
              <rect x="378" y="44" width="66" height="114" rx="4" />
              <path d="M506 44 H552 V236 H458 V196 H506 Z" />
              <path d="M614 44 H660 V236 H566 V196 H614 Z" />
            </g>
            <text x="42" y="276" fill="#475569" fontSize="12" fontWeight="700" fontFamily="var(--font-geist-mono)">
              BOUNDING-BOX PACKING (UNUSED CONCAVE POCKETS)
            </text>
          </svg>
        </div>

        {mode === "split" && (
          <div className="dn-compare-divider" style={{ left: `${effectiveSplit}%` }} aria-hidden="true">
            <span className="dn-compare-handle">⇄</span>
          </div>
        )}

        {mode === "split" && (
          <input
            type="range"
            min={5}
            max={95}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            className="dn-compare-range"
            aria-label="Drag to compare bounding-box packing with true-shape NFP placement"
          />
        )}
      </div>

      <p className="dn-compare-caption">
        Technical note: DottNest generates No-Fit Polygon (NFP) and Inner-Fit Polygon (IFP) candidates with two-order
        compaction and iterative Genetic Algorithm search to tuck parts into concave pockets rather than treating parts
        as rectangles.
      </p>
    </div>
  );
}
