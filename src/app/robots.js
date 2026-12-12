import { BRAND } from "../config/brand.js";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
    ],
    ...(BRAND.siteOrigin ? { sitemap: `${BRAND.siteOrigin}/sitemap.xml` } : {}),
  };
}
