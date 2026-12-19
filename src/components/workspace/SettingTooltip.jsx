"use client";

import { useRef, useState } from "react";

const DIAGRAMS = {
  sheetSize: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <defs>
        <marker id="tip-arr" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#c6f36b" />
        </marker>
      </defs>
      <rect x="34" y="16" width="136" height="46" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <line x1="36" y1="9" x2="168" y2="9" stroke="#c6f36b" strokeWidth="1.2" markerStart="url(#tip-arr)" markerEnd="url(#tip-arr)" />
      <text x="102" y="7" fill="#c6f36b" fontSize="8" fontWeight="700" textAnchor="middle">Width (max 4 ft)</text>
      <line x1="22" y1="18" x2="22" y2="60" stroke="#c6f36b" strokeWidth="1.2" />
      <text x="14" y="42" fill="#c6f36b" fontSize="8" fontWeight="700" textAnchor="middle" transform="rotate(-90 14 42)">Height (max 8 ft)</text>
      <text x="102" y="42" fill="#fafaf8" fontSize="9" textAnchor="middle">Usable Sheet</text>
    </svg>
  ),
  margin: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="25" y="10" width="160" height="54" rx="2" fill="#101217" stroke="#e5e7eb" strokeWidth="1.2" />
      <rect x="39" y="20" width="132" height="34" fill="#20242c" stroke="#FB6107" strokeWidth="1.3" strokeDasharray="4 3" />
      <line x1="25" y1="37" x2="39" y2="37" stroke="#FB6107" strokeWidth="1.4" />
      <text x="105" y="40" fill="#fff1e8" fontSize="8.5" fontWeight="700" textAnchor="middle">Nestable Area (Inside Margin)</text>
    </svg>
  ),
  gap: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="26" y="15" width="58" height="44" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <rect x="120" y="15" width="64" height="44" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <line x1="84" y1="37" x2="120" y2="37" stroke="#c6f36b" strokeWidth="1.6" />
      <line x1="84" y1="26" x2="84" y2="48" stroke="#c6f36b" strokeWidth="1" strokeDasharray="2 2" />
      <line x1="120" y1="26" x2="120" y2="48" stroke="#c6f36b" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="89" y="19" width="26" height="13" rx="3" fill="#101217" />
      <text x="102" y="28" fill="#c6f36b" fontSize="8.5" fontWeight="700" textAnchor="middle">gap</text>
    </svg>
  ),
  kerf: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="46" y="18" width="118" height="38" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <rect x="40" y="12" width="130" height="50" rx="3" fill="none" stroke="#f08080" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="105" y="40" fill="#fafaf8" fontSize="8.5" fontWeight="700" textAnchor="middle">Part + Laser Kerf</text>
      <text x="105" y="69" fill="#f08080" fontSize="7.5" textAnchor="middle">Extra beam clearance (export unchanged)</text>
    </svg>
  ),
  rotation: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <path d="M26 54 L26 20 L42 20 L42 40 L60 40 L60 54 Z" fill="#20242c" stroke="#FB6107" strokeWidth="1.3" />
      <text x="43" y="66" fill="#fafaf8" fontSize="8" textAnchor="middle">0°</text>
      <path d="M84 20 L118 20 L118 36 L98 36 L98 54 L84 54 Z" fill="#20242c" stroke="#c6f36b" strokeWidth="1.3" />
      <text x="101" y="66" fill="#c6f36b" fontSize="8" textAnchor="middle">90°</text>
      <path d="M174 20 L174 54 L158 54 L158 34 L140 34 L140 20 Z" fill="#20242c" stroke="#FF9E64" strokeWidth="1.3" />
      <text x="157" y="66" fill="#FF9E64" fontSize="8" textAnchor="middle">180°</text>
    </svg>
  ),
  holePacking: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <circle cx="105" cy="37" r="28" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <circle cx="105" cy="37" r="16" fill="#101217" stroke="#e5e7eb" strokeWidth="1.1" />
      <rect x="96" y="28" width="18" height="18" rx="2" fill="#FB6107" fillOpacity="0.45" stroke="#FB6107" strokeWidth="1.3" />
      <text x="166" y="34" fill="#fff1e8" fontSize="7.5" textAnchor="middle">Nested</text>
      <text x="166" y="44" fill="#fff1e8" fontSize="7.5" textAnchor="middle">in hole</text>
    </svg>
  ),
  mirror: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <path d="M36 56 L36 18 L52 18 L52 42 L74 42 L74 56 Z" fill="#20242c" stroke="#FB6107" strokeWidth="1.3" />
      <line x1="105" y1="10" x2="105" y2="64" stroke="#e5e7eb" strokeWidth="1.2" strokeDasharray="4 3" />
      <path d="M174 56 L174 18 L158 18 L158 42 L136 42 L136 56 Z" fill="#20242c" stroke="#c6f36b" strokeWidth="1.3" />
      <text x="105" y="69" fill="#fafaf8" fontSize="7.5" textAnchor="middle">Horizontal Flip</text>
    </svg>
  ),
  grain: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <line x1="16" y1="16" x2="194" y2="16" stroke="#6b7280" strokeWidth="1" />
      <line x1="16" y1="30" x2="194" y2="30" stroke="#6b7280" strokeWidth="1" />
      <line x1="16" y1="44" x2="194" y2="44" stroke="#6b7280" strokeWidth="1" />
      <line x1="16" y1="58" x2="194" y2="58" stroke="#6b7280" strokeWidth="1" />
      <rect x="60" y="22" width="90" height="30" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <text x="105" y="40" fill="#fafaf8" fontSize="8.5" fontWeight="700" textAnchor="middle">0° / 180° Aligned</text>
    </svg>
  ),
  objective: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="18" y="10" width="38" height="52" fill="#20242c" stroke="#FB6107" strokeWidth="1.2" />
      <rect x="60" y="10" width="32" height="28" fill="#20242c" stroke="#FB6107" strokeWidth="1.2" />
      <rect x="60" y="42" width="32" height="20" fill="#20242c" stroke="#FB6107" strokeWidth="1.2" />
      <line x1="98" y1="8" x2="98" y2="66" stroke="#c6f36b" strokeWidth="1.4" strokeDasharray="3 2" />
      <text x="150" y="34" fill="#c6f36b" fontSize="8.5" fontWeight="700" textAnchor="middle">Compact vs</text>
      <text x="150" y="46" fill="#c6f36b" fontSize="8.5" fontWeight="700" textAnchor="middle">Min Feed</text>
    </svg>
  ),
  tolerance: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <path d="M24 54 Q 105 4 186 54" fill="none" stroke="#FB6107" strokeWidth="2" />
      <polyline points="24,54 64,29 105,19 146,29 186,54" fill="none" stroke="#c6f36b" strokeWidth="1.2" strokeDasharray="3 2" />
      <text x="105" y="64" fill="#fafaf8" fontSize="8" textAnchor="middle">Max curve deviation δ (exact curves exported)</text>
    </svg>
  ),
  budget: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <polyline points="22,56 60,40 100,26 144,18 184,16" fill="none" stroke="#FB6107" strokeWidth="2" />
      <circle cx="60" cy="40" r="3" fill="#FB6107" />
      <circle cx="100" cy="26" r="3" fill="#FB6107" />
      <circle cx="184" cy="16" r="3.5" fill="#c6f36b" />
      <text x="105" y="66" fill="#fafaf8" fontSize="8" textAnchor="middle">More trials → tighter packing</text>
    </svg>
  ),
  maxSheets: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="20" y="14" width="46" height="44" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.2" />
      <rect x="82" y="14" width="46" height="44" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.2" />
      <rect x="144" y="14" width="46" height="44" rx="2" fill="#101217" stroke="#c6f36b" strokeWidth="1.2" strokeDasharray="3 2" />
      <text x="43" y="39" fill="#fafaf8" fontSize="9" fontWeight="700" textAnchor="middle">01</text>
      <text x="105" y="39" fill="#fafaf8" fontSize="9" fontWeight="700" textAnchor="middle">02</text>
      <text x="167" y="39" fill="#c6f36b" fontSize="9" fontWeight="700" textAnchor="middle">Auto…</text>
    </svg>
  ),
  svgPpi: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="24" y="14" width="52" height="40" rx="2" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <text x="50" y="38" fill="#fafaf8" fontSize="9" fontWeight="700" textAnchor="middle">96 px</text>
      <line x1="84" y1="34" x2="126" y2="34" stroke="#c6f36b" strokeWidth="1.5" />
      <rect x="134" y="14" width="52" height="40" rx="2" fill="#101217" stroke="#c6f36b" strokeWidth="1.2" />
      <text x="160" y="38" fill="#c6f36b" fontSize="9" fontWeight="700" textAnchor="middle">1 inch</text>
      <text x="105" y="66" fill="#fafaf8" fontSize="8" textAnchor="middle">Scale for unitless SVG files</text>
    </svg>
  ),
  dxfUnits: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <rect x="28" y="16" width="154" height="36" rx="3" fill="#20242c" stroke="#FB6107" strokeWidth="1.3" />
      <text x="105" y="38" fill="#fafaf8" fontSize="10" fontWeight="700" textAnchor="middle">mm · inches · cm</text>
      <text x="105" y="65" fill="#c6f36b" fontSize="8" textAnchor="middle">DXF export unit ($INSUNITS)</text>
    </svg>
  ),
  gaTuning: (
    <svg viewBox="0 0 210 74" width="204" height="72">
      <circle cx="44" cy="36" r="12" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <circle cx="105" cy="28" r="14" fill="#20242c" stroke="#c6f36b" strokeWidth="1.4" />
      <circle cx="166" cy="38" r="11" fill="#20242c" stroke="#FB6107" strokeWidth="1.4" />
      <line x1="56" y1="34" x2="91" y2="30" stroke="#c6f36b" strokeWidth="1.2" strokeDasharray="3 2" />
      <line x1="119" y1="30" x2="155" y2="36" stroke="#c6f36b" strokeWidth="1.2" strokeDasharray="3 2" />
      <text x="105" y="66" fill="#fafaf8" fontSize="8" textAnchor="middle">Genetic search population, mutation &amp; seed</text>
    </svg>
  ),
};

export default function SettingTooltip({ title, description, diagram }) {
  const triggerRef = useRef(null);
  const [pos, setPos] = useState(null);

  const show = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 195, Math.max(12, rect.top - 12));
    const left = Math.min(window.innerWidth - 266, rect.right + 10);
    setPos({ top, left });
  };

  const hide = () => setPos(null);

  return (
    <span className="phase2-tip-wrap" onMouseLeave={hide}>
      <button
        ref={triggerRef}
        type="button"
        className="phase2-tip-trigger"
        aria-label={`Help for ${title}`}
        onMouseEnter={show}
        onMouseLeave={hide}
      >
        ?
      </button>
      {pos && (
        <div className="phase2-tip-card" style={{ top: pos.top, left: pos.left }} role="tooltip">
          <strong>{title}</strong>
          {diagram && DIAGRAMS[diagram] && <div className="phase2-tip-diagram">{DIAGRAMS[diagram]}</div>}
          <p>{description}</p>
        </div>
      )}
    </span>
  );
}
