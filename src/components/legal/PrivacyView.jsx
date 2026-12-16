import Link from "next/link";
import { BRAND } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";

export default function PrivacyPage() {
  return (
    <main className="dn-page">
      <PublicHeader activeRoute="/privacy" />
      <article className="dn-wrap dn-legal-article">
        <span className="dn-eyebrow">PRIVACY POLICY · EFFECTIVE DECEMBER 16, 2026</span>
        <h1>Privacy &amp; Data Handling</h1>
        <p className="dn-legal-lead">
          {BRAND.productName} (by {BRAND.publisherName}) is designed around local-first browser vector processing. This
          policy explains what data stays on your device and what account data is stored when you sign in.
        </p>

        <h2>1. Local-First Geometry Processing</h2>
        <p>
          SVG, DXF, and <code>.dottnest</code> files you open in the workspace are parsed and nested directly inside
          your browser and local Web Worker. Your design geometry, imported parts, placements, and keep-out zones are{" "}
          <strong>not</strong> uploaded to {BRAND.productName}&apos;s database.
        </p>

        <h2>2. Account &amp; Authentication Data</h2>
        <p>
          When you register or sign in (via email/password or Google OAuth), we store your profile metadata in our
          database: user ID, email address, full name, avatar URL (if provided by Google), authentication provider,
          email verification status, and the timestamp when you accepted our{" "}
          <Link href="/terms">Terms of Use</Link>. Passwords are hashed and managed exclusively by Supabase Auth and are
          never stored in plaintext or application logs.
        </p>

        <h2>3. One-Time Passwords (OTP) &amp; Transactional Email</h2>
        <p>
          For email verification and password resets, we generate a 6-digit code, store only its cryptographic hash
          temporarily (10-minute expiry), and deliver it via SMTP. We do not use your email address for third-party
          marketing.
        </p>

        <h2>4. Workspace Settings Sync &amp; Browser Storage</h2>
        <p>
          If you explicitly click <strong>Save settings</strong> in the workspace, your reusable sheet, solver, and
          export preferences are saved to your account so you can use them across devices. Active projects autosave
          locally to your browser&apos;s IndexedDB and account-scoped <code>localStorage</code>. Clearing site data or
          using private windows removes local saves; use <strong>Backup</strong> (<code>.dottnest</code>) for portable
          copies.
        </p>

        <h2>5. Security &amp; Usage Logs</h2>
        <p>
          To protect accounts, enforce rate limits, and monitor service reliability, we record sign-up, login, and
          logout timestamps, browser user-agent strings, and daily aggregate workspace activity counts (active time,
          nesting runs, and exports). {BRAND.productName} does not set third-party advertising cookies.
        </p>

        <h2>6. Data Retention, Deletion &amp; Control</h2>
        <p>
          You can clear your active workspace with <strong>New</strong> or remove local saves via your browser&apos;s
          site-data settings. Deleting your account removes your profile, saved workspace settings, and associated
          activity records. To request account deletion or ask privacy questions, email{" "}
          <a href={`mailto:${BRAND.contactEmail}?subject=DottNest%20Privacy`}>{BRAND.contactEmail}</a>.
        </p>

        <div className="dn-legal-actions">
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/terms">
            Read Terms of Use
          </Link>
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/workspace">
            Open workspace
          </Link>
        </div>
      </article>
      <PublicFooter />
    </main>
  );
}
