import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { BRAND } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import AdBanner from "@/components/shared/AdBanner";

const SECTIONS = [
  { id: "acceptance", num: "01", title: "Acceptance & Eligibility" },
  { id: "scope", num: "02", title: "Service Scope" },
  { id: "disclaimer", num: "03", title: "CAM & Fabrication Disclaimer" },
  { id: "ownership", num: "04", title: "Ownership of Your Designs" },
  { id: "acceptable-use", num: "05", title: "Acceptable Use & Limits" },
  { id: "liability", num: "06", title: "Availability & Liability" },
  { id: "contact", num: "07", title: "Contact" },
];

export default function TermsView() {
  return (
    <main className="dn-page bg-[#FAFAF8] text-[#101217]">
      <PublicHeader activeRoute="/terms" />

      {/* Hero Band */}
      <section className="relative overflow-hidden border-b border-[#E5E7EB] bg-[#FAFAF8] py-14 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#D1D5DB_1px,transparent_1px)] [background-size:24px_24px] opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FB6107]/15 blur-3xl"
        />
        <div className="dn-wrap relative z-10 max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#101217] shadow-xs">
            <FileText size={14} className="text-[#FB6107]" />
            Terms of Use · Effective December 19, 2026
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-5xl">
            Terms of Use
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#20242C]/80 sm:text-lg">
            {BRAND.productName} is a browser-based true-shape vector nesting application developed by{" "}
            {BRAND.publisherName}. By creating an account or using {BRAND.productName}, you agree to these Terms of Use.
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
                    <span className="font-mono text-[11px] font-bold text-[#FB6107]">{s.num}</span>
                    <span className="leading-snug">{s.title}</span>
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          <div className="space-y-4">
            <article
              id="acceptance"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FB6107]">
                01
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Acceptance &amp; Account Eligibility</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                When you create a {BRAND.productName} account, you explicitly confirm acceptance of these Terms and our{" "}
                <Link href="/privacy" className="font-semibold text-[#FB6107] hover:underline">
                  Privacy Policy
                </Link>{" "}
                (recorded with an acceptance timestamp on your profile). You are responsible for providing accurate
                account details, keeping your login credentials secure, and all activity that occurs under your
                account. {BRAND.publisherName} may suspend or terminate accounts that violate these Terms or abuse the
                service.
              </p>
            </article>

            <article
              id="scope"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FB6107]">
                02
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Service Scope</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                {BRAND.productName} provides browser-side vector parsing, true-shape nesting, layout validation, and
                vector export for supported formats (SVG and ASCII DXF R2000, including multi-sheet ZIP archives), as
                well as portable <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">.dottnest</code>{" "}
                project backups and optional account-based storage for your login profile, saved workspace preferences,
                and feedback submissions. Your design geometry is never uploaded to our servers.
              </p>
            </article>

            <article
              id="disclaimer"
              className="scroll-mt-24 rounded-3xl border border-[#FB6107]/30 bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107] px-2.5 py-1 font-mono text-xs font-bold text-white">
                03
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">CAM Verification &amp; Fabrication Disclaimer</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                {BRAND.productName} generates geometric nesting layouts and export files only. It does{" "}
                <strong className="font-semibold text-[#101217]">not</strong> provide direct laser or CNC machine
                control, thermal analysis, or material-specific cutting parameters. You are solely responsible for
                verifying physical dimensions, units, kerf compensation, cut order, lead-ins, and machine safety in
                your CAM or laser control software before cutting any stock.
              </p>
            </article>

            <article
              id="ownership"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FB6107]">
                04
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Ownership of Your Designs</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                You retain full ownership and responsibility for all vector files, artwork, and exported cutting
                layouts you import into or export from {BRAND.productName}. {BRAND.publisherName} retains all rights to
                the {BRAND.productName} software, brand, and visual assets.
              </p>
            </article>

            <article
              id="acceptable-use"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FB6107]">
                05
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Acceptable Use &amp; Rate Limits</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                You agree not to bypass authentication, access controls, or rate limits (including authentication
                request limits), inject malicious scripts into SVG uploads, or attempt unauthorized access to other
                users&apos; accounts or administrative endpoints.
              </p>
            </article>

            <article
              id="liability"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FB6107]">
                06
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Availability &amp; Limitation of Liability</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                {BRAND.productName} is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis.
                Optimization budgets (Fast, Balanced, Thorough) return the best layout found within configured bounds
                and do not guarantee globally optimal packing. Local project autosaves rely on your browser&apos;s
                storage; always keep portable{" "}
                <code className="rounded bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-xs border border-[#E5E7EB]">.dottnest</code>{" "}
                backups of important jobs. To the maximum extent permitted by law, {BRAND.publisherName} is not liable
                for material waste, machine damage, or indirect damages arising from unverified cut files.
              </p>
            </article>

            <article
              id="contact"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8"
            >
              <span className="inline-flex items-center rounded-lg bg-[#FB6107]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FB6107]">
                07
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#101217]">Contact</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                Questions about these Terms can be sent to{" "}
                <a
                  href={`mailto:${BRAND.contactEmail}?subject=DottNest%20Terms`}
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
                  href="/privacy"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-5 py-2.5 text-xs font-semibold text-[#101217] transition hover:border-[#101217]/30"
                >
                  Read Privacy Policy
                </Link>
                <Link
                  href="/help"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-5 py-2.5 text-xs font-semibold text-[#101217] transition hover:border-[#101217]/30"
                >
                  Read the Help manual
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
              label="Terms of Service"
            />
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
