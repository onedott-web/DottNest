import { getPageMetadata } from "@/config/brand";
import TermsView from "@/components/legal/TermsView";

export const metadata = getPageMetadata({
  title: "Terms of Use | DottNest",
  description: "Read the terms for using DottNest and the limitations that apply when preparing and exporting cutting layouts.",
  pathname: "/terms",
  image: "/og/dottnest-brand.jpg",
  imageAlt: "DottNest by OneDott, Precision in Every Placement.",
});

export default function TermsPage() {
  return <TermsView />;
}
