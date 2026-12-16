"use client";

import Image from "next/image";
import { useRef, useState } from "react";

const STATES = [
  {
    id: "source",
    label: "1. Source artwork",
    src: "/showcase/source-signage.svg",
    width: 320,
    height: 120,
    alt: "Source SVG sample-letters-ABO.svg containing Letter-A, Letter-B, and Letter-O",
    caption:
      "Original sample-letters-ABO.svg (320 × 120 mm): three closed contours with enclosed counters — Letter-A (80 × 85 mm, 1 hole), Letter-B (76 × 90 mm, 2 holes), and Letter-O (86 × 90 mm, 1 hole).",
    isSource: true,
  },
  {
    id: "setup",
    label: "2. Sheet setup",
    src: "/showcase/ui-sheet-setup.png",
    width: 1440,
    height: 900,
    alt: "DottNest workspace configured with 6 sets (18 parts) on a 600 by 400 mm sheet and Keep-out 1",
    caption:
      "Multiplied to 6 sets (18 total parts) on a 600 × 400 mm sheet with 5 mm margin, 2 mm part gap, and Keep-out 1 positioned in the top-left clamp area.",
    isSource: false,
  },
  {
    id: "validated",
    label: "3. Validated layout",
    src: "/showcase/workspace-nested.png",
    width: 1440,
    height: 900,
    alt: "DottNest workspace showing 18 nested signage letters on Sheet 01 with Validated layout status",
    caption:
      "True-shape NFP placement completed with 0 collisions and 0 unplaced parts. Selected Letter-B 1 is highlighted at X 5 · Y 92 mm, ready for SVG, DXF, or PDF export.",
    isSource: false,
  },
];

export default function WorkshopViewer() {
  const [activeId, setActiveId] = useState("validated");
  const tabRefs = useRef([]);
  const current = STATES.find((s) => s.id === activeId) || STATES[2];

  const onTabKeyDown = (e, index) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % STATES.length;
      setActiveId(STATES[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + STATES.length) % STATES.length;
      setActiveId(STATES[prev].id);
      tabRefs.current[prev]?.focus();
    }
  };

  return (
    <div className="dn-viewer-shell">
      <div className="dn-viewer-tabs" role="tablist" aria-label="Workshop project stages">
        {STATES.map((st, idx) => {
          const isSelected = st.id === activeId;
          return (
            <button
              key={st.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${st.id}`}
              aria-selected={isSelected}
              aria-controls={`panel-${st.id}`}
              tabIndex={isSelected ? 0 : -1}
              className={`dn-viewer-tab ${isSelected ? "is-active" : ""}`}
              onClick={() => setActiveId(st.id)}
              onKeyDown={(e) => onTabKeyDown(e, idx)}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${current.id}`}
        aria-labelledby={`tab-${current.id}`}
        className="dn-viewer-stage"
      >
        <div className={`dn-shot-frame ${current.isSource ? "dn-source-stage" : ""}`}>
          <Image
            src={current.src}
            alt={current.alt}
            width={current.width}
            height={current.height}
            className="dn-shot-img"
          />
        </div>

        <p className="dn-viewer-caption">{current.caption}</p>

        {current.id === "validated" && (
          <div className="dn-callouts" aria-label="Measured nesting results">
            <div>
              <strong>18 placed · 0 unplaced</strong>
              <span>6 sets on Sheet 01 (600 × 400 mm)</span>
            </div>
            <div>
              <strong>69,783 mm² used (29.1%)</strong>
              <span>31.4% usable · 170,217 mm² wastage (70.9%)</span>
            </div>
            <div>
              <strong>512.65 mm feed length</strong>
              <span>5 mm margin · 2 mm gap · Keep-out 1 active</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
