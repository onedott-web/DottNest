import { getPageMetadata } from "@/config/brand";
import PrivacyView from "@/components/legal/PrivacyView";

export const metadata = getPageMetadata({
  title: "Privacy & Local Project Storage | DottNest",
  description: "Learn how DottNest handles design files, browser-local project storage, and downloadable project backups.",
  pathname: "/privacy",
  image: "/og/dottnest-brand.jpg",
  imageAlt: "DottNest by OneDott, Precision in Every Placement.",
});

export default function PrivacyPage() {
  return <PrivacyView />;
}
