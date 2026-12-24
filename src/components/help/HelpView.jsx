"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Link2, Mail, Search, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import AdBanner from "@/components/shared/AdBanner";

const SECTIONS = [
  {
    id: "quick-start",
    group: "Getting Started",
    title: "Quick start",
    aliases: "start workflow getting started first project",
    content:
      "Follow these six steps to go from a raw vector file to a validated production cut layout:",
    steps: [
      "Import an SVG or ASCII DXF file into the workspace.",
      "Review physical dimensions and confirm units if prompted for unitless files.",
      "Include required parts and set quantities or multiply sets.",
      "Configure sheet dimensions (up to 4 × 8 ft), margin, gap, kerf, and keep-outs.",
      "Click Start nesting and monitor progress in the background Web Worker.",
      "Confirm 0 collision alerts and export SVG or DXF.",
    ],
  },
  {
    id: "import",
    group: "Getting Started",
    title: "Importing files & format compatibility",
    aliases: "svg wrong size dxf spline coreldraw ppi units formats",
    content:
      "DottNest parses SVG and ASCII DXF geometry locally in your browser without uploading files. Unitless SVGs prompt for a physical scale rather than silently guessing.",
    table: [
      ["SVG", "Curves, transforms, 96/72/90 PPI selector", "Vector cut / engrave (mm)"],
      ["DXF", "ASCII LWPOLYLINE bulges, SPLINE, LINE stitching, CIRCLE, ARC, ELLIPSE", "ASCII R2000 (mm, y-up)"],
    ],
    bullets: [
      "Using CorelDRAW, Illustrator, or Affinity? Export your artwork as SVG or ASCII DXF for 100% curve accuracy.",
      "Choose CSS PPI (96 CSS, 72 Illustrator, 90 legacy Inkscape) when importing pixel-sized SVGs.",
    ],
  },
  {
    id: "parts",
    group: "Getting Started",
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
    group: "Getting Started",
    title: "Bulk Sets & kit multiplier",
    aliases: "sets multiply boxes kits set all quantities",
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
    group: "Sheet & Nesting",
    title: "Sheets, units & keep-outs",
    aliases: "4x8 feet mm inches margin auto manual max sheets keepout parts not fitting",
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
    group: "Sheet & Nesting",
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
    group: "Sheet & Nesting",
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
    group: "Sheet & Nesting",
    title: "Canvas editing & locking",
    aliases: "pan zoom drag context toolbar right click lock undo redo",
    content:
      "Inspect and adjust any nested placement directly on the interactive sheet canvas.",
    bullets: [
      "Zoom 50%–1600% inside the canvas stage (Ctrl/scroll zooms only the sheet, never the browser page) plus Fit-to-view.",
      "Left-click to select and drag parts; right-click a part to open its contextual Rotate/Mirror/Lock bar (right-clicking empty canvas keeps the browser menu).",
      "Lock individual parts (L) or Lock All so fixed placements stay put on subsequent nesting runs.",
      "Undo / Redo supports up to 25 history snapshots.",
    ],
  },
  {
    id: "validation",
    group: "Validation & Export",
    title: "Validation & collision alerts",
    aliases: "export blocked collision overlap bounds margin re-check dismiss",
    content:
      "An independent layout validator checks every sheet for out-of-bounds geometry, margin violations, keep-out overlaps, part-to-part collisions, and stale or unplaced states.",
    warning:
      "Colliding parts highlight in red and appear in the Collision Alert panel. Clicking Dismiss hides the alert banner only — it does not resolve the collision or authorize export. Fix the geometry and click Re-check.",
  },
  {
    id: "export",
    group: "Validation & Export",
    title: "Exporting cut files (SVG & DXF)",
    aliases: "export blocked svg dxf",
    content:
      "Production exports unlock once layout validation passes for the current revision.",
    bullets: [
      "SVG (.svg): Millimetre-accurate cut and engrave contours.",
      "DXF (.dxf): ASCII R2000 format in millimetres (y-up).",
    ],
  },
  {
    id: "projects",
    group: "Validation & Export",
    title: "Local storage & backups",
    aliases: "indexeddb autosave resume backup clear data project disappeared",
    content:
      "Active projects autosave locally to IndexedDB in your browser and can be resumed from the homepage or exported anytime via Backup (.dottnest).",
    warning:
      "Clearing browser site data, using private/incognito sessions, or exceeding browser storage quota can remove IndexedDB saves. Download .dottnest backups for important jobs.",
  },
  {
    id: "shortcuts",
    group: "Reference & Support",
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
    group: "Reference & Support",
    title: "Troubleshooting",
    aliases: "svg wrong size export blocked parts not fitting project disappeared collision slow",
    content: "Start each issue with the practical check listed first:",
    trouble: [
      [
        "Wrong SVG dimensions",
        "Check first: Confirm the source file's physical units and the workspace SVG PPI setting (96 CSS, 72 Illustrator, or 90 Inkscape). Toggle mm/in display units and verify a known span before nesting.",
      ],
      [
        "Export blocked / disabled",
        "Check first: Open the right-side Collision Alert / validation report. Resolve any overlapping parts, margin/keep-out violations, or unplaced parts, then click Re-check so validation passes for the current revision.",
      ],
      [
        "Parts not fitting on sheet",
        "Check first: Verify sheet size (max 4 × 8 ft), margin, gap, keep-outs, and rotation constraints. Switch Sheet mode to Auto (up to 20 sheets) or adjust part quantities — DottNest never auto-scales parts.",
      ],
      [
        "Project disappeared / missing",
        "Check first: Confirm you are using the same browser, profile, and site origin (IndexedDB is local per browser). If browser site data was cleared, reopen your downloaded .dottnest backup.",
      ],
      [
        "Layout collision after dragging",
        "Check first: Move or rotate the red-highlighted part away from neighbors or keep-out zones and click Re-check. Dismissing the alert hides the banner only and does not fix geometry.",
      ],
      [
        "Slow nesting search",
        "Check first: Switch Budget to Fast (5s) or use Orthogonal rotations instead of 15°/45°. Click Cancel anytime to restore your prior layout.",
      ],
    ],
  },
  {
    id: "faq",
    group: "Reference & Support",
    title: "Frequently asked questions",
    aliases: "coreldraw illustrator cdr ai eps free optimal",
    content:
      "Concise answers to common workflow questions:",
    bullets: [
      "Does DottNest guarantee globally optimal packing? No — it searches NFP/IFP and Genetic Algorithm candidates within your chosen budget and returns the best layout found.",
      "Which file formats does DottNest support? SVG and ASCII DXF (including DXF SPLINE curves). From CorelDRAW or Illustrator, export as SVG or ASCII DXF.",
      "Does DottNest control my laser directly? No — it outputs validated layout files; always verify cut order and machine settings in your CAM software.",
    ],
  },
  {
    id: "contact",
    group: "Reference & Support",
    title: "OneDott & issue reporting",
    aliases: "onedott support bug report contact email instagram",
    content: `DottNest is developed by ${BRAND.publisherName}. For layout support, email ${BRAND.contactEmail} or follow ${BRAND.instagramHandle} on Instagram.`,
    bullets: [
      "When reporting an issue, include: file format (SVG or DXF), sheet & spacing settings, browser/OS version, and exact steps to reproduce.",
      "Do not share sensitive customer design files without permission.",
    ],
  },
];

const GROUPS = ["Getting Started", "Sheet & Nesting", "Validation & Export", "Reference & Support"];

export default function Help() {
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState("quick-start");
  const [focusedIdx, setFocusedIdx] = useState(-1);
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

  // Active topic scroll-spy
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0.05 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const scored = [];
    for (const sec of SECTIONS) {
      const titleLow = sec.title.toLowerCase();
      const aliasLow = sec.aliases.toLowerCase();
      const bodyParts = [
        sec.content,
        ...(sec.steps || []),
        ...(sec.bullets || []),
        ...(sec.trouble ? sec.trouble.map(([t, d]) => `${t}: ${d}`) : []),
        ...(sec.shortcuts ? sec.shortcuts.map(([a, k]) => `${a} (${k})`) : []),
      ];
      const bodyLow = bodyParts.join(" ").toLowerCase();

      let score = 0;
      if (titleLow.includes(q)) score += 100;
      if (aliasLow.includes(q)) score += 60;
      if (bodyLow.includes(q)) score += 20;

      // Also support multi-word partial match
      const words = q.split(/\s+/).filter(Boolean);
      if (score === 0 && words.length > 1 && words.every((w) => `${titleLow} ${aliasLow} ${bodyLow}`.includes(w))) {
        score = 10;
      }
      if (score === 0) continue;

      const matchLine = bodyParts.find((line) => line.toLowerCase().includes(q)) || sec.content;
      const excerpt = matchLine.length > 140 ? `${matchLine.slice(0, 137)}…` : matchLine;
      scored.push({
        id: sec.id,
        title: sec.title,
        group: sec.group,
        excerpt,
        score,
      });
    }
    return scored.sort((a, b) => b.score - a.score);
  }, [query]);

  const jumpTo = (id) => {
    setQuery("");
    setFocusedIdx(-1);
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  const onSearchKeyDown = (e) => {
    if (e.key === "Escape") {
      setQuery("");
      setFocusedIdx(-1);
      return;
    }
    if (!searchResults.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIdx((i) => Math.min(searchResults.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && focusedIdx >= 0 && searchResults[focusedIdx]) {
      e.preventDefault();
      jumpTo(searchResults[focusedIdx].id);
    }
  };

  const copyAnchor = (id) => {
    const url = `${window.location.origin}/help#${id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(""), 1600);
  };

  return (
    <main className="dn-page bg-[#FAFAF8] text-[#101217]">
      <PublicHeader activeRoute="/help" />

      {/* 1. Opening & Search */}
      <section className="dn-hc-hero relative overflow-hidden border-b border-[#E5E7EB] bg-[#FAFAF8]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#D1D5DB_1px,transparent_1px)] [background-size:24px_24px] opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#5271FF]/12 blur-3xl"
        />
        <div className="dn-wrap relative z-10">
          <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#5271FF] shadow-xs">
            Documentation · DottNest
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-5xl">
            DottNest Help Center
          </h1>
          <p className="dn-hc-lead mt-3 text-[#20242C]/80">
            Find answers about importing, nesting and exporting your cutting layouts
          </p>

          <div className="dn-hc-search-wrap">
            <label className="dn-hc-search-box">
              <Search size={18} />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setFocusedIdx(-1);
                }}
                onKeyDown={onSearchKeyDown}
                placeholder="Search symptoms or topics (e.g. SVG wrong size, export blocked)…"
                aria-label="Search help topics"
              />
              {query ? (
                <button
                  type="button"
                  className="dn-hc-clear-btn"
                  onClick={() => {
                    setQuery("");
                    setFocusedIdx(-1);
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              ) : (
                <kbd className="dn-hc-kbd">Ctrl K</kbd>
              )}
            </label>

            {query.trim().length > 0 && (
              <div className="dn-hc-results" role="region" aria-label="Search results">
                {searchResults.length > 0 ? (
                  searchResults.map((res, idx) => (
                    <a
                      key={res.id}
                      href={`#${res.id}`}
                      className={`dn-hc-result-item ${focusedIdx === idx ? "is-focused" : ""}`}
                      onClick={(e) => {
                        e.preventDefault();
                        jumpTo(res.id);
                      }}
                    >
                      <div className="dn-hc-result-top">
                        <strong>{res.title}</strong>
                        <span className="dn-hc-result-badge">{res.group}</span>
                      </div>
                      <p>{res.excerpt}</p>
                    </a>
                  ))
                ) : (
                  <div className="dn-hc-no-results">
                    No topics match &ldquo;{query}&rdquo;. Try &ldquo;SVG wrong size&rdquo;, &ldquo;export blocked&rdquo;,
                    &ldquo;parts not fitting&rdquo;, or &ldquo;project disappeared&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="dn-hc-quick-links">
            <span>Common topics:</span>
            <a href="#troubleshooting">Wrong dimensions</a>
            <a href="#validation">Export blocked</a>
            <a href="#shortcuts">Keyboard shortcuts</a>
          </div>
        </div>
      </section>

      {/* 2. Compact First-Project Walkthrough */}
      <section className="dn-hc-walkthrough" aria-label="First-project walkthrough">
        <div className="dn-wrap">
          <div className="dn-hc-walk-head">
            <h2>First-project walkthrough (18-part signage example)</h2>
            <Link className="dn-inline-link" href="/workspace">
              Open workspace <ArrowRight size={14} />
            </Link>
          </div>

          <div className="dn-hc-walk-grid">
            <a href="#import" className="dn-hc-walk-card">
              <div className="dn-hc-walk-shot">
                <Image
                  src="/showcase/ui-parts.png"
                  alt="Parts sidebar showing sample-letters-ABO.svg multiplied to 6 sets"
                  width={355}
                  height={485}
                  priority
                />
              </div>
              <strong>1. Import &amp; check scale</strong>
              <span>Load SVG or ASCII DXF files, review part dimensions, and multiply sets.</span>
              <span className="dn-hc-walk-link">
                Import guide <ArrowUpRight size={13} />
              </span>
            </a>

            <a href="#sheets" className="dn-hc-walk-card">
              <div className="dn-hc-walk-shot">
                <Image
                  src="/showcase/ui-sheet-setup.png"
                  alt="600 by 400 mm sheet configured with Keep-out 1 before nesting"
                  width={1440}
                  height={900}
                  priority
                />
              </div>
              <strong>2. Set up the sheet</strong>
              <span>Choose mm/in stock size (600 × 400 mm), margins, gap, and clamp keep-out zones.</span>
              <span className="dn-hc-walk-link">
                Sheets &amp; keep-outs <ArrowUpRight size={13} />
              </span>
            </a>

            <a href="#export" className="dn-hc-walk-card">
              <div className="dn-hc-walk-shot">
                <Image
                  src="/showcase/workspace-nested.png"
                  alt="Validated 18-part layout on Sheet 01 ready for SVG or DXF export"
                  width={1440}
                  height={900}
                  priority
                />
              </div>
              <strong>3. Nest, validate &amp; export</strong>
              <span>Run true-shape NFP nesting, confirm 0 collisions, and export cut-ready files.</span>
              <span className="dn-hc-walk-link">
                Export guide <ArrowUpRight size={13} />
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* 3. Guide Layout */}
      <section className="dn-wrap dn-help-layout">
        <aside className="dn-help-toc" aria-label="Help topics">
          {GROUPS.map((grp) => (
            <div className="dn-hc-toc-group" key={grp}>
              <b>{grp}</b>
              {SECTIONS.filter((s) => s.group === grp).map((s) => (
                <a key={s.id} href={`#${s.id}`} className={activeId === s.id ? "is-active" : ""}>
                  {s.title}
                </a>
              ))}
            </div>
          ))}
        </aside>

        <div className="dn-guide-list">
          <details className="dn-hc-mobile-toc">
            <summary>On this page</summary>
            <div className="dn-hc-mobile-toc-links">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`}>
                  {s.title}
                </a>
              ))}
            </div>
          </details>

          {SECTIONS.map((s) => (
            <article className="dn-guide-card" id={s.id} key={s.id}>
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

              {s.table && (
                <div className="dn-table-wrap" style={{ marginTop: 14 }}>
                  <table className="dn-table">
                    <thead>
                      <tr>
                        <th>Format</th>
                        <th>Import</th>
                        <th>Export</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.map(([fmt, imp, exp]) => (
                        <tr key={fmt}>
                          <td>
                            <strong>{fmt}</strong>
                          </td>
                          <td>{imp}</td>
                          <td>{exp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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

              {s.trouble && (
                <div className="dn-hc-trouble-list">
                  {s.trouble.map(([sym, fix]) => (
                    <div className="dn-hc-trouble-item" key={sym}>
                      <strong>{sym}</strong>
                      <p>{fix}</p>
                    </div>
                  ))}
                </div>
              )}

              {s.warning && <div className="dn-callout dn-callout-warn">{s.warning}</div>}
            </article>
          ))}
        </div>
      </section>

      <div className="dn-wrap">
        <AdBanner
          slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HELP}
          label="Help Center"
        />
      </div>

      {/* 4. Dedicated OneDott Support Band */}
      <section className="relative overflow-hidden bg-[#FB6107] py-16 text-white sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-[0.18]"
        />
        <div className="dn-wrap relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/95 px-4 py-1.5 text-[#101217] shadow-xs">
              <Image src="/dottnest-wordmark.png" alt="DottNest" width={110} height={15} className="block h-auto w-[110px]" />
              <span className="text-xs text-[#101217]/40" aria-hidden="true">×</span>
              <Image src="/onedott-logo.png" alt="OneDott" width={70} height={19} className="block h-auto w-[70px]" />
            </div>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Need help with a layout?
            </h2>
            <p className="mt-2 text-sm text-white/90 sm:text-base">
              DottNest is a product by OneDott. Reach out directly for layout or format questions.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm font-medium text-white">
              <a
                href={`mailto:${BRAND.contactEmail}?subject=DottNest%20support`}
                className="inline-flex items-center gap-1.5 !text-white hover:underline"
              >
                <Mail size={15} /> {BRAND.contactEmail}
              </a>
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 !text-white hover:underline"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                {BRAND.instagramHandle} <ArrowUpRight size={13} />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold !text-[#101217] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FAFAF8]"
            >
              Open workspace <ArrowRight size={16} />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold !text-white transition hover:-translate-y-0.5 hover:bg-white/20"
            >
              Back to home
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
