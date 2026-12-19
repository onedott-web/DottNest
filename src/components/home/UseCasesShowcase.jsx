"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const USE_CASES = [
  {
    title: "Sign Making",
    desc: "Pack channel letters, acrylic logos, and dimensional script without wasting full sheets.",
    href: "/use-cases/sign-making",
    tag: "Letters & Logos",
    accent: "#FB6107",
    image: "/editorial/use-cases/sign-making.webp",
    imageAlt: "Orange acrylic channel letters and charcoal sign components on a sign maker's workbench",
  },
  {
    title: "Laser Cutting",
    desc: "Keep kerf clearance exact across plywood, acrylic, and thin sheet metal runs.",
    href: "/use-cases/laser-cutting",
    tag: "CO2 & Fiber",
    accent: "#C6F36B",
    image: "/editorial/use-cases/laser-cutting.webp",
    imageAlt: "Laser cutting head tracing nested shapes into plywood on a honeycomb cutting bed",
  },
  {
    title: "CNC Fabrication",
    desc: "Respect clamp keep-out zones and grain direction on 4×8 ft router tables.",
    href: "/use-cases/cnc-fabrication",
    tag: "Router & Mill",
    accent: "#5271FF",
    image: "/editorial/use-cases/cnc-fabrication.webp",
    imageAlt: "CNC router spindle milling nested plywood components with visible wood grain and clamps",
  },
  {
    title: "Makers & Studios",
    desc: "Go from Inkscape or Illustrator straight to cut-ready layouts in your browser.",
    href: "/use-cases/makers",
    tag: "Zero Install",
    accent: "#C5B8F5",
    image: "/editorial/use-cases/makers-studios.webp",
    imageAlt: "Maker assembling a laser-cut wooden model beside a laptop and orange acrylic samples",
  },
];

export default function UseCasesShowcase() {
  const [active, setActive] = useState(0);

  return (
    <div className="mt-10 flex flex-col gap-4 lg:h-[420px] lg:flex-row">
      {USE_CASES.map((card, idx) => {
        const isActive = idx === active;
        return (
          <Link
            key={card.href}
            href={card.href}
            onMouseEnter={() => setActive(idx)}
            onFocus={() => setActive(idx)}
            className={`group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border border-[#101217]/15 p-6 text-white transition-all duration-500 ease-out lg:min-h-0 ${
              isActive ? "lg:flex-[2.2]" : "lg:flex-1"
            }`}
          >
            {/* Background Image */}
            <Image
              src={card.image}
              alt={card.imageAlt}
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className={`object-cover transition-transform duration-700 ease-out ${
                isActive ? "scale-105" : "scale-100 group-hover:scale-105"
              }`}
            />

            {/* Dark Gradient Overlay */}
            <div
              aria-hidden="true"
              className={`absolute inset-0 transition-opacity duration-500 ${
                isActive
                  ? "bg-gradient-to-t from-[#101217]/95 via-[#101217]/60 to-[#101217]/20"
                  : "bg-gradient-to-t from-[#101217]/95 via-[#101217]/75 to-[#101217]/45"
              }`}
            />

            {/* Top Tag */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                className="inline-block rounded-full px-3 py-1 text-xs font-bold text-[#101217]"
                style={{ backgroundColor: card.accent }}
              >
                {card.tag}
              </span>
            </div>

            {/* Bottom Content */}
            <div className="relative z-10 mt-auto pt-8">
              <h3 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {card.title}
              </h3>

              <p
                className={`mt-2 max-w-md text-sm leading-relaxed text-white/85 transition-all duration-300 ${
                  isActive ? "lg:opacity-100" : "lg:line-clamp-2 lg:opacity-75"
                }`}
              >
                {card.desc}
              </p>

              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C6F36B]">
                Explore use case
                <ArrowRight
                  size={14}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
