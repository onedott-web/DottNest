"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Mail, Menu, X } from "lucide-react";
import { BRAND } from "../config/brand.js";

function InstagramIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function PublicHeader({ activeRoute = "/" }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="dn-header">
      <div className="dn-wrap dn-header-inner">
        <div className="dn-brand-group">
          <Link href="/" className="dn-brand" aria-label="DottNest Home">
            <Image
              src="/dottnest-wordmark.png"
              alt="DottNest"
              width={180}
              height={25}
              className="dn-wordmark"
              priority
            />
          </Link>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dn-by-onedott"
            aria-label="by OneDott on Instagram"
          >
            <span>by</span>
            <Image src="/onedott-logo.png" alt="OneDott" width={84} height={22} priority />
          </a>
        </div>

        <nav className="dn-nav" aria-label="Main navigation">
          <Link className="dn-nav-link" href="/#features">
            Features
          </Link>
          <Link className="dn-nav-link" href="/#workflow">
            How it works
          </Link>
          <Link className={`dn-nav-link ${activeRoute === "/help" ? "is-active" : ""}`} href="/help">
            Help
          </Link>
          <Link className="dn-btn dn-btn-primary dn-btn-sm" href="/workspace">
            Open workspace <ArrowUpRight size={15} />
          </Link>
        </nav>

        <button
          type="button"
          className="dn-mobile-toggle"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="dn-mobile-menu">
          <div className="dn-wrap dn-mobile-menu-inner">
            <Link href="/#features" onClick={() => setMobileOpen(false)}>
              Features
            </Link>
            <Link href="/#workflow" onClick={() => setMobileOpen(false)}>
              How it works
            </Link>
            <Link href="/help" onClick={() => setMobileOpen(false)}>
              Help
            </Link>
            <Link className="dn-btn dn-btn-primary" href="/workspace" onClick={() => setMobileOpen(false)}>
              Open workspace <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="dn-footer">
      <div className="dn-wrap dn-footer-grid">
        <div className="dn-footer-brand">
          <Link href="/" className="dn-footer-logo-pill" aria-label="DottNest Home">
            <Image
              src="/dottnest-wordmark-on-orange.png"
              alt="DottNest"
              width={178}
              height={24}
              className="dn-wordmark"
            />
          </Link>
          <p>True-shape browser vector nesting for laser cutting and CNC sheets.</p>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dn-footer-attrib"
            aria-label="A product by OneDott on Instagram"
          >
            <span>A product by</span>
            <Image src="/onedott-logo-dark.png" alt="OneDott" width={92} height={28} />
          </a>
        </div>

        <div className="dn-footer-col">
          <b>Product</b>
          <Link href="/#features">Features</Link>
          <Link href="/#workflow">Workflow</Link>
          <Link href="/workspace">Workspace</Link>
        </div>

        <div className="dn-footer-col">
          <b>Resources</b>
          <Link href="/help">Help Center</Link>
          <Link href="/help#shortcuts">Shortcuts</Link>
          <Link href="/#formats">Formats</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>

        <div className="dn-footer-col">
          <b>{BRAND.publisherName}</b>
          {BRAND.instagramUrl && BRAND.instagramHandle && (
            <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">
              <InstagramIcon size={13} /> {BRAND.instagramHandle} <ArrowUpRight size={12} />
            </a>
          )}
          {BRAND.contactEmail && (
            <a href={`mailto:${BRAND.contactEmail}`}>
              <Mail size={13} /> {BRAND.contactEmail}
            </a>
          )}
        </div>
      </div>

      <div className="dn-wrap dn-footer-bottom">
        <span>
          © {year} {BRAND.publisherName}. {BRAND.productName} v{BRAND.version}
        </span>
        <span>Local-first browser geometry · Always verify cut paths in CAM</span>
      </div>
    </footer>
  );
}
