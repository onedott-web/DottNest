import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";

export default function MarketingPageShell({
  activeRoute,
  eyebrow,
  title,
  description,
  accent = "#FB6107",
  hideCta = false,
  children,
}) {
  return (
    <main className="dn-page bg-[#FAFAF8] text-[#101217]">
      <PublicHeader activeRoute={activeRoute} />

      <section className="border-b border-[#E5E7EB] bg-white py-16 sm:py-20">
        <div className="dn-wrap max-w-4xl">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#101217]"
            style={{ backgroundColor: accent }}
          >
            {eyebrow}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#101217] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#20242C]/80 sm:text-lg">
            {description}
          </p>
        </div>
      </section>

      <div className="bg-[#FAFAF8] py-16 text-[#101217]">{children}</div>

      {!hideCta ? (
        <section className="relative overflow-hidden bg-[#FB6107] py-16 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-[0.18]"
          />
          <div className="dn-wrap relative z-10 flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">Ready to test your own parts?</h2>
              <p className="mt-2 text-sm text-white/90">
                Open the free browser-based workspace and export cut-ready layouts.
              </p>
            </div>
            <Link
              href="/workspace"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold !text-[#101217] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FAFAF8]"
            >
              Open workspace <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      ) : null}

      <PublicFooter />
    </main>
  );
}
