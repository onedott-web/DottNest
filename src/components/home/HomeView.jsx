import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Layers,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { BRAND, getCanonicalUrl } from "@/config/brand";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import RecentProjectCard from "./RecentProjectCard";
import HeroNestingDemo from "./HeroNestingDemo";
import InteractiveWorkflow from "./InteractiveWorkflow";
import UseCasesShowcase from "./UseCasesShowcase";
import FormatExplorer from "./FormatExplorer";
import FaqAccordion from "./FaqAccordion";
import HomeFeedbackSection from "./HomeFeedbackSection";

const EDITORIAL_PILLARS = [
  {
    num: "01",
    title: "True-Shape Contours",
    desc: "Packs curved letterforms, brackets, and inner cutouts without wasting concave space.",
    accent: "#FB6107",
  },
  {
    num: "02",
    title: "Exact Kerf & Grain",
    desc: "Control millimeter part gaps, stepped rotation, and grain-locked orientation.",
    accent: "#5271FF",
  },
  {
    num: "03",
    title: "Multi-Sheet Overflow",
    desc: "Automatically distributes large runs across sheets with live utilization metrics.",
    accent: "#C6F36B",
  },
  {
    num: "04",
    title: "Zero-Collision Export",
    desc: "Validates every placement before exporting cut-ready SVG, ASCII DXF, or multi-sheet ZIP.",
    accent: "#C5B8F5",
  },
];

const AUDIENCE_CARDS = [
  {
    title: "Sign Making",
    desc: "Pack channel letters, acrylic logos, and dimensional script without wasting full sheets.",
    href: "/use-cases/sign-making",
    tag: "Letters & Logos",
    accent: "#FB6107",
  },
  {
    title: "Laser Cutting",
    desc: "Keep kerf clearance exact across plywood, acrylic, and thin sheet metal runs.",
    href: "/use-cases/laser-cutting",
    tag: "CO2 & Fiber",
    accent: "#C6F36B",
  },
  {
    title: "CNC Fabrication",
    desc: "Respect clamp keep-out zones and grain direction on 4×8 ft router tables.",
    href: "/use-cases/cnc-fabrication",
    tag: "Router & Mill",
    accent: "#5271FF",
  },
  {
    title: "Makers & Studios",
    desc: "Go from Inkscape or Illustrator straight to cut-ready layouts in your browser.",
    href: "/use-cases/makers",
    tag: "Zero Install",
    accent: "#C5B8F5",
  },
];

export default function Home() {
  const siteUrl = getCanonicalUrl("/");
  const organization = {
    "@type": "Organization",
    "@id": `${BRAND.instagramUrl}#organization`,
    name: BRAND.publisherName,
    url: BRAND.instagramUrl,
    email: BRAND.contactEmail,
    sameAs: [BRAND.instagramUrl],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: BRAND.contactEmail,
      url: BRAND.instagramUrl,
      availableLanguage: "en",
    },
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        ...(siteUrl ? { "@id": `${siteUrl}/#website`, url: siteUrl } : {}),
        name: BRAND.productName,
        publisher: { "@id": `${BRAND.instagramUrl}#organization` },
      },
      {
        "@type": "SoftwareApplication",
        ...(siteUrl ? { "@id": `${siteUrl}/#software`, url: siteUrl } : {}),
        name: BRAND.productName,
        description:
          "Free browser-based true-shape nesting software for laser cutting, sign making, and CNC fabrication. Import SVG or ASCII DXF, optimize material usage locally, and export validated layouts.",
        applicationCategory: "DesignApplication",
        operatingSystem: "Web browser",
        browserRequirements: "Requires JavaScript and Web Worker support",
        isAccessibleForFree: true,
        featureList: [
          "True-shape No-Fit Polygon (NFP) nesting in a browser Web Worker",
          "SVG and ASCII DXF import with unit scaling (mm and inches)",
          "Sheet sizes up to 4 × 8 ft (1219.2 × 2438.4 mm)",
          "Auto and Manual multi-sheet overflow (up to 20 sheets)",
          "Clamp keep-out zones, hole-in-part packing, and grain direction lock",
          "Zero-collision validation before export",
          "Cut-ready SVG and ASCII DXF R2000 export (single sheet or ZIP archive)",
          "Portable .dottnest project backups",
        ],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        publisher: { "@id": `${BRAND.instagramUrl}#organization` },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "What file formats does DottNest support?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "DottNest imports standard SVG files (with curved paths, transforms, and physical units) and ASCII DXF files (polylines, bulges, splines, lines, and arcs). You can export cut-ready SVG or ASCII DXF R2000 layouts (single sheet or ZIP archive), plus .dottnest project backups.",
            },
          },
          {
            "@type": "Question",
            name: "Does DottNest upload my CAD or SVG files to a server?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. All geometry parsing, nesting, collision checking, and file export run locally in your browser. Your design files never leave your machine. Only your account login data, optional saved workspace settings, and submitted feedback are stored on our servers.",
            },
          },
          {
            "@type": "Question",
            name: "Can I nest across multiple sheets or set keep-out zones?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. When parts exceed a single sheet, DottNest automatically overflows into additional sheets (up to 20 sheets). You can also define clamp or defect keep-out zones before running the solver.",
            },
          },
          {
            "@type": "Question",
            name: "How does rotation and part gap work?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "You can choose None (0°), Orthogonal (0°/90°/180°/270°), 45° steps, 15° steps, or Auto rotation, lock grain direction along X or Y, and set part-gap clearance (with optional kerf in Conservative mode) in millimeters or inches.",
            },
          },
          {
            "@type": "Question",
            name: "Is DottNest free to use?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. DottNest is free to use in your browser. Create an account to save your workspace preferences and access the full nesting studio.",
            },
          },
        ],
      },
      organization,
    ],
  };

  return (
    <main className="dn-page bg-[#FAFAF8] text-[#101217]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PublicHeader activeRoute="/" />

      {/* 1. Editorial Hero — Cloud White */}
      <section className="relative overflow-hidden border-b border-[#E5E7EB] bg-[#FAFAF8]">
        {/* Subtle modern architectural dot grid & ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#D1D5DB_1px,transparent_1px)] [background-size:24px_24px] opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-[#FB6107]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/4 h-[340px] w-[340px] rounded-full bg-[#5271FF]/8 blur-3xl"
        />

        <div className="dn-wrap relative z-10 flex min-h-[calc(100dvh-73px)] items-center py-10 sm:py-12 lg:py-8">
          <div className="grid w-full items-center gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
            <div>
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 rounded-full border border-[#E5E7EB] bg-white/90 px-3.5 py-1.5 text-xs font-medium text-[#101217] shadow-xs backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#101217]/30"
              >
                <span>A product by</span>
                <Image src="/onedott-logo.png" alt="OneDott" width={72} height={20} priority />
              </a>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#101217] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                Make every sheet <span className="text-[#FB6107]">count.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#20242C]/80 sm:text-lg">
                DottNest is a free, browser-native true-shape nesting studio for laser cutting, sign making, and CNC
                fabrication. Pack irregular parts tighter and export validated SVG or ASCII DXF layouts.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 rounded-full bg-[#FB6107] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_25px_-5px_rgba(251,97,7,0.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#e55604] hover:shadow-[0_14px_28px_-5px_rgba(251,97,7,0.45)]"
                >
                  Start nesting <ArrowRight size={16} />
                </Link>
                <a
                  href="#workflow"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white/90 px-6 py-3.5 text-sm font-semibold text-[#101217] shadow-xs backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#101217]/30"
                >
                  See how it works
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#20242C]/65">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FB6107]" />
                  Free to use
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#5271FF]" />
                  Runs locally in your browser
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#101217]/40" />
                  No CAD install required
                </span>
              </div>

              <div className="mt-5">
                <RecentProjectCard />
              </div>
            </div>

            <div>
              <HeroNestingDemo />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Features & Editorial Pillars — Architectural Bento Grid */}
      <section id="features" className="border-b border-[#E5E7EB] bg-white py-20 sm:py-24">
        <div className="dn-wrap">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#FB6107]">
                Features
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
                Cut more parts. Waste less material.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#20242C]/70">
              Engineered for real shop tolerances—from concave letterforms to multi-sheet production runs.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
            {/* 01 — True-Shape Contours (Wide) */}
            <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#FAFAF8] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#FB6107]/40 hover:shadow-[0_20px_45px_-15px_rgba(16,18,23,0.1)] md:col-span-4">
              <Image
                src="/editorial/features/true-shape-contours.webp"
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, 67vw"
                aria-hidden="true"
                className="pointer-events-none object-cover object-right opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-70"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAFAF8] via-[#FAFAF8]/92 to-[#FAFAF8]/20"
              />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#FB6107] px-3 py-1 font-mono text-xs font-bold text-white">
                  01
                </span>
                <span className="rounded-full border border-[#FB6107]/30 bg-white/95 px-3 py-1 text-xs font-semibold text-[#FB6107] shadow-xs">
                  True-Polygon Engine
                </span>
              </div>

              <div className="relative z-10 mt-8 grid items-end gap-6 sm:grid-cols-[1.25fr_0.75fr]">
                <div>
                  <h3 className="text-xl font-bold text-[#101217]">True-Shape Contours</h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#20242C]/85">
                    Packs curved letterforms, brackets, and inner cutouts without wasting concave space—unlike
                    rectangular bounding-box nesters.
                  </p>
                </div>

                {/* Mini visual diagram */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                  <svg viewBox="0 0 180 76" className="h-16 w-full" aria-hidden="true">
                    <rect x="2" y="2" width="176" height="72" rx="10" fill="#FAFAF8" stroke="#E5E7EB" />
                    <path
                      d="M18 60 L18 16 L46 16 C60 16 64 28 56 38 C64 46 60 60 44 60 Z"
                      fill="#FB6107"
                      fillOpacity="0.18"
                      stroke="#FB6107"
                      strokeWidth="1.5"
                    />
                    <circle cx="84" cy="38" r="16" fill="#5271FF" fillOpacity="0.18" stroke="#5271FF" strokeWidth="1.5" />
                    <path
                      d="M112 58 L128 18 L144 58 Z"
                      fill="#C6F36B"
                      fillOpacity="0.6"
                      stroke="#101217"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="150"
                      y="20"
                      width="18"
                      height="38"
                      rx="4"
                      fill="#C5B8F5"
                      fillOpacity="0.5"
                      stroke="#101217"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* 02 — Exact Kerf & Grain (Dark Contrast Card) */}
            <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#101217] bg-[#101217] p-7 text-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_-15px_rgba(16,18,23,0.35)] md:col-span-2">
              <Image
                src="/editorial/features/kerf-grain.webp"
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, 33vw"
                aria-hidden="true"
                className="pointer-events-none object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-80"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101217] via-[#101217]/80 to-[#101217]/30"
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center rounded-full bg-[#5271FF] px-3 py-1 font-mono text-xs font-bold text-white">
                  02
                </span>
                <span className="rounded-full bg-[#101217]/80 px-2.5 py-1 font-mono text-xs text-white/85">
                  0.05 mm tol.
                </span>
              </div>
              <div className="relative z-10 mt-8">
                <h3 className="text-xl font-bold text-white">Exact Kerf &amp; Grain</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  Control millimeter part gaps, optional kerf allowance, stepped rotation, and grain-locked orientation.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px]">
                  <span className="rounded-md border border-white/20 bg-[#101217]/75 px-2.5 py-1 text-white">0° / 90°</span>
                  <span className="rounded-md border border-white/20 bg-[#101217]/75 px-2.5 py-1 text-white">45° / 15°</span>
                  <span className="rounded-md border border-[#5271FF]/60 bg-[#5271FF]/30 px-2.5 py-1 text-[#E0DBFF]">
                    Grain Lock
                  </span>
                </div>
              </div>
            </div>

            {/* 03 — Multi-Sheet Overflow */}
            <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#FAFAF8] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#101217]/30 hover:shadow-[0_20px_45px_-15px_rgba(16,18,23,0.1)] md:col-span-2">
              <Image
                src="/editorial/features/multi-sheet-overflow.webp"
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, 33vw"
                aria-hidden="true"
                className="pointer-events-none object-cover opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-70"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FAFAF8] via-[#FAFAF8]/88 to-[#FAFAF8]/35"
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center rounded-full bg-[#C6F36B] px-3 py-1 font-mono text-xs font-bold text-[#101217]">
                  03
                </span>
                <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#101217]/80 shadow-xs">
                  Auto-Overflow
                </span>
              </div>
              <div className="relative z-10 mt-8">
                <h3 className="text-xl font-bold text-[#101217]">Multi-Sheet Overflow</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#20242C]/85">
                  Automatically distributes large runs across sheets with live utilization metrics.
                </p>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs shadow-xs">
                    <span className="font-mono font-semibold text-[#101217]">Sheet Mode</span>
                    <span className="rounded-full bg-[#C6F36B]/60 px-2 py-0.5 font-mono font-bold text-[#101217]">
                      Auto / Manual
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs shadow-xs">
                    <span className="font-mono font-semibold text-[#101217]/80">Max Sheets</span>
                    <span className="rounded-full bg-[#E5E7EB] px-2 py-0.5 font-mono font-semibold text-[#101217]/80">
                      Up to 20
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 04 — Zero-Collision Export (Wide) */}
            <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#FAFAF8] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#101217]/30 hover:shadow-[0_20px_45px_-15px_rgba(16,18,23,0.1)] md:col-span-4">
              <Image
                src="/editorial/features/collision-free-export.webp"
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, 67vw"
                aria-hidden="true"
                className="pointer-events-none object-cover object-right opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-70"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAFAF8] via-[#FAFAF8]/92 to-[#FAFAF8]/25"
              />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center rounded-full bg-[#C5B8F5] px-3 py-1 font-mono text-xs font-bold text-[#101217]">
                  04
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  0 Collisions Verified
                </span>
              </div>

              <div className="relative z-10 mt-8 grid items-end gap-6 sm:grid-cols-[1.25fr_0.75fr]">
                <div>
                  <h3 className="text-xl font-bold text-[#101217]">Zero-Collision Export</h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#20242C]/85">
                    Validates every placement before exporting cut-ready SVG or ASCII DXF R2000 files, plus
                    multi-sheet ZIP archives and .dottnest backups.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  {["SVG", "DXF R2000", "ZIP"].map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 font-mono text-xs font-bold text-[#101217] shadow-sm transition duration-200 group-hover:border-[#101217]/30"
                    >
                      .{fmt}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Material Craft & Efficiency — Digital Lime */}
      <section className="relative overflow-hidden border-b border-[#101217]/10 bg-[#C6F36B] py-20 text-[#101217] sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#101217_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.07]"
        />
        <div className="dn-wrap relative z-10 grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101217] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#C6F36B]">
              <Sparkles size={12} /> Material Efficiency
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-5xl lg:leading-[1.08]">
              Pack into curves, not bounding boxes.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#101217]/85">
              Rectangular bounding-box packing leaves usable offcuts trapped between letters and brackets.
              DottNest evaluates true polygon geometry so smaller parts nest cleanly inside concavities.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#101217]/15 bg-white/90 p-5 shadow-xs transition duration-200 hover:-translate-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#101217]/60">
                    Bounding-Box
                  </span>
                  <span className="font-mono text-xs font-bold text-[#101217]/60">~64%</span>
                </div>
                <div className="mt-2 text-lg font-extrabold text-[#101217]">Scattered gaps</div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#101217]/10">
                  <div className="h-full w-[64%] rounded-full bg-[#101217]/35" />
                </div>
              </div>

              <div className="rounded-2xl border border-[#101217] bg-[#101217] p-5 text-white shadow-[0_18px_35px_-12px_rgba(16,18,23,0.35)] transition duration-200 hover:-translate-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FB6107]">
                    DottNest True-Shape
                  </span>
                  <span className="font-mono text-xs font-bold text-[#C6F36B]">~91%</span>
                </div>
                <div className="mt-2 text-lg font-extrabold text-white">Intact offcuts</div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div className="h-full w-[91%] rounded-full bg-[#C6F36B]" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#101217]/15 bg-[#101217] p-6 text-white shadow-[0_24px_60px_-15px_rgba(16,18,23,0.35)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-widest text-white/50">
                  Geometry Comparison
                </div>
                <div className="mt-0.5 text-sm font-semibold text-white">
                  Up to 4 × 8 ft · mm or inches
                </div>
              </div>
              <span className="rounded-full border border-[#C6F36B]/30 bg-[#C6F36B]/10 px-3 py-1 font-mono text-xs font-bold text-[#C6F36B]">
                True-Polygon NFP
              </span>
            </div>

            {/* Clean Capability Comparison Table */}
            <div className="mt-5 divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="grid grid-cols-3 items-center px-4 py-3 text-[11px] font-mono uppercase tracking-wider text-white/45">
                <span>Aspect</span>
                <span className="text-right">Bounding-Box</span>
                <span className="text-right text-[#C6F36B]">DottNest</span>
              </div>
              <div className="grid grid-cols-3 items-center px-4 py-3.5 text-sm">
                <span className="font-medium text-white/80">Concavities</span>
                <span className="text-right font-mono text-xs text-white/50">Blocked</span>
                <span className="text-right font-mono text-xs font-bold text-[#C6F36B]">Nested inside</span>
              </div>
              <div className="grid grid-cols-3 items-center px-4 py-3.5 text-sm">
                <span className="font-medium text-white/80">Inner holes</span>
                <span className="text-right font-mono text-xs text-white/50">Unused</span>
                <span className="text-right font-mono text-xs font-bold text-white">Hole-in-part</span>
              </div>
              <div className="grid grid-cols-3 items-center px-4 py-3.5 text-sm">
                <span className="font-medium text-white/80">Orientation</span>
                <span className="text-right font-mono text-xs text-white/50">Fixed</span>
                <span className="text-right font-mono text-xs font-semibold text-[#C6F36B]">0°/90°/45°/15°</span>
              </div>
            </div>

            {/* Minimalist CAD Wireframe Strip */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-[#0B0D11] p-4">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-white/45">
                <span>Illustrative Contour Preview</span>
                <span>Gap + optional kerf</span>
              </div>
              <svg viewBox="0 0 360 54" className="h-12 w-full" aria-hidden="true">
                <rect x="0.5" y="0.5" width="359" height="53" rx="4" fill="none" stroke="rgba(255,255,255,0.14)" />
                {/* Precision 1px CAD wireframe contours */}
                <path
                  d="M12 44 L12 10 L38 10 C50 10 53 20 45 27 C53 34 50 44 36 44 Z"
                  fill="none"
                  stroke="#C6F36B"
                  strokeWidth="1.25"
                />
                <path
                  d="M56 44 L72 10 L88 44 M62 33 L82 33"
                  fill="none"
                  stroke="#C6F36B"
                  strokeWidth="1.25"
                />
                <path
                  d="M96 10 L132 10 L132 44 L96 44 Z M106 20 L122 20 L122 34 L106 34 Z"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.25"
                />
                <path
                  d="M142 44 L142 10 L174 10 L174 20 L154 20 L154 24 L170 24 L170 33 L154 33 L154 44 Z"
                  fill="none"
                  stroke="#C6F36B"
                  strokeWidth="1.25"
                />
                <path
                  d="M184 44 L184 10 L214 44 L214 10"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.25"
                />
                {/* Cleanly separated offcut boundary */}
                <line x1="238" y1="4" x2="238" y2="50" stroke="#C6F36B" strokeOpacity="0.4" strokeDasharray="3 3" />
                <text x="298" y="30" textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9" fontFamily="monospace">
                  INTACT OFFCUT ZONE
                </text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Workflow — Cloud White */}
      <section id="workflow" className="border-b border-[#E5E7EB] bg-[#FAFAF8] py-20">
        <div className="dn-wrap">
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5271FF]">
              How It Works
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
              From raw vector to cut-ready sheet.
            </h2>
          </div>

          <InteractiveWorkflow />
        </div>
      </section>

      {/* 5. Audience Gallery — Pure White */}
      <section className="border-b border-[#E5E7EB] bg-white py-20">
        <div className="dn-wrap">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#FB6107]">
                Use Cases
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
                Built for every shop floor.
              </h2>
            </div>
            <Link
              href="/use-cases"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101217] transition hover:text-[#FB6107]"
            >
              View all use cases <ArrowUpRight size={16} />
            </Link>
          </div>

          <UseCasesShowcase />
        </div>
      </section>

      {/* 6. Soft Lavender Feature Band */}
      <section className="relative overflow-hidden border-b border-[#101217]/10 bg-[#C5B8F5] py-16 text-[#101217] sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#101217_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.06]"
        />
        <div className="dn-wrap relative z-10 grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
          {/* Left: Editorial Copy + Compact Trust Points */}
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#101217] shadow-xs">
              <Layers size={12} /> Local-First &amp; Private
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
              Your drawings never leave your browser.
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#101217]/80">
              Geometry parsing, nesting optimization, collision validation, and file generation all execute
              client-side. Zero server queues, zero upload delays.
            </p>

            <div className="mt-7 space-y-3">
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#101217]/10 bg-white/80 p-4 shadow-xs">
                <Cpu size={18} className="mt-0.5 shrink-0 text-[#5271FF]" />
                <div>
                  <div className="text-sm font-bold text-[#101217]">In-browser solver</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#20242C]/75">
                    Runs directly on your machine with live progress and instant cancellation.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#101217]/10 bg-white/80 p-4 shadow-xs">
                <Lock size={18} className="mt-0.5 shrink-0 text-[#FB6107]" />
                <div>
                  <div className="text-sm font-bold text-[#101217]">Private by design</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#20242C]/75">
                    Proprietary client DXFs and custom signage stay strictly on your device.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Visual Local-Execution Card */}
          <div className="rounded-3xl border border-[#101217]/12 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(16,18,23,0.14)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="font-mono text-xs font-bold text-[#101217]">Local Browser Sandbox</span>
              </div>
              <span className="rounded-full bg-[#FAFAF8] px-3 py-1 font-mono text-[11px] font-semibold text-[#20242C]/70 border border-[#E5E7EB]">
                0 KB geometry uploaded
              </span>
            </div>

            {/* Pipeline Flow */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] p-4 text-center">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#20242C]/50">
                  Input
                </div>
                <div className="mt-1.5 font-mono text-xs font-bold text-[#101217]">client-job.dxf</div>
              </div>

              <div className="rounded-2xl border border-[#5271FF]/30 bg-[#5271FF]/10 p-4 text-center">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5271FF]">
                  Engine
                </div>
                <div className="mt-1.5 font-mono text-xs font-bold text-[#101217]">Web Worker</div>
              </div>

              <div className="rounded-2xl border border-[#FB6107]/30 bg-[#FB6107]/10 p-4 text-center">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FB6107]">
                  Output
                </div>
                <div className="mt-1.5 font-mono text-xs font-bold text-[#101217]">cut-ready.svg</div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] px-4 py-3 text-xs">
              <span className="font-medium text-[#20242C]/80">Design file uploads during nesting</span>
              <span className="font-mono font-bold text-emerald-700">None · Local only</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Interactive File Formats — Cloud White */}
      <section id="formats" className="border-b border-[#E5E7EB] bg-[#FAFAF8] py-20">
        <div className="dn-wrap">
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5271FF]">
              File Formats
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
              Built for SVG and ASCII DXF workflows.
            </h2>
          </div>

          <FormatExplorer />
        </div>
      </section>

      {/* 8. Built by OneDott — Modern Brand & Official Contact */}
      <section className="border-b border-[#E5E7EB] bg-white py-16 sm:py-20">
        <div className="dn-wrap">
          <div className="grid items-center gap-8 rounded-3xl border border-[#E5E7EB] bg-[#FAFAF8] p-7 shadow-[0_20px_50px_-20px_rgba(16,18,23,0.08)] sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <div>
              <div className="inline-flex items-center gap-3 rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 shadow-xs">
                <Image
                  src="/dottnest-wordmark.png"
                  alt="DottNest"
                  width={106}
                  height={15}
                  className="block h-auto w-[106px]"
                />
                <span className="text-xs text-[#101217]/35" aria-hidden="true">×</span>
                <Image
                  src="/onedott-logo.png"
                  alt="OneDott"
                  width={68}
                  height={19}
                  className="block h-auto w-[68px]"
                />
              </div>

              <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
                DottNest is crafted by <span className="text-[#FB6107]">OneDott.</span>
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#20242C]/80 sm:text-base">
                Built for sign makers, laser operators, and CNC shops who want fast, local-first nesting without
                bloat. Have a question, bug report, or feedback? Reach DottNest and OneDott directly through our
                official channels below.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
              <a
                href={`mailto:${BRAND.contactEmail}?subject=DottNest%20Support`}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#FB6107]/40 hover:shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FB6107]/10 text-[#FB6107]">
                    <Mail size={19} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#20242C]/50">
                      Official Email
                    </div>
                    <div className="truncate text-sm font-bold text-[#101217]">
                      {BRAND.contactEmail}
                    </div>
                  </div>
                </div>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-[#20242C]/40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FB6107]"
                />
              </a>

              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-[#101217] bg-[#101217] p-4 text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#20242C] hover:shadow-md"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#C6F36B]">
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-white/55">
                      Official Instagram
                    </div>
                    <div className="truncate text-sm font-bold text-white">
                      {BRAND.instagramHandle}
                    </div>
                  </div>
                </div>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-[#C6F36B] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ & Support — Cloud White */}
      <section className="border-b border-[#E5E7EB] bg-[#FAFAF8] py-20">
        <div className="dn-wrap">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-[#FB6107]">
                FAQ & Support
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101217] sm:text-4xl">
                Common questions
              </h2>
            </div>
            <div className="mt-10">
              <FaqAccordion />
            </div>
            <div className="mt-8 text-center text-sm text-[#20242C]/75">
              Need more help? Visit the{" "}
              <Link href="/help" className="font-semibold text-[#FB6107] hover:underline">
                Help Center
              </Link>{" "}
              or{" "}
              <a
                href={`mailto:${BRAND.contactEmail}?subject=DottNest%20support`}
                className="font-semibold text-[#FB6107] hover:underline"
              >
                email OneDott
              </a>
              .
            </div>
          </div>
        </div>
      </section>

      {/* 10. Unified CTA & Feedback — Signature Orange */}
      <section className="relative overflow-hidden bg-[#FB6107] py-12 text-white sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-[0.22]"
        />
        <div className="dn-wrap relative z-10 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div>
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
              Start Nesting Free
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.08]">
              Ready to nest your next sheet?
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/90">
              Open the DottNest workspace and turn raw SVG or DXF parts into cut-ready layouts in minutes—or
              send us your feedback to help shape what comes next.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold !text-[#101217] shadow-[0_14px_30px_-10px_rgba(16,18,23,0.3)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#FAFAF8]"
              >
                Open workspace <ArrowRight size={16} />
              </Link>
              <Link
                href="/use-cases"
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold !text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                Explore use cases
              </Link>
            </div>
          </div>

          <div className="text-[#101217]">
            <HomeFeedbackSection />
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
