import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, FolderOpen, Layers, Mail, Ruler, ShieldCheck } from "lucide-react";
import { BRAND, getCanonicalUrl } from "../config/brand.js";
import { PublicFooter, PublicHeader } from "./PublicChrome.js";
import HeroDemo from "./HeroDemo.js";
import RecentProjectCard from "./RecentProjectCard.js";
import ComparisonSlider from "./ComparisonSlider.js";

export const metadata = {
  title: "DottNest — Free Laser Cutting Nesting Tool",
  description:
    "Arrange letters and irregular shapes with DottNest. Optimize material sheets, control spacing and export validated SVG, DXF and vector PDF layouts.",
  alternates: {
    canonical: getCanonicalUrl("/"),
  },
};

const workflowSteps = [
  {
    num: "01",
    title: "Import designs",
    desc: "Bring in SVG, DXF, vector PDF, or trace PNG/JPG artwork while reviewing physical scale.",
    href: "/help#import",
  },
  {
    num: "02",
    title: "Choose parts",
    desc: "Include or exclude shapes, set per-part quantities (1–500), or multiply entire kits with Sets.",
    href: "/help#sets",
  },
  {
    num: "03",
    title: "Set up your sheet",
    desc: "Configure sheet size (up to 4 × 8 ft), mm/in units, margins, clearance, keep-outs, and sheet mode.",
    href: "/help#sheets",
  },
  {
    num: "04",
    title: "Start nesting",
    desc: "Run true-shape NFP + Genetic Algorithm search in a Web Worker, inspect, or cancel/restore.",
    href: "/help#nesting",
  },
  {
    num: "05",
    title: "Validate and export",
    desc: "Check collision alerts, margins, and keep-outs, then export SVG, DXF, vector PDF, or ZIP.",
    href: "/help#export",
  },
];

const formatRows = [
  ["SVG", "Supported vector shapes and physical scale", "Vector cut / engrave (mm)"],
  ["DXF", "Supported ASCII 2D entities (bulges, lines, arcs)", "ASCII R2000 (mm, y-up)"],
  ["Vector PDF", "Supported vector paths (72 pt/in)", "Vector PDF (72 pt/in)"],
  ["PNG / JPG", "Contour tracing with physical width review", "Watermarked preview only"],
  [".dottnest", "Restore project (schema v2)", "Portable project backup"],
  ["ZIP", "—", "Multi-sheet cut files + reports"],
  ["JSON / CSV", "—", "Layout utilization & coordinate reports"],
];

const faqs = [
  [
    "What is true-shape nesting?",
    "True-shape nesting uses the actual outer and inner contours of each part rather than rectangular bounding boxes, allowing irregular shapes and concave pockets to interlock closely. DottNest reports the best layout found within your chosen search budget rather than claiming a guaranteed global optimum.",
  ],
  [
    "Can I use CorelDRAW or Illustrator files?",
    "Native CDR, AI, and EPS files are not advertised as supported. Export your artwork from CorelDRAW or Adobe Illustrator as SVG, ASCII DXF, or vector PDF and import that file into DottNest.",
  ],
  [
    "How large can my sheet be?",
    "The current maximum supported sheet dimension is 4 × 8 ft (48 × 96 in / 1219.2 × 2438.4 mm). Multi-sheet overflow can automatically span up to 20 sheets.",
  ],
  [
    "Can I nest multiple copies of a design?",
    "Yes. Each part supports quantities from 1 to 500, and the Sets bar lets you apply 'Set all' or '×N' across all selected/included parts (or all parts when none are included) in one undoable step.",
  ],
  [
    "Will it change my design size?",
    "DottNest stores geometry internally in millimetres and converts display units between mm and inches without scaling your parts. Always confirm imported physical scale and verify exported dimensions in your CAM software.",
  ],
  [
    "Can I export files for laser cutting?",
    "Yes. Once layout validation passes, you can export SVG (mm), ASCII R2000 DXF (mm, y-up), Vector PDF (72 pt/in), or a multi-sheet ZIP bundle. Always verify cut order, kerf, and machine parameters in your laser or CNC control software.",
  ],
  [
    "Where are projects saved?",
    "Your active workspace autosaves locally in your browser via IndexedDB, and you can download a portable .dottnest backup at any time. Clearing browser site data can remove local IndexedDB saves.",
  ],
  [
    "Is DottNest free?",
    "DottNest is currently freely accessible directly in your browser with no account or login required.",
  ],
];

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: BRAND.productName,
    description:
      "Browser-based true-shape vector nesting tool for SVG, DXF, and vector PDF laser cutting and CNC layouts.",
    url: getCanonicalUrl("/"),
    applicationCategory: "DesignApplication",
    operatingSystem: "Any (Web Browser)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: {
      "@type": "Organization",
      name: BRAND.publisherName,
      url: BRAND.instagramUrl || BRAND.publisherWebsite,
      sameAs: BRAND.instagramUrl ? [BRAND.instagramUrl] : undefined,
    },
  };

  return (
    <main className="dn-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PublicHeader activeRoute="/" />

      {/* 4.2 Hero */}
      <div className="dn-hero-band">
        <section className="dn-wrap dn-hero">
          <div>
            <span className="dn-eyebrow">Free browser-based nesting tool</span>
            <h1>Precision in every placement.</h1>
            <p className="dn-hero-sub">True-shape nesting for laser cutting.</p>
            <p className="dn-hero-desc">
              Arrange letters, logos and irregular vector shapes on your material sheets. Optimize layouts, control
              spacing and export validated cutting files — directly in your browser.
            </p>
            <div className="dn-hero-actions">
              <Link className="dn-btn dn-btn-primary" href="/workspace">
                Start nesting <ArrowRight size={16} />
              </Link>
              <a className="dn-btn dn-btn-secondary" href="#workflow">
                How it works
              </a>
            </div>
            <p className="dn-hero-quiet">Local file processing · SVG, DXF &amp; PDF · No account required</p>
          </div>
          <HeroDemo />
        </section>

        {/* 4.3 Quick launch / Resume */}
        <section className="dn-wrap dn-quick-band" aria-label="Quick launch and local resume">
          <RecentProjectCard />
        </section>
      </div>

      {/* 4.4 Benefit strip */}
      <section className="dn-benefits" aria-label="Core benefits">
        <div className="dn-wrap dn-benefits-grid">
          <div className="dn-benefit-item">
            <Layers size={20} />
            <div>
              <strong>Make better use of material</strong>
              <span>Pack irregular contours into concave pockets and multi-sheet runs.</span>
            </div>
          </div>
          <div className="dn-benefit-item">
            <Ruler size={20} />
            <div>
              <strong>Keep control of dimensions</strong>
              <span>Geometry stays in millimetres with mm/in conversion and explicit scale prompts.</span>
            </div>
          </div>
          <div className="dn-benefit-item">
            <ShieldCheck size={20} />
            <div>
              <strong>Work on your own device</strong>
              <span>Local browser parsing, Web Worker optimization, and IndexedDB autosave.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4.5 Signature interactive comparison */}
      <section id="features" className="dn-section dn-section-porcelain">
        <div className="dn-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">TRUE-SHAPE COMPARISON</span>
              <h2>More shapes. Less wasted space.</h2>
              <p>
                DottNest uses the actual shape of each part, not just its bounding box, to search for compact
                arrangements.
              </p>
            </div>
            <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/help#nesting">
              How the solver works <ArrowUpRight size={15} />
            </Link>
          </div>
          <ComparisonSlider />
        </div>
      </section>

      {/* 4.6 Feature editorial grid */}
      <section className="dn-section">
        <div className="dn-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">CAPABILITIES</span>
              <h2>Built for real fabrication constraints.</h2>
            </div>
          </div>

          <div className="dn-editorial-grid">
            <article className="dn-ed-card dn-ed-wide">
              <div>
                <h3>True-shape nesting</h3>
                <p>
                  Search placement candidates around irregular outlines, concave pockets, and optional internal holes.
                  Supports rotation presets (none, orthogonal, 45°, 15°), optional mirroring, grain direction lock, and
                  Fast / Balanced / Thorough search budgets.
                </p>
              </div>
              <div className="dn-ed-visual dn-mono">
                NFP/IFP candidates · Two-order compaction (X→Y / Y→X) · Hole-in-part packing · Compact &amp; strip
                objectives
              </div>
            </article>

            <article className="dn-ed-card dn-ed-narrow">
              <div>
                <h3>Every part, under control</h3>
                <p>
                  Unclipped vector thumbnails, per-part quantities (1–500), include/exclude toggles, cut/engrave tags,
                  and per-part rotation or mirror overrides.
                </p>
              </div>
              <div className="dn-ed-visual dn-mono">Part 01 · 53.6 × 184.6 mm · Qty 1–500 · Cut / Engrave</div>
            </article>

            <article className="dn-ed-card dn-ed-half">
              <div>
                <h3>Build complete sets</h3>
                <p>
                  Multiply entire assemblies at once with <strong>Set all</strong> or <strong>×N</strong> on selected
                  parts (or all parts when none are selected) in a single undoable step.
                </p>
              </div>
              <div className="dn-ed-visual dn-mono">
                Example: 4 sides + 2 lids × 10 kits = 40 sides + 20 lids
              </div>
            </article>

            <article className="dn-ed-card dn-ed-half">
              <div>
                <h3>Material constraints</h3>
                <p>
                  Sheet sizes up to 4 × 8 ft (1219.2 × 2438.4 mm), mm/in toggle, margins, part gap, gap/conservative
                  kerf modes, and rectangular keep-out zones with live edge distances.
                </p>
              </div>
              <div className="dn-ed-visual dn-mono">
                Max 48 × 96 in · Margin + Gap + Conservative Kerf · Keep-out edge callouts
              </div>
            </article>

            <article className="dn-ed-card dn-ed-narrow">
              <div>
                <h3>Multiple sheets</h3>
                <p>
                  Choose Auto sheet overflow or an explicit sheet limit (up to 20 sheets). Parts that cannot fit are
                  explicitly listed as unplaced.
                </p>
              </div>
              <div className="dn-ed-visual dn-mono">Sheet 01 · Sheet 02 · Auto / Manual (max 20)</div>
            </article>

            <article className="dn-ed-card dn-ed-wide">
              <div>
                <h3>Control every placement</h3>
                <p>
                  Pan and zoom (50%–1600%), drag parts directly, right-click a part for its contextual rotate/mirror/lock
                  bar, lock individual or all parts, and step cleanly with 25-state Undo/Redo.
                </p>
              </div>
              <div className="dn-ed-visual dn-mono">
                Ctrl/Cmd+Z / Y Undo &amp; Redo · R Rotate · M Mirror · L Lock · Arrow Nudge
              </div>
            </article>

            <article className="dn-ed-card dn-ed-full">
              <div>
                <h3>Validate before export</h3>
                <p>
                  An independent layout validator checks sheet bounds, margins, keep-out zones, part-to-part clearance,
                  and stale/unplaced states before unlocking production SVG, DXF, PDF, and ZIP exports.
                </p>
              </div>
              <div className="dn-ed-visual">
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ color: "#176b50", fontWeight: 700 }}>
                    <CheckCircle2 size={14} style={{ verticalAlign: "text-bottom" }} /> Validated: 0 collisions
                  </span>
                  <span style={{ color: "#b91c1c", fontWeight: 700 }}>Blocked: Keep-out / overlap</span>
                </div>
                <span className="dn-mono" style={{ color: "#59665f" }}>
                  Dismissing a collision alert clears the notice only — geometry must pass validation before export.
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 4.7 Workflow */}
      <section id="workflow" className="dn-section dn-section-porcelain">
        <div className="dn-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">WORKFLOW</span>
              <h2>From design to cutting layout.</h2>
            </div>
            <Link className="dn-btn dn-btn-primary" href="/workspace">
              Start nesting <ArrowRight size={16} />
            </Link>
          </div>

          <div className="dn-timeline">
            {workflowSteps.map((step) => (
              <Link href={step.href} className="dn-timeline-step" key={step.num}>
                <span>STEP {step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4.8 Format compatibility */}
      <section id="formats" className="dn-section">
        <div className="dn-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">FILE COMPATIBILITY</span>
              <h2>Designed for your existing files.</h2>
            </div>
            <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/help#import">
              Import &amp; export guide <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="dn-table-wrap">
            <table className="dn-table">
              <thead>
                <tr>
                  <th>Format</th>
                  <th>Import</th>
                  <th>Export</th>
                </tr>
              </thead>
              <tbody>
                {formatRows.map(([fmt, imp, exp]) => (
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
          <p className="dn-table-note">
            Native CDR, AI, and EPS files are not advertised as supported; export to SVG, ASCII DXF, or vector PDF from
            your design application. Raster previews are watermarked and not production cutting files.
          </p>
        </div>
      </section>

      {/* 4.9 Workspace Showcase (single deliberate Obsidian band) */}
      <section className="dn-obsidian-band">
        <div className="dn-wrap">
          <span className="dn-eyebrow">WORKSPACE</span>
          <h2>A workspace made for precision.</h2>
          <p>
            Focused three-zone studio with an unclipped parts list, interactive canvas with keep-out edge measurements,
            and full nesting controls.
          </p>

          <div className="dn-showcase-frame">
            <div className="dn-showcase-chrome">
              <span>DottNest Workspace — Sheet 01 (1219.2 × 2438.4 mm)</span>
              <Link href="/workspace" style={{ color: "#176b50", fontWeight: 700 }}>
                Open workspace →
              </Link>
            </div>
            <svg
              viewBox="0 0 1100 420"
              style={{ width: "100%", height: "auto", display: "block", background: "#f7f8f9" }}
              role="img"
              aria-label="Illustration of DottNest workspace layout showing parts sidebar, sheet canvas, and nesting controls"
            >
              {/* Left parts panel */}
              <rect x="0" y="0" width="240" height="420" fill="#ffffff" stroke="#e1e6e9" />
              <text x="18" y="30" fill="#17221e" fontSize="13" fontWeight="700">
                Parts (5)
              </text>
              <rect x="14" y="48" width="212" height="58" rx="8" fill="#e8f7f0" stroke="#7bdcb5" />
              <text x="26" y="72" fill="#17221e" fontSize="12" fontWeight="600">
                Part 01 · Side Panel
              </text>
              <text x="26" y="92" fill="#59665f" fontSize="11">
                180 × 90 mm · Qty 4
              </text>
              <rect x="14" y="116" width="212" height="58" rx="8" fill="#ffffff" stroke="#e1e6e9" />
              <text x="26" y="140" fill="#17221e" fontSize="12" fontWeight="600">
                Part 02 · Lid
              </text>
              <text x="26" y="160" fill="#59665f" fontSize="11">
                180 × 120 mm · Qty 2
              </text>

              {/* Center sheet */}
              <rect x="280" y="34" width="520" height="340" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
              <rect x="294" y="48" width="492" height="312" fill="none" stroke="#cbd5e1" strokeDasharray="5 5" />
              <rect x="666" y="48" width="120" height="68" fill="rgba(245, 158, 11, 0.14)" stroke="#d97706" />
              <text x="688" y="86" fill="#b45309" fontSize="11" fontWeight="700">
                KEEP-OUT
              </text>
              <g fill="#e8f7f0" stroke="#176b50" strokeWidth="1.4">
                <rect x="308" y="62" width="170" height="86" rx="4" />
                <rect x="488" y="62" width="166" height="86" rx="4" />
                <rect x="308" y="158" width="170" height="86" rx="4" />
                <rect x="488" y="158" width="166" height="86" rx="4" />
              </g>
              <rect x="308" y="254" width="170" height="92" rx="4" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.4" />
              <rect x="488" y="254" width="170" height="92" rx="4" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.4" />

              {/* Right settings */}
              <rect x="840" y="0" width="260" height="420" fill="#ffffff" stroke="#e1e6e9" />
              <text x="858" y="30" fill="#17221e" fontSize="13" fontWeight="700">
                Sheet &amp; Nesting
              </text>
              <text x="858" y="64" fill="#59665f" fontSize="12">
                Units: mm · Gap: 2 mm
              </text>
              <text x="858" y="90" fill="#59665f" fontSize="12">
                Rotations: 0° / 90° / 180° / 270°
              </text>
              <text x="858" y="116" fill="#59665f" fontSize="12">
                Budget: Fast (5s) · Auto sheets
              </text>
              <rect x="858" y="352" width="224" height="42" rx="8" fill="#176b50" />
              <text x="932" y="378" fill="#ffffff" fontSize="13" fontWeight="700">
                Start nesting
              </text>
            </svg>
          </div>

          <div className="dn-showcase-callouts">
            <div className="dn-showcase-callout">
              <strong>Parts &amp; Sets</strong>
              <span>Unclipped previews, per-part quantities, and one-click kit multipliers.</span>
            </div>
            <div className="dn-showcase-callout">
              <strong>Interactive Sheet</strong>
              <span>Drag parts, position keep-out zones with edge distances, and lock placements.</span>
            </div>
            <div className="dn-showcase-callout">
              <strong>Validated Export</strong>
              <span>Independent collision &amp; margin checks before SVG, DXF, PDF, or ZIP output.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4.10 Use cases */}
      <section className="dn-section dn-section-porcelain">
        <div className="dn-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">INTENDED WORKFLOWS</span>
              <h2>Built for everyday sheet layouts.</h2>
            </div>
          </div>
          <div className="dn-cases-grid">
            <article className="dn-case-card">
              <h3>Signage &amp; lettering</h3>
              <p>
                Nest individual cut letters, logos, and counters onto acrylic or composite sheets while preserving exact
                physical scale.
              </p>
            </article>
            <article className="dn-case-card">
              <h3>Workshop sheet cutting</h3>
              <p>
                Arrange MDF, plywood, and acrylic brackets around clamp keep-out zones and export clean vectors for your
                CAM workflow.
              </p>
            </article>
            <article className="dn-case-card">
              <h3>Repeated kits &amp; panels</h3>
              <p>
                Combine mixed panel quantities and multiply complete sets at once across automatic multi-sheet layouts.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 4.11 Local-first & trust */}
      <section className="dn-section">
        <div className="dn-wrap">
          <div className="dn-section-head" style={{ marginBottom: 20 }}>
            <div>
              <span className="dn-eyebrow">LOCAL-FIRST ARCHITECTURE</span>
              <h2>Your designs stay on your device.</h2>
              <p>
                File parsing, true-shape NFP optimization, and exports run locally in your browser and Web Worker.
                Projects autosave to IndexedDB with downloadable .dottnest backups and no account required. Note that
                clearing browser site data can remove local IndexedDB saves.
              </p>
            </div>
            <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/privacy">
              Read privacy policy <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 4.12 FAQ */}
      <section id="faq" className="dn-section dn-section-porcelain">
        <div className="dn-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">FAQ</span>
              <h2>Common questions.</h2>
            </div>
          </div>
          <div className="dn-faq-list">
            {faqs.map(([q, a]) => (
              <details className="dn-faq-item" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 4.13 OneDott attribution & Final CTA */}
      <section className="dn-section">
        <div className="dn-wrap">
          <div className="dn-onedott-block">
            <div>
              <div className="dn-onedott-lockup">
                <Image src="/dottnest-logo.png" alt="DottNest" width={38} height={38} />
                <span className="dn-lockup-sep" aria-hidden="true">×</span>
                <Image src="/onedott-logo.png" alt="OneDott" width={150} height={40} className="dn-onedott-feature-logo" />
              </div>
              <h2>Designed and developed by {BRAND.publisherName}.</h2>
              <p>
                DottNest is a {BRAND.publisherName} product, created to simplify precision design and material
                optimization with thoughtful digital tools.
              </p>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 14, fontSize: 13.5, fontWeight: 600 }}>
                {BRAND.contactEmail && (
                  <a
                    href={`mailto:${BRAND.contactEmail}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#176b50" }}
                  >
                    <Mail size={14} /> {BRAND.contactEmail}
                  </a>
                )}
                {BRAND.instagramUrl && BRAND.instagramHandle && (
                  <a
                    href={BRAND.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#176b50" }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    {BRAND.instagramHandle} <ArrowUpRight size={13} />
                  </a>
                )}
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link className="dn-btn dn-btn-primary" href="/workspace">
                Open workspace <ArrowRight size={16} />
              </Link>
              <a
                className="dn-btn dn-btn-secondary"
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                {BRAND.instagramHandle} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
