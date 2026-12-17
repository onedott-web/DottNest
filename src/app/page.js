import { getPageMetadata } from "@/config/brand";
import HomeView from "@/components/home/HomeView";

export const metadata = getPageMetadata({
  title: "DottNest — Free Laser Cutting Nesting Software",
  description:
    "Arrange letters and irregular parts efficiently for laser cutting with DottNest, a browser-based nesting tool by OneDott. Optimize material usage and export nested layouts.",
  pathname: "/",
  image: "/og/dottnest-home.jpg",
  imageAlt: "DottNest free laser cutting nesting tool with a validated layout of nested letter shapes.",
});

export default function HomePage() {
  return <HomeView />;
}
