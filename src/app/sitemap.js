import { getCanonicalUrl } from "@/config/brand";

const PUBLIC_ROUTES = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/use-cases", changeFrequency: "monthly", priority: 0.9 },
  { path: "/use-cases/sign-making", changeFrequency: "monthly", priority: 0.85 },
  { path: "/use-cases/laser-cutting", changeFrequency: "monthly", priority: 0.85 },
  { path: "/use-cases/cnc-fabrication", changeFrequency: "monthly", priority: 0.85 },
  { path: "/use-cases/makers", changeFrequency: "monthly", priority: 0.85 },
  { path: "/help", changeFrequency: "monthly", priority: 0.8 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap() {
  const lastModified = new Date();
  return PUBLIC_ROUTES.map(({ path, changeFrequency, priority }) => {
    const url = getCanonicalUrl(path);
    if (!url) return null;
    return {
      url,
      lastModified,
      changeFrequency,
      priority,
    };
  }).filter(Boolean);
}
