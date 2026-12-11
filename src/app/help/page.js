"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Link2, Search } from "lucide-react";
import { BRAND } from "../../config/brand.js";
import { PublicFooter, PublicHeader } from "../PublicChrome.js";

const sections = [
  {
    id: "quick-start",
    title: "Quick start",
    aliases: "start workflow import nest export",
    content:
      "Import a supported vector or raster file, verify physical units and dimensions, include the parts you want to nest, configure your sheet size, margin, and gap, run true-shape NFP nesting, and validate before exporting cut files.",
    steps: [
      "Import an SVG, DXF, vector PDF, or PNG/JPG image into the workspace.",
      "Review physical dimensions and confirm units if prompted.",
      "Include required parts and set quantities or multiply sets.",
      "Configure sheet dimensions (up to 4 × 8 ft), margin, gap, kerf, and keep-outs.",
      "Click Start nesting and monitor progress in the background Web Worker.",
      "Confirm 0 collision alerts and export SVG, DXF, vector PDF, or a ZIP bundle.",
    ],
  },
  {
    id: "import",
    title: "Importing files",
    aliases: "svg dxf pdf png jpg raster trace ppi units dottnest",
    content:
      "DottNest parses vector geometry locally in your browser without uploading your files. Unitless SVGs prompt for a physical scale rather than silently guessing.",
    bullets: [
      "SVG: Preserves cubic/quadratic Bezier curves, transforms, viewBox, and physical units (mm, cm, in, pt, pc, px). Choose CSS PPI (96 CSS, 72 Illustrator, 90 legacy Inkscape) when importing pixel-sized SVGs.",
      "DXF: Parses ASCII DXF 2D entities including LWPOLYLINE (with arc bulges), POLYLINE, LINE stitching (configurable stitch tolerance), CIRCLE, ARC, and ELLIPSE.",
      "Vector PDF: Extracts vector paths scaled at 72 pt/in to millimetres.",
      "PNG / JPG: Binary contour tracing with adjustable threshold, invert toggle, color channel selection, and required physical target width in mm.",
      ".dottnest: Restores schema v2 project files including parts, sheet configuration, keep-outs, and locks.",
    ],
  },
  {
    id: "parts",
    title: "Parts list & overrides",
    aliases: "thumbnails holes islands cut engrave quantity duplicate delete",
    content:
      "Each closed outer contour becomes a manageable part with enclosed holes and island-in-hole containment preserved automatically.",
    bullets: [
      "Thumbnails render with proportional padding so tall, wide, or thin shapes are never clipped.",
      "Set operation tags (cut or engrave), toggle include/exclude, or adjust per-part quantity from 1 to 500.",
      "Duplicate or delete parts, and apply per-part rotation policy or mirror overrides.",
    ],
  },
  {
    id: "sets",
    title: "Bulk Sets & kit multiplier",
    aliases: "sets multiply boxes kits set all",
    content:
      "The Sets bar below Include all / Clear lets you scale quantities across multiple parts in a single undoable step.",
    bullets: [
      "Target scope: Applies to currently selected/included parts when at least one part is included; falls back to all parts when none are included.",
      "Set all: Sets every targeted part's quantity to the entered number N (1–500).",
      "×N: Multiplies each targeted part's existing quantity by N (clamped to 500). Example: 4 sides + 2 lids × 10 kits = 40 sides + 20 lids.",
    ],
  },
  {
    id: "sheets",
    title: "Sheets, units & keep-outs",
    aliases: "4x8 feet mm inches margin auto manual max sheets keepout",
    content:
      "Internal geometry is stored in millimetres while display units convert seamlessly between mm and inches.",
    bullets: [
      "Maximum sheet size: 4 × 8 ft (48 × 96 in / 1219.2 × 2438.4 mm).",
      "Sheet modes: Auto overflows remaining parts across sheets automatically; Manual caps the run to your chosen sheet count (up to 20 sheets max).",
      "Unplaced parts that cannot fit within sheet bounds, margins, keep-outs, and sheet limits are listed explicitly.",
      "Keep-outs: Add rectangular clamp/fixture exclusion zones, drag them on the canvas, or position them using live edge-distance measurements.",
    ],
  },
  {
    id: "spacing",
    title: "Margin, part gap & kerf",
    aliases: "clearance conservative double compensation",
    content:
      "Understand how margin, part gap, and kerf interact so you do not accidentally double-compensate in CAM.",
    bullets: [
      "Sheet margin: Inset clearance around all four outer edges of the stock sheet.",
      "Part gap: Minimum distance maintained between finished part contours.",
      "Gap mode vs. Conservative mode: In Gap mode, kerf is informational only. In Conservative mode, effective spacing becomes gap + kerf.",
    ],
    warning:
      "Do not apply kerf compensation in both DottNest (Conservative mode) and your CAM/laser software unless intended. Always verify final cut dimensions in CAM.",
  },
  {
    id: "nesting",
    title: "Nesting engine & search budgets",
    aliases: "nfp ga rotation grain mirror hole packing fast balanced thorough strip compact",
    content:
      "Nesting runs in a background Web Worker using No-Fit Polygon (NFP) and Inner-Fit Polygon (IFP) candidate generation, concave pocket compaction, and Genetic Algorithm ordering.",
    bullets: [
      "Rotation policies: None (0°), Orthogonal (0°/90°/180°/270°), 45° (8 angles), or 15° (24 angles). Grain direction lock (X or Y) restricts rotation to 0°/180° (or 0°).",
      "Optional mirroring and hole-in-part packing (places smaller parts inside enclosed holes of larger parts).",
      "Search budgets: Fast (5s / 8 trials), Balanced (30s / 24 trials), Thorough (120s / 48 trials) are nominal configured search budgets, not guaranteed completion times.",
      "Objectives: Compact (minimizes sheet count and X+Y extent) or Strip (minimizes horizontal feed length X).",
      "Cancelling an active run terminates the worker and restores your pre-nest layout.",
    ],
  },
  {
    id: "canvas",
    title: "Canvas editing & locking",
    aliases: "pan zoom drag context toolbar right click lock undo redo",
    content:
      "Inspect and adjust any nested placement directly on the interactive sheet canvas.",
    bullets: [
      "Zoom 50%–1600% inside the canvas stage (Ctrl/scroll zooms only the sheet, never the browser page) plus Fit-to-view.",
      "Left-click to select and drag parts; right-click a part to open its contextual Rotate/Mirror/Lock/Inspect bar (right-clicking empty canvas keeps the browser menu).",
      "Lock individual parts (L) or Lock All so fixed placements stay put on subsequent nesting runs.",
      "Undo / Redo supports up to 25 history snapshots.",
    ],
  },
  {
    id: "validation",
    title: "Validation & collision alerts",
    aliases: "collision overlap bounds margin re-check dismiss",
    content:
      "An independent layout validator checks every sheet for out-of-bounds geometry, margin violations, keep-out overlaps, part-to-part collisions, and stale or unplaced states.",
    warning:
      "Colliding parts highlight in red and appear in the Collision Alert panel. Clicking Dismiss hides the alert banner only — it does not resolve the collision or authorize export. Fix the geometry and click Re-check.",
  },
  {
    id: "export",
    title: "Exporting cut files & reports",
    aliases: "svg dxf pdf zip json csv png jpg dpi",
    content:
      "Production exports unlock once layout validation passes for the current revision.",
    bullets: [
      "SVG (.svg): Millimetre-accurate cut and engrave contours.",
      "DXF (.dxf): ASCII R2000 format in millimetres (y-up).",
      "Vector PDF (.pdf): Vector paths scaled at 72 pt/in.",
      "ZIP (.zip): Multi-sheet bundle containing cut files and reports.",
      "JSON / CSV: Layout utilization, feed length, wastage, and placement coordinates.",
      "PNG / JPG: Watermarked preview image (150 DPI default) — not a production cut file.",
    ],
  },
  {
    id: "projects",
    title: "Local storage & backups",
    aliases: "indexeddb autosave resume backup clear data",
    content:
      "Active projects autosave locally to IndexedDB in your browser and can be resumed from the homepage or exported anytime via Backup (.dottnest).",
    warning:
      "Clearing browser site data, using private/incognito sessions, or exceeding browser storage quota can remove IndexedDB saves. Download .dottnest backups for important jobs.",
  },
  {
    id: "shortcuts",
    title: "Keyboard & mouse shortcuts",
    aliases: "keys hotkeys ctrl z y s e enter r m l arrows",
    content:
      "Keyboard shortcuts work when focus is outside text inputs, selects, and textareas. Browser-reserved keys cannot be overridden.",
    shortcuts: [
      ["Undo", "Ctrl/Cmd + Z"],
      ["Redo", "Ctrl/Cmd + Y"],
      ["Download .dottnest backup", "Ctrl/Cmd + S"],
      ["Open Export modal", "Ctrl/Cmd + E"],
      ["Start nesting", "Ctrl/Cmd + Enter"],
      ["Rotate selected ±90°", "R / Shift + R"],
      ["Mirror selected part", "M"],
      ["Lock / unlock selected part", "L"],
      ["Nudge selected part", "Arrow keys"],
      ["Part context bar / Browser menu", "Right-click part / canvas"],
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    aliases: "wrong size missing paths oversized collision slow export disabled",
    content: "Common issues and how to resolve them quickly:",
    bullets: [
      "Wrong imported dimensions: Verify source physical units, confirm PPI for px SVGs, toggle mm/in display units, and compare a known length before nesting.",
      "Parts not fitting: Check the 4 × 8 ft max sheet size, margin, gap, keep-outs, and rotation restrictions; enable Auto multi-sheet or adjust quantities. DottNest never auto-scales parts.",
      "Layout collision: Move or rotate colliding parts, review the highlighted violation, and click Re-check. Dismissing the alert does not fix geometry.",
      "Slow search: Switch to Fast budget or fewer rotation angles (e.g. Orthogonal); Cancel restores your previous layout.",
      "Export disabled: Resolve validation errors, stale revision, or unplaced conditions first.",
      "Raster trace missing holes: Adjust threshold and invert options, and confirm target physical width.",
      "Project missing: Verify you are on the same browser, profile, and site origin, or reopen a saved .dottnest backup.",
    ],
  },
  {
    id: "faq",
    title: "Frequently asked questions",
    aliases: "coreldraw illustrator cdr ai eps free optimal",
    content:
      "Answers to common workflow questions. For general overview questions, see also the Homepage FAQ.",
    bullets: [
      "Does DottNest guarantee globally optimal packing? No — it searches NFP/IFP and Genetic Algorithm candidates within your chosen budget and returns the best layout found.",
      "Can I open CDR, AI, or EPS directly? No — export to SVG, ASCII DXF, or vector PDF from your design tool first.",
      "Does DottNest control my laser directly? No — it outputs validated layout files; always verify cut order and machine settings in your CAM software.",
    ],
  },
  {
    id: "contact",
    title: "OneDott & issue reporting",
    aliases: "onedott support bug report contact email instagram",
    content: `DottNest is developed by ${BRAND.publisherName} (${BRAND.publisherWebsite}). Reach out via ${BRAND.contactEmail} or ${BRAND.instagramHandle} (${BRAND.instagramUrl}).`,
    bullets: [
      "When reporting an issue, include: file format (SVG/DXF/PDF/raster), sheet & spacing settings, browser/OS version, and exact steps to reproduce.",
      "Do not share sensitive customer design files without permission.",
    ],
  },
];

export default function Help() {
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const searchRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const matchedIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      sections
        .filter((s) =>
          `${s.title} ${s.aliases} ${s.content} ${(s.bullets || []).join(" ")} ${(s.steps || []).join(" ")}`
            .toLowerCase()
            .includes(q),
        )
        .map((s) => s.id),
    );
  }, [query]);

  const copyAnchor = (id) => {
    const url = `${window.location.origin}/help#${id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(""), 1600);
  };

  return (
    <main className="dn-page">
      <PublicHeader activeRoute="/help" />

      <section className="dn-help-hero">
        <div className="dn-wrap">
          <span className="dn-eyebrow">PRODUCT MANUAL · DOTTNEST</span>
          <h1>How can we help?</h1>
          <p>Learn to import, arrange, validate and export your designs with DottNest.</p>
          <div className="dn-help-toolbar">
            <label className="dn-help-search">
              <Search size={17} />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search manual (e.g. DXF, keep-out, 30 kits, Ctrl+Z)…"
                aria-label="Search help topics"
              />
              <kbd>Ctrl K</kbd>
            </label>
            <Link className="dn-btn dn-btn-primary dn-btn-sm" href="/workspace">
              Open workspace <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="dn-wrap dn-help-layout">
        <aside className="dn-help-toc" aria-label="Help topics">
          <b>Topics</b>
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.title}
            </a>
          ))}
        </aside>

        <div className="dn-guide-list">
          {matchedIds && matchedIds.size === 0 && (
            <div className="dn-guide-card">
              <div className="dn-guide-head">
                <h2>No topics match &ldquo;{query}&rdquo;</h2>
              </div>
              <p>Try searching for &ldquo;SVG&rdquo;, &ldquo;DXF&rdquo;, &ldquo;kerf&rdquo;, &ldquo;sets&rdquo;, or clear the search box.</p>
              <button
                type="button"
                className="dn-btn dn-btn-secondary dn-btn-sm"
                style={{ marginTop: 12 }}
                onClick={() => setQuery("")}
              >
                Clear search
              </button>
            </div>
          )}

          {sections.map((s) => {
            const hidden = matchedIds ? !matchedIds.has(s.id) : false;
            return (
              <article className={`dn-guide-card ${hidden ? "is-hidden" : ""}`} id={s.id} key={s.id}>
                <div className="dn-guide-head">
                  <h2>{s.title}</h2>
                  <button
                    type="button"
                    className="dn-anchor-btn"
                    onClick={() => copyAnchor(s.id)}
                    aria-label={`Copy link to ${s.title}`}
                  >
                    {copiedId === s.id ? <Check size={12} /> : <Link2 size={12} />}
                    {copiedId === s.id ? "Copied" : `#${s.id}`}
                  </button>
                </div>
                <p>{s.content}</p>
                {s.steps && (
                  <ol>
                    {s.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}
                {s.bullets && (
                  <ul>
                    {s.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {s.shortcuts && (
                  <div className="dn-shortcuts-grid">
                    {s.shortcuts.map(([action, keys]) => (
                      <div className="dn-shortcut-item" key={action}>
                        <span>{action}</span>
                        <kbd>{keys}</kbd>
                      </div>
                    ))}
                  </div>
                )}
                {s.warning && <div className="dn-callout dn-callout-warn">{s.warning}</div>}
              </article>
            );
          })}

          <div className="dn-quick-strip" style={{ marginTop: 8 }}>
            <div>
              <strong style={{ display: "block", fontSize: 16 }}>Ready to apply this in the workspace?</strong>
              <span style={{ fontSize: 13.5, color: "#59665f" }}>
                Your projects stay in local browser storage with downloadable .dottnest backups.
              </span>
            </div>
            <Link className="dn-btn dn-btn-primary" href="/workspace">
              Open workspace <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
