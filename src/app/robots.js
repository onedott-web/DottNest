import { BRAND } from "../config/brand.js";

const DISALLOW_PATHS = [
  "/admin/",
  "/api/",
  "/account",
  "/workspace",
  "/auth/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
];

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOW_PATHS,
      },
      {
        userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended"],
        allow: "/",
        disallow: DISALLOW_PATHS,
      },
    ],
    ...(BRAND.siteOrigin
      ? {
          sitemap: `${BRAND.siteOrigin}/sitemap.xml`,
          host: BRAND.siteOrigin,
        }
      : {}),
  };
}
