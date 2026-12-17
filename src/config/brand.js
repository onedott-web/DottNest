/**
 * Single source of truth for DottNest and OneDott public branding, metadata, and contact links.
 */
function getProductionOrigin(value) {
  if (!value) return null;

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "onedott.in" ||
      host === "www.onedott.in"
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export const BRAND = Object.freeze({
  productName: "DottNest",
  tagline: "Precision in Every Placement.",
  publisherName: "OneDott",
  publisherWebsite: "https://onedott.in/",
  contactEmail: "helloonedott@gmail.com",
  instagramHandle: "@onedott.web",
  instagramUrl: "https://www.instagram.com/onedott.web/",
  siteOrigin:
    getProductionOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
    getProductionOrigin(process.env.NEXT_PUBLIC_SITE_ORIGIN) ||
    "https://dottnest.com",
  version: "0.1.0",
});

export function getCanonicalUrl(pathname = "/") {
  if (!BRAND.siteOrigin) return null;
  try {
    const base = new URL(BRAND.siteOrigin);
    const path = `/${String(pathname).replace(/^\/+|\/+$/g, "")}`;
    const url = new URL(path, `${base.origin}/`);
    if (url.origin !== base.origin) return null;
    return url.pathname === "/" ? url.origin : `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
}

export function getPageMetadata({ title, description, pathname, image, imageAlt, noindex = false }) {
  const canonical = getCanonicalUrl(pathname);
  const imageUrl = canonical && image ? getCanonicalUrl(image) : null;
  const imageDescriptor = imageUrl
    ? [{ url: imageUrl, width: 1200, height: 630, alt: imageAlt }]
    : undefined;

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: BRAND.productName,
      title,
      description,
      ...(canonical ? { url: canonical } : {}),
      ...(imageDescriptor ? { images: imageDescriptor } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(imageUrl ? { images: [{ url: imageUrl, alt: imageAlt }] } : {}),
    },
  };
}
