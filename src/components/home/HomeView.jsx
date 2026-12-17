import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { BRAND, getCanonicalUrl, getPageMetadata } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import RecentProjectCard from "./RecentProjectCard";
import HeroWorkspaceViewer from "./HeroWorkspaceViewer";
import WorkshopViewer from "./WorkshopViewer";
import CapabilitiesShowcase from "./CapabilitiesShowcase";
import HomeFeedbackSection from "./HomeFeedbackSection";

const formatRows = [
  ["SVG", "Vector curves, transforms & physical scale", "Cut / engrave contours (mm)"],
  ["DXF", "ASCII 2D polylines, bulges, splines, lines & arcs", "ASCII R2000 (mm, y-up)"],
];

export default function Home() {
  const siteUrl = getCanonicalUrl("/");
  const organization = {
    "@type": "Organization",
    "@id": `${BRAND.publisherWebsite}#organization`,
    name: BRAND.publisherName,
    url: BRAND.publisherWebsite,
    sameAs: [BRAND.instagramUrl],
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        ...(siteUrl ? { "@id": `${siteUrl}/#website`, url: siteUrl } : {}),
        name: BRAND.productName,
        publisher: { "@id": `${BRAND.publisherWebsite}#organization` },
      },
      {
        "@type": "SoftwareApplication",
        ...(siteUrl ? { "@id": `${siteUrl}/#software`, url: siteUrl } : {}),
        name: BRAND.productName,
        description:
          "Free browser-based nesting software for laser cutting letters and irregular parts, with material optimization and validated layout exports.",
        applicationCategory: "DesignApplication",
        operatingSystem: "Web browser",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        publisher: { "@id": `${BRAND.publisherWebsite}#organization` },
      },
      organization,
    ],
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
              DottNest is a free browser-based tool for nesting letters, logos, and irregular parts. Set your sheet size
              and spacing, arrange your parts, and export validated SVG, DXF, or vector PDF layouts.
            </p>
            <div className="dn-hero-actions">
              <Link className="dn-btn dn-btn-primary" href="/workspace">
                Open workspace <ArrowRight size={16} />
              </Link>
              <a className="dn-btn dn-btn-secondary" href="#real-project">
                See a real layout
              </a>
            </div>
            <p className="dn-hero-quiet">Free to use · Runs in your browser</p>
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
                validated true-shape placement. This 18-part example starts from three source letters and uses a
                600 × 400 mm sheet.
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
              DottNest supports SVG and ASCII DXF vector workflows (including DXF SPLINE curves). Using CorelDRAW or
              Illustrator? Export as SVG or ASCII DXF for exact 1:1 curves.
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
              <Link href="/help#import">SVG &amp; DXF import</Link>
              <Link href="/help#sets">Bulk Sets &amp; kit multiplier</Link>
              <Link href="/help#sheets">Sheets, units &amp; keep-outs</Link>
              <Link href="/help#validation">Validation &amp; collision alerts</Link>
              <Link href="/help#export">Production exports &amp; CAM notes</Link>
              <Link href="/help#shortcuts">Keyboard shortcuts</Link>
            </div>
          </aside>
        </div>
      </section>

      <section id="faq" className="dn-section dn-section-porcelain">
        <div className="dn-wrap dn-faq-wrap">
          <div className="dn-section-head">
            <div>
              <span className="dn-eyebrow">FAQ</span>
              <h2>Frequently asked questions</h2>
            </div>
          </div>
          <div className="dn-faq-list">
            <details className="dn-faq-item">
              <summary>Is DottNest free to use?</summary>
              <p>Yes. DottNest is free to use for importing designs, nesting parts, and exporting validated layouts.</p>
            </details>
          </div>
        </div>
      </section>

      <HomeFeedbackSection />

      {/* 6. OneDott full-width closing section */}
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
            <p>Precision in Every Placement.</p>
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
