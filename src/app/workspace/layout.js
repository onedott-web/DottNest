import { getCanonicalUrl } from "../../config/brand.js";

export const metadata = {
  title: "DottNest Workspace — Shape Nesting",
  description: "Import designs and arrange parts on your material sheet.",
  alternates: { canonical: getCanonicalUrl("/workspace") },
  robots: { index: false, follow: true },
};

export default function WorkspaceLayout({ children }) {
  return children;
}
