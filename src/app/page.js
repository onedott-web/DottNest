import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { BRAND, getCanonicalUrl } from "../config/brand.js";
import { PublicFooter, PublicHeader } from "./PublicChrome.js";
import RecentProjectCard from "./RecentProjectCard.js";
import HeroWorkspaceViewer from "./HeroWorkspaceViewer.js";
import WorkshopViewer from "./WorkshopViewer.js";
import CapabilitiesShowcase from "./CapabilitiesShowcase.js";

export const metadata = {
  title: "DottNest — Free Laser Cutting Nesting Tool",
  description:
    "Arrange letters and irregular shapes with DottNest. Optimize material sheets, control spacing and export validated SVG, DXF and vector PDF layouts.",
  alternates: {
    canonical: getCanonicalUrl("/"),
  },
};

const formatRows = [
  ["SVG", "Vector curves, transforms & physical scale", "Cut / engrave contours (mm)"],
  ["DXF", "ASCII 2D polylines, bulges, lines & arcs", "ASCII R2000 (mm, y-up)"],
  ["Vector PDF", "Vector paths (72 pt/in)", "Vector PDF (72 pt/in)"],
  ["PNG / JPG", "Binary contour trace with width review", "Watermarked preview only"],
  [".dottnest", "Restore project (schema v2)", "Portable project backup"],
  ["ZIP", "—", "Multi-sheet cut files + reports"],
  ["JSON / CSV", "—", "Utilization & placement reports"],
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

      {/* 1. Hero */}
      <section className="dn-hero-band">
        <div className="dn-wrap dn-hero-v2">
          <div className="dn-hero-copy">
            <a
              href={BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="dn-hero-attrib"
              aria-label="A product by OneDott on Instagram"
            >
              <span>A product by</span>
              <Image src="/onedott-logo.png" alt="OneDott" width={88} height={24} priority />
            </a>
            <h1>Better layouts for laser cutting.</h1>
            <p className="dn-hero-desc">
              Import SVG, DXF, or PDF artwork, pack irregular parts around keep-out zones on sheets up to 4 × 8 ft,
              and export validated cutting files directly in your browser.
            </p>
            <div className="dn-hero-actions">
              <Link className="dn-btn dn-btn-primary" href="/workspace">
                Open workspace <ArrowRight size={16} />
              </Link>
              <a className="dn-btn dn-btn-secondary" href="#real-project">
                See a real layout
              </a>
            </div>
            <RecentProjectCard />
          </div>

          <HeroWorkspaceViewer />
        </div>
      </section>

      {/* 2. Workshop Example */}
      <section id="real-project" className="dn-section dn-section-porcelain">
        <div id="workflow" className="dn-wrap">
          <div className="dn-section-head" style={{ marginBottom: 24 }}>
            <div>
              <span className="dn-eyebrow">WORKSHOP EXAMPLE · SIGNAGE FIXTURE</span>
              <h2>From source letters to a validated 18-part sheet.</h2>
              <p>
                Step through the real <code>sample-letters-ABO.svg</code> job from source artwork to sheet setup and
                validated true-shape placement.
              </p>
            </div>
          </div>

          <WorkshopViewer />
        </div>
      </section>

      {/* 3. Capabilities */}
      <section id="features" className="dn-section">
        <div className="dn-wrap">
          <div className="dn-section-head" style={{ marginBottom: 28 }}>
            <div>
              <span className="dn-eyebrow">CAPABILITIES</span>
              <h2>Controls built for real cut files.</h2>
            </div>
          </div>

          <CapabilitiesShowcase />
        </div>
      </section>

      {/* 4. Formats & Help */}
      <section id="formats" className="dn-section dn-section-porcelain">
        <div className="dn-wrap dn-formats-grid">
          <div>
            <div className="dn-section-head" style={{ marginBottom: 20 }}>
              <div>
                <span className="dn-eyebrow">FORMATS &amp; HELP</span>
                <h2>Compatible with your CAD &amp; laser workflow.</h2>
              </div>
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
              Native CDR, AI, and EPS files are not advertised as supported; export to SVG, ASCII DXF, or vector PDF
              first. Raster previews are watermarked and not cutting files.
            </p>
          </div>

          <aside className="dn-help-sidebar-box">
            <h3>Local storage &amp; documentation</h3>
            <p>
              Files parse and nest locally in your browser. Active projects autosave to IndexedDB, and you can download
              a portable <code>.dottnest</code> backup anytime.
            </p>
            <div className="dn-help-links">
              <Link href="/help#quick-start">Quick start guide</Link>
              <Link href="/help#import">SVG, DXF, PDF &amp; raster import</Link>
              <Link href="/help#sets">Bulk Sets &amp; kit multiplier</Link>
              <Link href="/help#sheets">Sheets, units &amp; keep-outs</Link>
              <Link href="/help#validation">Validation &amp; collision alerts</Link>
              <Link href="/help#export">Production exports &amp; CAM notes</Link>
              <Link href="/help#shortcuts">Keyboard shortcuts</Link>
            </div>
          </aside>
        </div>
      </section>

      {/* 5. OneDott full-width closing section */}
      <section className="dn-closing-band">
        <div className="dn-wrap dn-closing-inner">
          <div>
            <div className="dn-onedott-lockup">
              <Image src="/dottnest-wordmark.png" alt="DottNest" width={210} height={29} className="dn-wordmark-lg" />
              <span className="dn-lockup-sep" aria-hidden="true">
                ×
              </span>
              <Image src="/onedott-logo.png" alt="OneDott" width={140} height={37} className="dn-closing-onedott" />
            </div>
            <h2>A product by OneDott.</h2>
            <p>
              Built to make true-shape laser and CNC sheet layout straightforward, transparent, and local-first.
            </p>
            <div className="dn-closing-links">
              <a href={`mailto:${BRAND.contactEmail}`}>
                <Mail size={15} /> {BRAND.contactEmail}
              </a>
              <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                {BRAND.instagramHandle} <ArrowUpRight size={13} />
              </a>
            </div>
          </div>

          <div className="dn-closing-cta">
            <Link className="dn-btn dn-btn-primary" href="/workspace">
              Open workspace <ArrowRight size={16} />
            </Link>
            <Link className="dn-btn dn-btn-secondary" href="/help">
              Read the manual
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
