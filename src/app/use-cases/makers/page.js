import { getPageMetadata } from "@/config/brand";
import MarketingPageShell from "@/components/shared/MarketingPageShell";
import UseCaseDetailView from "@/components/shared/UseCaseDetailView";

export const metadata = getPageMetadata({
  title: "Makers & Studios — DottNest",
  description: "Free browser-based true-shape nesting for makers, FabLabs, and design studios.",
  pathname: "/use-cases/makers",
  image: "/og/dottnest-home.jpg",
  imageAlt: "Browser-based nesting studio for makers and designers.",
});

export default function MakersPage() {
  return (
    <MarketingPageShell
      activeRoute="/use-cases/makers"
      eyebrow="Use Case · Makers & Studios"
      title="Zero-install nesting straight from your browser."
      description="Export SVGs from Illustrator, Inkscape, or Figma, nest them in seconds on any laptop, and download cut-ready files without paying for heavy CAD suites."
      accent="#C5B8F5"
      hideCta
    >
      <UseCaseDetailView
        accent="#C5B8F5"
        highlights={[
          {
            tag: "Cross-Platform",
            title: "Works on any OS",
            desc: "Runs locally in Chrome, Edge, Firefox, or Safari on Windows, macOS, and Linux—no CAD install required.",
          },
          {
            tag: "Fine Control",
            title: "Manual nudge & lock",
            desc: "Fine-tune individual parts after nesting, lock hero pieces in place, and export clean SVG or ASCII DXF layouts.",
          },
          {
            tag: "Design Tools",
            title: "Illustrator, Inkscape & Figma",
            desc: "Drop in SVGs with physical units (mm or in) and nested transforms flattened automatically.",
          },
          {
            tag: "100% Free",
            title: "Built for FabLabs & studios",
            desc: "No subscription wall or server queue—nest prototypes and flat-pack kits in seconds.",
          },
        ]}
        specs={[
          { label: "Gap / Kerf", value: "2 mm default + kerf" },
          { label: "Rotation", value: "Auto / 90° / 45° / 15°" },
          { label: "Units", value: "mm or inches" },
          { label: "Export", value: "SVG / DXF R2000" },
        ]}
        ctaTitle="Ready to nest your next studio project?"
      />
    </MarketingPageShell>
  );
}

