import { getPageMetadata } from "@/config/brand";
import { requireUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export const metadata = getPageMetadata({
  title: "DottNest Workspace | SVG & DXF Laser Nesting",
  description: "Import SVG or ASCII DXF designs, set material dimensions, and arrange parts in the DottNest nesting workspace.",
  pathname: "/workspace",
  image: "/og/dottnest-workspace.jpg",
  imageAlt: "DottNest workspace showing the parts list and a validated sheet layout.",
  noindex: true,
});

export default async function WorkspaceLayout({ children }) {
  await requireUser("/workspace");
  return children;
}
