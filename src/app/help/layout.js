import "./help.css";
import { getCanonicalUrl } from "../../config/brand.js";

export const metadata = {
  title: "DottNest Help — Nesting, File Formats & Shortcuts",
  description:
    "Learn how to import SVG and DXF, set sheet dimensions, manage parts, optimize nesting, resolve collisions and export cutting layouts.",
  alternates: { canonical: getCanonicalUrl("/help") },
};

export default function HelpLayout({ children }) {
  return children;
}
