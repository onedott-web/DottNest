/**
 * Single source of truth for DottNest & OneDott public branding, metadata, and contact links.
 * Nullable contact fields remain omitted from public UI until confirmed by the owner.
 */
export const BRAND = Object.freeze({
  productName: "DottNest",
  tagline: "Precision in Every Placement.",
  publisherName: "OneDott",
  publisherWebsite: "https://onedott.in/",
  contactEmail: "helloonedott@gmail.com",
  instagramHandle: "@onedott.web",
  instagramUrl: "https://www.instagram.com/onedott.web/",
  siteOrigin: process.env.NEXT_PUBLIC_SITE_ORIGIN || "http://localhost:3000",
  version: "0.1.0",
});

export function getCanonicalUrl(pathname = "/") {
  const base = BRAND.siteOrigin.replace(/\/+$/, "");
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${path}`;
}
