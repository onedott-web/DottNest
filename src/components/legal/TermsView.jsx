import Link from "next/link";
import { BRAND } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";

export default function TermsPage() {
  return (
    <main className="dn-page">
      <PublicHeader activeRoute="/terms" />
      <article className="dn-wrap dn-legal-article">
        <span className="dn-eyebrow">TERMS OF USE · EFFECTIVE DECEMBER 16, 2026</span>
        <h1>Terms of Use</h1>
        <p className="dn-legal-lead">
          {BRAND.productName} is a browser-based true-shape vector nesting application developed by{" "}
          {BRAND.publisherName}. By creating an account or using {BRAND.productName}, you agree to these Terms of Use.
        </p>

        <h2>1. Acceptance &amp; Account Eligibility</h2>
        <p>
          When you create a {BRAND.productName} account, you explicitly confirm acceptance of these Terms and our{" "}
          <Link href="/privacy">Privacy Policy</Link> (recorded with an acceptance timestamp on your profile). You are
          responsible for providing accurate account details, keeping your login credentials secure, and all activity
          that occurs under your account. {BRAND.publisherName} may suspend or terminate accounts that violate these
          Terms or abuse the service.
        </p>

        <h2>2. Service Scope</h2>
        <p>
          {BRAND.productName} provides browser-side vector parsing, true-shape nesting, layout validation, and vector
          export for supported formats (SVG and ASCII DXF), as well as optional account-based persistence for your
          reusable workspace preferences.
        </p>

        <h2>3. CAM Verification &amp; Fabrication Disclaimer</h2>
        <p>
          {BRAND.productName} generates geometric nesting layouts and export files only. It does{" "}
          <strong>not</strong> provide direct laser or CNC machine control, thermal analysis, or material-specific
          cutting parameters. You are solely responsible for verifying physical dimensions, units, kerf compensation,
          cut order, lead-ins, and machine safety in your CAM or laser control software before cutting any stock.
        </p>

        <h2>4. Ownership of Your Designs</h2>
        <p>
          You retain full ownership and responsibility for all vector files, artwork, and exported cutting layouts you
          import into or export from {BRAND.productName}. {BRAND.publisherName} retains all rights to the{" "}
          {BRAND.productName} software, brand, and visual assets.
        </p>

        <h2>5. Acceptable Use &amp; Rate Limits</h2>
        <p>
          You agree not to bypass authentication, access controls, or rate limits (including authentication request
          limits), inject malicious scripts into SVG uploads, or attempt unauthorized access to other users&apos;
          accounts or administrative endpoints.
        </p>

        <h2>6. Availability &amp; Limitation of Liability</h2>
        <p>
          {BRAND.productName} is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. Optimization
          budgets (Fast, Balanced, Thorough) return the best layout found within configured bounds and do not guarantee
          globally optimal packing. Local project autosaves rely on your browser&apos;s storage; always keep portable{" "}
          <code>.dottnest</code> backups of important jobs. To the maximum extent permitted by law,{" "}
          {BRAND.publisherName} is not liable for material waste, machine damage, or indirect damages arising from
          unverified cut files.
        </p>

        <h2>7. Contact</h2>
        <p>
          Questions about these Terms can be sent to{" "}
          <a href={`mailto:${BRAND.contactEmail}?subject=DottNest%20Terms`}>{BRAND.contactEmail}</a>.
        </p>

        <div className="dn-legal-actions">
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/privacy">
            Read Privacy Policy
          </Link>
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/help">
            Read the Help manual
          </Link>
        </div>
      </article>
      <PublicFooter />
    </main>
  );
}
