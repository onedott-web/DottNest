import Link from "next/link";
import { BRAND, getPageMetadata } from "../../config/brand.js";
import { PublicFooter, PublicHeader } from "../PublicChrome.js";

export const metadata = getPageMetadata({
  title: "Terms of Use | DottNest",
  description: "Read the terms for using DottNest and the limitations that apply when preparing and exporting cutting layouts.",
  pathname: "/terms",
  image: "/og/dottnest-brand.jpg",
  imageAlt: "DottNest by OneDott, Precision in Every Placement.",
});

export default function TermsPage() {
  return (
    <main className="dn-page">
      <PublicHeader activeRoute="/terms" />
      <article className="dn-wrap dn-legal-article">
        <span className="dn-eyebrow">USAGE TERMS · DRAFT FOR OWNER REVIEW</span>
        <h1>Terms of Use</h1>
        <p>
          {BRAND.productName} is a browser-based vector layout and nesting tool developed by {BRAND.publisherName}. By
          using {BRAND.productName}, you agree to review and verify all generated layouts before fabrication.
        </p>

        <h2>1. Nesting &amp; CAM verification</h2>
        <p>
          {BRAND.productName} provides geometric nesting layouts and export files (SVG, DXF, vector PDF, ZIP, and
          reports). It does <strong>not</strong> provide direct laser or CNC machine control, thermal analysis, or
          material-specific cutting parameters. Always verify physical dimensions, units, kerf compensation, cut order,
          and machine setup in your actual CAM or laser control software before cutting stock.
        </p>

        <h2>2. Ownership of your designs</h2>
        <p>
          You retain full ownership and responsibility for all vector files, raster artwork, and exported layouts you
          import into or export from {BRAND.productName}.
        </p>

        <h2>3. Acceptable use &amp; limitations</h2>
        <p>
          Do not attempt to bypass browser security boundaries or import malicious/active script payloads inside SVG
          files. Search budgets (Fast, Balanced, Thorough) return the best layout found within configured bounds and do
          not guarantee a globally optimal packing.
        </p>

        <p style={{ marginTop: 28 }}>
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/help">
            Read the Help manual
          </Link>
        </p>
      </article>
      <PublicFooter />
    </main>
  );
}
