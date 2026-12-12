import Link from "next/link";
import { BRAND, getPageMetadata } from "../../config/brand.js";
import { PublicFooter, PublicHeader } from "../PublicChrome.js";

export const metadata = getPageMetadata({
  title: "Privacy & Local Project Storage | DottNest",
  description: "Learn how DottNest handles design files, browser-local project storage, and downloadable project backups.",
  pathname: "/privacy",
  image: "/og/dottnest-brand.jpg",
  imageAlt: "DottNest by OneDott, Precision in Every Placement.",
});

export default function PrivacyPage() {
  return (
    <main className="dn-page">
      <PublicHeader activeRoute="/privacy" />
      <article className="dn-wrap dn-legal-article">
        <span className="dn-eyebrow">LEGAL &amp; DATA HANDLING · DRAFT FOR OWNER REVIEW</span>
        <h1>Privacy &amp; Local Project Storage</h1>
        <p>
          {BRAND.productName} (by {BRAND.publisherName}) is built around local, browser-side vector processing. This
          summary explains what happens to your design files and project data when you use the application.
        </p>

        <h2>1. Local file parsing &amp; nesting</h2>
        <p>
          SVG, DXF, PDF, raster, and <code>.dottnest</code> files you open in the workspace are parsed and nested
          directly inside your browser and local Web Worker. Design geometry is not uploaded to a remote nesting
          server.
        </p>

        <h2>2. Browser storage &amp; backups</h2>
        <p>
          Active projects autosave locally to your browser&apos;s IndexedDB storage so you can resume your work across
          reloads. Clearing browser site data, using private/incognito windows, or switching devices/browsers will
          remove or isolate local saves. Use <strong>Backup</strong> (<code>.dottnest</code>) to store portable copies
          on your own disk.
        </p>

        <h2>3. Standard web requests</h2>
        <p>
          Loading the {BRAND.productName} web application makes standard HTTP requests to your hosting origin for page
          markup, stylesheets, scripts, fonts, and static assets. {BRAND.productName} does not set third-party
          advertising cookies.
        </p>

        <h2>4. Deletion &amp; control</h2>
        <p>
          You can clear your active workspace with <strong>New</strong> or remove all locally stored projects by
          clearing site data for this origin in your browser settings.
        </p>

        <p style={{ marginTop: 28 }}>
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/workspace">
            Return to workspace
          </Link>
        </p>
      </article>
      <PublicFooter />
    </main>
  );
}
