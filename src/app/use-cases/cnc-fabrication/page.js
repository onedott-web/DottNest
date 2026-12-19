import { getPageMetadata } from "@/config/brand";
import MarketingPageShell from "@/components/shared/MarketingPageShell";
import UseCaseDetailView from "@/components/shared/UseCaseDetailView";

export const metadata = getPageMetadata({
  title: "CNC Fabrication Nesting — DottNest",
  description: "Full-sheet 4×8 ft router nesting with clamp keep-out zones, grain lock, and ASCII DXF R2000 exports.",
  pathname: "/use-cases/cnc-fabrication",
  image: "/og/dottnest-home.jpg",
  imageAlt: "CNC sheet nesting with clamp keep-out zones in DottNest.",
});

export default function CncFabricationPage() {
  return (
    <MarketingPageShell
      activeRoute="/use-cases/cnc-fabrication"
      eyebrow="Use Case · CNC Fabrication"
      title="Full-sheet router nesting with clamp keep-out zones."
      description="Protect hold-down clamps and vacuum zones with keep-out rectangles, lock wood grain direction, and export ASCII DXF R2000 for CAM."
      accent="#5271FF"
      hideCta
    >
      <UseCaseDetailView
        accent="#5271FF"
        highlights={[
          {
            tag: "Fixture Safety",
            title: "Keep-out & clamp zones",
            desc: "Define keep-out zones anywhere on your 4×8 ft or 4×4 ft sheet so the solver never places parts over clamps or damaged edges.",
          },
          {
            tag: "Material Grain",
            title: "Grain-direction lock",
            desc: "Restrict rotation to 0°/180° when cutting grained plywood or brushed metal, or allow 90° steps when grain doesn’t matter.",
          },
          {
            tag: "Tool Clearance",
            title: "Bit-diameter spacing",
            desc: "Set part-to-part gaps that match your 1/4\" or 6 mm compression bit so toolpaths never collide.",
          },
          {
            tag: "CAM Ready",
            title: "ASCII DXF R2000 output",
            desc: "Export clean, y-up millimeter DXF files ready for VCarve, Fusion 360, or Mach3/Mach4.",
          },
        ]}
        specs={[
          { label: "Bit / Gap", value: "Custom mm or inches" },
          { label: "Rotation", value: "0° / 180° Grain Lock" },
          { label: "Sheet Limit", value: "Up to 4×8 ft" },
          { label: "Export", value: "ASCII DXF R2000" },
        ]}
        ctaTitle="Ready to nest your next CNC sheet?"
      />
    </MarketingPageShell>
  );
}

