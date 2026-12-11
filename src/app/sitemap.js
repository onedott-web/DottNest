import { getCanonicalUrl } from "../config/brand.js";

export default function sitemap() {
  const routes = ["/", "/help", "/privacy", "/terms"];
  return routes.map((route) => ({
    url: getCanonicalUrl(route),
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1.0 : route === "/help" ? 0.8 : 0.4,
  }));
}
