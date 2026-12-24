import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import AdBanner from "@/components/shared/AdBanner";

export default function UseCaseDetailView({
  accent = "#FB6107",
  highlights = [],
  specs = [],
  ctaTitle = "Ready to nest this workflow?",
  ctaDesc = "Open the DottNest workspace in your browser—no install or server upload required.",
}) {
  return (
    <div className="dn-wrap space-y-10">
      <div>
        <Link
          href="/use-cases"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#20242C]/65 transition hover:text-[#101217]"
        >
          <ArrowLeft size={14} /> All use cases
        </Link>
      </div>

      {/* Highlights Bento Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
        {highlights.map((item, idx) => {
          const isWide = idx === 0 || idx === 3;
          const isDark = idx === 1;
          return (
            <div
              key={item.title}
              className={`group flex flex-col justify-between rounded-3xl border p-6 transition duration-300 hover:-translate-y-0.5 sm:p-7 ${
                isWide ? "md:col-span-4" : "md:col-span-2"
              } ${
                isDark
                  ? "border-[#101217] bg-[#101217] text-white shadow-[0_18px_40px_-15px_rgba(16,18,23,0.3)]"
                  : "border-[#E5E7EB] bg-white text-[#101217] shadow-xs hover:border-[#101217]/25 hover:shadow-md"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold text-[#101217]"
                  style={{ backgroundColor: accent }}
                >
                  0{idx + 1}
                </span>
                {item.tag ? (
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                      isDark
                        ? "border-white/15 bg-white/10 text-white/85"
                        : "border-[#E5E7EB] bg-[#FAFAF8] text-[#20242C]/70"
                    }`}
                  >
                    {item.tag}
                  </span>
                ) : null}
              </div>
              <div className="mt-6">
                <h2 className={`text-xl font-extrabold ${isDark ? "text-white" : "text-[#101217]"}`}>
                  {item.title}
                </h2>
                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    isDark ? "text-white/80" : "text-[#20242C]/80"
                  }`}
                >
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recommended Settings Strip */}
      {specs.length > 0 ? (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-8">
          <div className="text-xs font-bold uppercase tracking-widest text-[#20242C]/55">
            Recommended Shop Settings
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] p-4"
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#20242C]/55">
                  {spec.label}
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-bold text-[#101217]">
                  <Check size={14} style={{ color: accent }} />
                  <span>{spec.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <AdBanner
        slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_USECASES}
        label="Use Case Detail"
      />

      {/* Improved Bottom CTA */}
      <div className="relative overflow-hidden rounded-3xl bg-[#FB6107] p-7 text-white shadow-[0_24px_60px_-15px_rgba(251,97,7,0.35)] sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-[0.18]"
        />
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Start Nesting Free
            </span>
            <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {ctaTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/90 sm:text-base">{ctaDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/workspace"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold !text-[#101217] shadow-md transition hover:-translate-y-0.5 hover:bg-[#FAFAF8]"
            >
              Open workspace <ArrowRight size={16} />
            </Link>
            <Link
              href="/use-cases"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/35 bg-white/10 px-5 py-3.5 text-sm font-semibold !text-white transition hover:-translate-y-0.5 hover:bg-white/20"
            >
              All use cases
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
