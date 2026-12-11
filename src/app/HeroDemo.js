"use client";

import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";

export default function HeroDemo() {
  const [phase, setPhase] = useState("nested"); // "scattered" | "nested"

  const replay = () => {
    setPhase("scattered");
    window.setTimeout(() => {
      setPhase("nested");
    }, 650);
  };

  return (
    <div className="dn-hero-card">
      <div className="dn-hero-card-bar">
        <span className="dn-hero-card-title">
          <span className="dn-live-dot" /> Sheet 01 · Illustrative Layout
        </span>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            className="dn-demo-btn"
            onClick={() => setPhase((p) => (p === "nested" ? "scattered" : "nested"))}
          >
            {phase === "nested" ? "Show Before" : "Show Nested"}
          </button>
          <button type="button" className="dn-demo-btn" onClick={replay} aria-label="Replay placement animation">
            {phase === "scattered" ? <Play size={12} /> : <RotateCcw size={12} />} Replay
          </button>
        </div>
      </div>

      <div className="dn-hero-svg-wrap">
        <svg
          viewBox="0 0 640 350"
          role="img"
          aria-labelledby="hero-demo-title hero-demo-desc"
          className={`dn-hero-svg ${phase === "nested" ? "is-nested" : "is-scattered"}`}
        >
          <title id="hero-demo-title">Illustrative before and after vector nesting diagram</title>
          <desc id="hero-demo-desc">
            Letters and irregular vector contours move from a loose unnested arrangement into a compact true-shape
            layout inside a bounded sheet with margin and gap guides.
          </desc>

          {/* Sheet & Margin */}
          <rect x="20" y="16" width="600" height="304" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <rect
            x="34"
            y="30"
            width="572"
            height="276"
            fill="none"
            stroke="#CBD5E1"
            strokeDasharray="5 5"
            strokeWidth="1"
          />

          {/* Keep-out zone */}
          <rect x="502" y="30" width="104" height="68" fill="rgba(245, 158, 11, 0.1)" stroke="#D97706" strokeWidth="1.2" />
          <text x="518" y="68" fill="#B45309" fontSize="10.5" fontWeight="700" fontFamily="var(--font-geist-mono)">
            KEEP-OUT
          </text>

          {/* Part 1: L-bracket */}
          <g className="dn-anim-part dn-part-1">
            <path
              d="M0 0 H46 V112 H112 V154 H0 Z"
              fill="#E8F7F0"
              stroke="#176B50"
              strokeWidth="1.6"
            />
          </g>

          {/* Part 2: Letter A with counter */}
          <g className="dn-anim-part dn-part-2">
            <path
              d="M52 0 H88 L138 154 H102 L92 118 H48 L38 154 H2 Z M55 88 H85 L70 36 Z"
              fill="#E8F7F0"
              stroke="#176B50"
              strokeWidth="1.6"
              fillRule="evenodd"
            />
          </g>

          {/* Part 3: Concave C contour */}
          <g className="dn-anim-part dn-part-3">
            <path
              d="M44 0 H98 Q128 0 132 40 L98 46 Q92 26 70 26 Q38 26 38 77 Q38 128 70 128 Q94 128 100 106 L134 114 Q124 154 96 154 H44 Q0 154 0 77 Q0 0 44 0 Z"
              fill="#F1F5F9"
              stroke="#17221E"
              strokeWidth="1.5"
            />
          </g>

          {/* Part 4: Small gusset tucked inside L-bracket pocket */}
          <g className="dn-anim-part dn-part-4">
            <path d="M0 0 H54 V88 H0 Z" fill="#E8F7F0" stroke="#176B50" strokeWidth="1.5" />
            <circle cx="27" cy="44" r="11" fill="#FFFFFF" stroke="#176B50" strokeWidth="1.3" />
          </g>

          {/* Part 5: Small tab tucked into lower area */}
          <g className="dn-anim-part dn-part-5">
            <rect x="0" y="0" width="84" height="54" rx="6" fill="#F1F5F9" stroke="#17221E" strokeWidth="1.5" />
            <circle cx="42" cy="27" r="10" fill="#FFFFFF" stroke="#17221E" strokeWidth="1.3" />
          </g>

          {/* Dimension annotations */}
          <text x="20" y="338" fill="#59665F" fontSize="10.5" fontFamily="var(--font-geist-mono)">
            ILLUSTRATIVE LAYOUT · SAME 5 PARTS &amp; MARGIN · GAP PRESERVED
          </text>
        </svg>
      </div>

      <div className="dn-hero-card-stats">
        <div className="dn-hero-stat">
          <small>Sheet Limit</small>
          <strong>Up to 4 × 8 ft</strong>
        </div>
        <div className="dn-hero-stat">
          <small>Placement</small>
          <strong>True-Shape NFP</strong>
        </div>
        <div className="dn-hero-stat">
          <small>Formats</small>
          <strong>SVG · DXF · PDF</strong>
        </div>
        <div className="dn-hero-stat">
          <small>Processing</small>
          <strong>Browser Local</strong>
        </div>
      </div>
    </div>
  );
}
