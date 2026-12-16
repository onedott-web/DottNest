"use client";

import { useEffect, useState } from "react";
import { ANIMATED_PARTS, SETTLED_PARTS, SHEET_BOX } from "@/data/auth/nestingArtwork";
import styles from "./NestingCanvas.module.css";

function SelectionHandles({ bbox, className }) {
  const { x, y, width, height } = bbox;
  const s = 5;
  return (
    <g className={className} pointerEvents="none">
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="#FB6107" strokeWidth="1" strokeDasharray="3 3" />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} fill="#FFFFFF" stroke="#FB6107" strokeWidth="1.2" />
      <rect x={x + width - s / 2} y={y - s / 2} width={s} height={s} fill="#FFFFFF" stroke="#FB6107" strokeWidth="1.2" />
      <rect x={x - s / 2} y={y + height - s / 2} width={s} height={s} fill="#FFFFFF" stroke="#FB6107" strokeWidth="1.2" />
      <rect x={x + width - s / 2} y={y + height - s / 2} width={s} height={s} fill="#FFFFFF" stroke="#FB6107" strokeWidth="1.2" />
    </g>
  );
}

export default function NestingCanvas() {
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const { x, y, width, height } = SHEET_BOX;

  return (
    <div className={`${styles.canvasRoot} ${tabHidden ? styles.isPaused : ""}`} aria-hidden="true">
      <svg viewBox="0 0 820 442" className={styles.canvasSvg} role="presentation">
        <defs>
          <filter id="dn-sheet-shadow" x="-4%" y="-4%" width="108%" height="112%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#252422" floodOpacity="0.06" />
          </filter>
        </defs>

        {/* Top width dimension (1220 mm) */}
        <g className={styles.hideOnCompact}>
          <line x1={x} y1={24} x2={x + width} y2={24} className={styles.dimLine} />
          <line x1={x} y1={18} x2={x} y2={32} className={styles.dimLine} />
          <line x1={x + width} y1={18} x2={x + width} y2={32} className={styles.dimLine} />
          <path d={`M ${x} 24 L ${x + 6} 21 V 27 Z`} fill="#76736E" />
          <path d={`M ${x + width} 24 L ${x + width - 6} 21 V 27 Z`} fill="#76736E" />
          <rect x={x + width / 2 - 34} y={14} width={68} height={18} fill="#FFFCF2" />
          <text x={x + width / 2} y={27} textAnchor="middle" className={styles.dimText}>
            1220 mm
          </text>
        </g>

        {/* Left height dimension (610 mm) */}
        <g className={styles.hideOnCompact}>
          <line x1={38} y1={y} x2={38} y2={y + height} className={styles.dimLine} />
          <line x1={31} y1={y} x2={45} y2={y} className={styles.dimLine} />
          <line x1={31} y1={y + height} x2={45} y2={y + height} className={styles.dimLine} />
          <path d={`M 38 ${y} L 35 ${y + 6} H 41 Z`} fill="#76736E" />
          <path d={`M 38 ${y + height} L 35 ${y + height - 6} H 41 Z`} fill="#76736E" />
          <text
            x={26}
            y={y + height / 2}
            textAnchor="middle"
            transform={`rotate(-90 26 ${y + height / 2})`}
            className={styles.dimText}
          >
            610 mm
          </text>
        </g>

        {/* Main Cutting Sheet */}
        <g filter="url(#dn-sheet-shadow)">
          <rect x={x} y={y} width={width} height={height} rx="3" className={styles.sheetSurface} />
        </g>

        {/* Corner Registration Marks */}
        <g className={styles.regMark}>
          <path d={`M ${x + 6} ${y + 14} V ${y + 6} H ${x + 14}`} />
          <path d={`M ${x + width - 14} ${y + 6} H ${x + width - 6} V ${y + 14}`} />
          <path d={`M ${x + 6} ${y + height - 14} V ${y + height - 6} H ${x + 14}`} />
          <path d={`M ${x + width - 14} ${y + height - 6} H ${x + width - 6} V ${y + height - 14}`} />
        </g>

        {/* Settled & Animated Laser Cutting Parts */}
        <g className={styles.cycleFade}>
          {SETTLED_PARTS.map((part) => (
            <path
              key={part.id}
              d={part.d}
              className={
                part.variant === "charcoal"
                  ? styles.partCharcoal
                  : part.variant === "outline"
                    ? styles.partOutline
                    : styles.partNeutral
              }
            />
          ))}

          {ANIMATED_PARTS.map((part) => {
            const fillClass =
              part.id === "active-bracket"
                ? styles.activeFillBracket
                : part.id === "active-component"
                  ? styles.activeFillBadge
                  : styles.activeFillTab;
            const selClass =
              part.id === "active-bracket"
                ? styles.selBoxBracket
                : part.id === "active-component"
                  ? styles.selBoxBadge
                  : styles.selBoxTab;

            return (
              <g key={part.id} className={styles[part.className]}>
                <path d={part.d} className={fillClass} />
                <SelectionHandles bbox={part.bbox} className={selClass} />
              </g>
            );
          })}
        </g>

        {/* Sheet Completion Highlight */}
        <rect x={x} y={y} width={width} height={height} rx="3" className={styles.sheetCompleteBorder} />

        {/* Subtle Technical Status Footer */}
        <g className={styles.hideOnCompact}>
          <circle cx={x + 6} cy={y + height + 24} r="3.5" className={styles.statusDot} />
          <text x={x + 16} y={y + height + 27} className={styles.statusLabel}>
            22 parts · 2.0 mm clearance · 0 collisions
          </text>
          <text x={x + width} y={y + height + 27} textAnchor="end" className={styles.statusLabel}>
            SHEET 01 / 2:1
          </text>
        </g>
      </svg>
    </div>
  );
}
