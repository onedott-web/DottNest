import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BRAND } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import AdBanner from "@/components/shared/AdBanner";

const SECTIONS = [
  { id: "local-geometry", num: "01", title: "Local-First Geometry Processing" },
  { id: "account-auth", num: "02", title: "Account & Authentication Data" },
  { id: "otp-email", num: "03", title: "One-Time Passwords & Email" },
  { id: "settings-storage", num: "04", title: "Workspace Settings & Storage" },
  { id: "feedback-data", num: "05", title: "Feedback Submissions" },
  { id: "security-logs", num: "06", title: "Security & Usage Logs" },
  { id: "retention-control", num: "07", title: "Data Retention & Control" },
];

export default function PrivacyView() {
  return (
    <main className="dn-page bg-[#FAFAF8] text-[#101217]">
      <PublicHeader activeRoute="/privacy" />

      {/* Hero Band */}
      <section className="relative overflow-hidden border-b border-[#E5E7EB] bg-[#FAFAF8] py-14 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#D1D5DB_1px,transparent_1px)] [background-size:24px_24px] opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C5B8F5]/35 blur-3xl"
        />
        <div className="dn-wrap relative z-10 max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#101217] shadow-xs">
            <ShieldCheck size={14} className="text-[#5271FF]" />
            Privacy Policy · Effective December 19, 2026
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-5xl">
            Privacy &amp; Data Handling
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#20242C]/80 sm:text-lg">
            {BRAND.productName} (by {BRAND.publisherName}) is designed around local-first browser vector processing.
            This policy explains what data stays on your device and what account data is stored when you sign in.
          </p>
        </div>
      </section>

      {/* Content + Sticky TOC */}
      <section className="py-12 sm:py-16">
        <div className="dn-wrap grid items-start gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
              <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#20242C]/45">
                On this page
              </div>
              <nav className="flex flex-col gap-1">
                {SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#20242C]/75 transition hover:bg-[#FAFAF8] hover:text-[#101217]"
                  >
                    <span className="font-mono text-[11px] font-bold text-[#5271FF]">{s.num}</span>
                    <span className="leading-snug">{s.title}</span>
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          <div className="space-y-4">
            <article
              id="local-geometry"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                01
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Local-First Geometry Processing</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                SVG, DXF, and <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">.dottnest</code>{" "}
                files you open in the workspace are parsed and nested directly inside your browser and local Web Worker.
                Your design geometry, imported parts, placements, and keep-out zones are{" "}
                <strong className="font-semibold text-[#101217]">not</strong> uploaded to {BRAND.productName}&apos;s
                database.
              </p>
            </article>

            <article
              id="account-auth"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                02
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Account &amp; Authentication Data</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                When you register or sign in (via email/password or Google OAuth), we store your profile metadata in our
                database: user ID, email address, full name, avatar URL (if provided by Google), authentication
                provider, email verification status, and the timestamp when you accepted our{" "}
                <Link href="/terms" className="font-semibold text-[#FB6107] hover:underline">
                  Terms of Use
                </Link>
                . Passwords are hashed and managed exclusively by Supabase Auth and are never stored in plaintext or
                application logs.
              </p>
            </article>

            <article
              id="otp-email"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                03
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">One-Time Passwords (OTP) &amp; Transactional Email</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                For email verification and password resets, we generate a 6-digit code, store only its cryptographic
                hash temporarily (10-minute expiry), and deliver it via SMTP. We do not use your email address for
                third-party marketing.
              </p>
            </article>

            <article
              id="settings-storage"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                04
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Workspace Settings Sync &amp; Browser Storage</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                If you explicitly click <strong className="font-semibold text-[#101217]">Save settings</strong> in the
                workspace, your reusable sheet, solver, and export preferences are saved to your account so you can use
                them across devices. Active projects autosave locally to your browser&apos;s IndexedDB (
                <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">dottnest-db</code>
                ) and a browser-local{" "}
                <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">localStorage</code>{" "}
                fallback key (
                <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">dottnest.project.v1</code>
                ). Clearing site data or using private windows removes local saves; use{" "}
                <strong className="font-semibold text-[#101217]">Backup</strong> (
                <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">.dottnest</code>
                ) for portable copies.
              </p>
            </article>

            <article
              id="feedback-data"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                05
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Feedback Submissions</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                When you submit the feedback form, we store your selected category, message, the page path where you
                submitted it, your optional email address, and your account ID (if signed in) in our database so we can
                review and follow up on bug reports and feature ideas. Please do not include confidential design files
                in feedback messages.
              </p>
            </article>

            <article
              id="security-logs"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                06
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Security, Usage Logs &amp; Advertising</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                To protect accounts, enforce rate limits, and monitor service reliability, we record sign-up, login, and
                logout timestamps, browser user-agent strings, and daily aggregate workspace activity counts (active
                time, nesting runs, and exports). On public pages, {BRAND.productName} uses Google AdSense, which may
                use cookies or device identifiers to serve and measure ads. You can manage personalized ad preferences
                at{" "}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#FB6107] hover:underline"
                >
                  Google Ad Settings
                </a>
                .
              </p>
            </article>

            <article
              id="retention-control"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#C5B8F5]/40 px-2.5 py-1 font-mono text-xs font-bold text-[#101217]">
                07
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Data Retention, Deletion &amp; Control</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                You can clear your active workspace with <strong className="font-semibold text-[#101217]">New</strong>{" "}
                or remove local saves via your browser&apos;s site-data settings. Deleting your account removes your
                profile, saved workspace settings, and associated activity records. To request account deletion or ask
                privacy questions, email{" "}
                <a
                  href={`mailto:${BRAND.contactEmail}?subject=DottNest%20Privacy`}
                  className="font-semibold text-[#FB6107] hover:underline"
                >
                  {BRAND.contactEmail}
                </a>
                .
              </p>
            </article>

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-5 py-2.5 text-xs font-semibold text-[#101217] transition hover:border-[#101217]/30"
                >
                  Read Terms of Use
                </Link>
                <Link
                  href="/help"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-5 py-2.5 text-xs font-semibold text-[#101217] transition hover:border-[#101217]/30"
                >
                  Help Center
                </Link>
              </div>
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 rounded-full bg-[#FB6107] px-5 py-2.5 text-xs font-bold !text-white transition hover:bg-[#e55604]"
              >
                Open workspace <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          <div className="mt-8">
            <AdBanner
              slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_LEGAL}
              label="Privacy Policy"
            />
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
