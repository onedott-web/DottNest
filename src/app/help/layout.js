import "./help.css";
import { getPageMetadata } from "../../config/brand.js";

export const metadata = getPageMetadata({
  title: "DottNest Help | Import, Nesting & Export Guide",
  description:
    "Learn how to import SVG and ASCII DXF designs, configure sheets and nesting settings, validate placements, and export production layouts with DottNest.",
  pathname: "/help",
  image: "/og/dottnest-help.jpg",
  imageAlt:
    "DottNest Help Center for importing SVG and DXF designs, nesting parts, validating layouts, and exporting files.",
});

export default function HelpLayout({ children }) {
  return children;
}
