import { getPageMetadata } from "@/config/brand";
import HomeView from "@/components/home/HomeView";

export const metadata = getPageMetadata({
  title: "DottNest | Free Laser Cutting Nesting Tool",
  description:
    "Nest letters, logos, and irregular shapes for laser cutting. DottNest supports SVG and ASCII DXF and exports validated cutting layouts.",
  pathname: "/",
  image: "/og/dottnest-home.jpg",
  imageAlt: "DottNest free laser cutting nesting tool with a validated layout of nested letter shapes.",
});

export default function HomePage() {
  return <HomeView />;
}
