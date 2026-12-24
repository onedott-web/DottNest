import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { getPageMetadata } from "@/config/brand";
import MarketingPageShell from "@/components/shared/MarketingPageShell";
import AdBanner from "@/components/shared/AdBanner";

export const metadata = getPageMetadata({
  title: "Use Cases — DottNest",
  description: "How sign makers, laser cutters, CNC shops, and makers use DottNest to optimize sheet layouts in the browser.",
  pathname: "/use-cases",
  image: "/og/dottnest-home.jpg",
  imageAlt: "DottNest nesting workflows for sign making, laser cutting, CNC fabrication, and makers.",
});

const CASES = [
  {
    num: "01",
    tag: "Letters & Logos",
    title: "Sign Making",
    desc: "Nest channel letters, acrylic logos, and dimensional script tightly across 4×8 ft sheets.",
    href: "/use-cases/sign-making",
    accent: "#FB6107",
    image: "/editorial/hero-craft.jpg",
    highlights: ["Preserve inner cutouts", "Keep reusable acrylic intact"],
  },
  {
    num: "02",
    tag: "CO2 & Fiber",
    title: "Laser Cutting",
    desc: "Maintain exact kerf clearance on CO2 and fiber lasers for plywood, acrylic, and sheet metal.",
    href: "/use-cases/laser-cutting",
    accent: "#C6F36B",
    image: "/editorial/material-craft.jpg",
    highlights: ["Bulk quantity multipliers", "Multi-sheet ZIP exports"],
  },
  {
    num: "03",
    tag: "Router & Mill",
    title: "CNC Fabrication",
    desc: "Respect clamp keep-out zones and grain direction on full-sheet router tables.",
    href: "/use-cases/cnc-fabrication",
    accent: "#5271FF",
    image: "/editorial/hero-craft.jpg",
    highlights: ["Clamp keep-out zones", "0° / 180° grain-direction lock"],
  },
  {
    num: "04",
    tag: "Zero Install",
    title: "Makers & Studios",
    desc: "Go straight from Inkscape, Illustrator, or LightBurn to optimized sheets in your browser.",
    href: "/use-cases/makers",
    accent: "#C5B8F5",
    image: "/editorial/material-craft.jpg",
    highlights: ["Works on any OS", "Manual nudge & part lock"],
  },
];

export default function UseCasesPage() {
  return (
    <MarketingPageShell
      activeRoute="/use-cases"
      eyebrow="Solutions"
      title="Built for every fabrication workflow."
      description="Whether you cut acrylic signage, plywood cabinets, or laser-cut prototypes, DottNest helps you fit more parts per sheet."
      accent="#C5B8F5"
    >
      <div className="dn-wrap grid gap-6 lg:grid-cols-2">
        {CASES.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group grid overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:border-[#101217]/25 hover:shadow-[0_20px_50px_-15px_rgba(16,18,23,0.12)] sm:grid-cols-[0.42fr_0.58fr]"
          >
            <div className="relative min-h-[200px] overflow-hidden bg-[#FAFAF8]">
              <Image
                src={item.image}
                alt={item.title}
                fill
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span
                className="absolute left-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold text-[#101217] shadow-sm"
                style={{ backgroundColor: item.accent }}
              >
                {item.num}
              </span>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <span className="inline-block rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#20242C]/70">
                  {item.tag}
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-[#101217] transition-colors group-hover:text-[#FB6107]">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#20242C]/80">{item.desc}</p>

                <ul className="mt-4 space-y-1.5">
                  {item.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs font-medium text-[#101217]/85">
                      <Check size={13} className="shrink-0 text-[#FB6107]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#101217]">
                Explore workflow{" "}
                <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="dn-wrap mt-4">
        <AdBanner
          slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_USECASES}
          label="Use Cases Hub"
        />
      </div>
    </MarketingPageShell>
  );
}

