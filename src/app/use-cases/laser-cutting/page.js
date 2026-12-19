import { getPageMetadata } from "@/config/brand";
import MarketingPageShell from "@/components/shared/MarketingPageShell";
import UseCaseDetailView from "@/components/shared/UseCaseDetailView";

export const metadata = getPageMetadata({
  title: "Laser Cutting Nesting — DottNest",
  description: "Optimize CO2 and fiber laser sheets with exact gap clearance, optional kerf, and multi-sheet ZIP exports.",
  pathname: "/use-cases/laser-cutting",
  image: "/og/dottnest-home.jpg",
  imageAlt: "Laser cutting sheet nesting layout in DottNest.",
});

export default function LaserCuttingPage() {
  return (
    <MarketingPageShell
      activeRoute="/use-cases/laser-cutting"
      eyebrow="Use Case · Laser Cutting"
      title="Exact kerf clearance on every laser sheet."
      description="Set your part-to-part gap in millimeters or inches, multiply part quantities in bulk, and export clean SVG or DXF files for LightBurn and laser controllers."
      accent="#C6F36B"
      hideCta
    >
      <UseCaseDetailView
        accent="#C6F36B"
        highlights={[
          {
            tag: "Production Runs",
            title: "Bulk quantity multipliers",
            desc: "Need 50 brackets or 120 tags? Adjust quantities across selected parts in one click and let the solver pack them automatically.",
          },
          {
            tag: "Safety Check",
            title: "Zero-collision validation",
            desc: "Every exported sheet is verified for zero overlaps and exact sheet boundary clearance before you send it to the laser.",
          },
          {
            tag: "Kerf Control",
            title: "Millimeter-exact part gaps",
            desc: "Configure part-to-part gap and optional kerf allowance (Conservative mode) in millimeters or inches for CO2 and fiber laser jobs.",
          },
          {
            tag: "Auto-Overflow",
            title: "Multi-sheet ZIP exports",
            desc: "Large jobs automatically overflow onto additional sheets and download as a single organized archive.",
          },
        ]}
        specs={[
          { label: "Gap / Kerf", value: "Gap + optional kerf" },
          { label: "Rotation", value: "Auto / 90° / 45° / 15°" },
          { label: "Sheet Limit", value: "Up to 4×8 ft" },
          { label: "Export", value: "SVG / ASCII DXF R2000" },
        ]}
        ctaTitle="Ready to nest your next laser run?"
      />
    </MarketingPageShell>
  );
}

