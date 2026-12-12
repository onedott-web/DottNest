import "./help.css";
import { getPageMetadata } from "../../config/brand.js";

export const metadata = getPageMetadata({
  title: "DottNest Help | Nesting, File Formats & Shortcuts",
  description:
    "Learn to import SVG, DXF, and vector PDF, set up your sheet, resolve collisions, and export validated cutting layouts with DottNest.",
  pathname: "/help",
  image: "/og/dottnest-help.jpg",
  imageAlt:
    "DottNest Help Center for importing designs, nesting parts, validating layouts, and exporting files.",
});

export default function HelpLayout({ children }) {
  return children;
}
