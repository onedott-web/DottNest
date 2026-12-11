import { BRAND } from "../config/brand.js";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
    ],
    sitemap: `${BRAND.siteOrigin.replace(/\/+$/, "")}/sitemap.xml`,
  };
}
