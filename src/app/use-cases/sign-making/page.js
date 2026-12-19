import { getPageMetadata } from "@/config/brand";
import MarketingPageShell from "@/components/shared/MarketingPageShell";
import UseCaseDetailView from "@/components/shared/UseCaseDetailView";

export const metadata = getPageMetadata({
  title: "Sign Making Nesting — DottNest",
  description: "True-shape browser nesting for channel letters, acrylic signage, and dimensional logos.",
  pathname: "/use-cases/sign-making",
  image: "/og/dottnest-home.jpg",
  imageAlt: "Nested channel letters and signage parts in DottNest.",
});

export default function SignMakingPage() {
  return (
    <MarketingPageShell
      activeRoute="/use-cases/sign-making"
      eyebrow="Use Case · Sign Making"
      title="Pack channel letters and logos without wasting acrylic."
      description="Curved letterforms and script fonts leave huge gaps when arranged by hand. DottNest nests smaller letters inside curves and keeps your offcuts usable."
      accent="#FB6107"
      hideCta
    >
      <UseCaseDetailView
        accent="#FB6107"
        highlights={[
          {
            tag: "Hole Packing",
            title: "Preserve inner cutouts",
            desc: "Letters like O, A, B, and R keep their inner holes intact while smaller parts nest cleanly inside open pockets.",
          },
          {
            tag: "True Scale",
            title: "Exact physical scale",
            desc: "Import SVG or DXF signage at real-world millimeter dimensions and export cut-ready sheets for your router or laser.",
          },
          {
            tag: "Mixed Sets",
            title: "Batch multiple signs together",
            desc: "Combine channel letters, backing plates, and mounting brackets onto a single 4×8 ft acrylic sheet.",
          },
          {
            tag: "Clean Offcuts",
            title: "Keep reusable acrylic intact",
            desc: "True-shape packing groups parts tightly toward one edge so leftover acrylic stays in one usable piece.",
          },
        ]}
        specs={[
          { label: "Gap / Kerf", value: "2 mm default + kerf" },
          { label: "Rotation", value: "0° / 90° / 45° / 15°" },
          { label: "Sheet Preset", value: "Up to 4×8 ft" },
          { label: "Export", value: "SVG / DXF R2000" },
        ]}
        ctaTitle="Ready to nest your next sign job?"
      />
    </MarketingPageShell>
  );
}

