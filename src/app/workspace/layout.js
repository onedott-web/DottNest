import { getPageMetadata } from "../../config/brand.js";

export const metadata = getPageMetadata({
  title: "DottNest Workspace | Laser Cutting Nesting",
  description: "Import designs, set material dimensions, and arrange parts in the DottNest nesting workspace.",
  pathname: "/workspace",
  image: "/og/dottnest-workspace.jpg",
  imageAlt: "DottNest workspace showing the parts list and a validated sheet layout.",
  noindex: true,
});

export default function WorkspaceLayout({ children }) {
  return children;
}
