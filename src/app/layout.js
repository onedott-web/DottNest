import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./marketing.css";
import "./workspace/workspace.css";
import { BRAND } from "../config/brand.js";
import { ScrollManager } from "../components/shared/ScrollManager";
import { GA_MEASUREMENT_ID, GoogleAnalyticsTracker } from "../components/shared/GoogleAnalytics";

const homeTitle = "DottNest — Free Laser Cutting Nesting Software";
const homeDescription =
  "Arrange letters and irregular parts efficiently for laser cutting with DottNest, a browser-based nesting tool by OneDott. Optimize material usage and export nested layouts.";
const homeImage = BRAND.siteOrigin ? `${BRAND.siteOrigin}/og/dottnest-home.jpg` : undefined;

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata = {
  ...(BRAND.siteOrigin ? { metadataBase: new URL(BRAND.siteOrigin) } : {}),
  title: {
    default: homeTitle,
    template: "%s",
  },
  description: homeDescription,
  applicationName: BRAND.productName,
  authors: [{ name: BRAND.publisherName, url: BRAND.publisherWebsite }],
  creator: BRAND.publisherName,
  publisher: BRAND.publisherName,
  category: "design",
  keywords: [
    "laser cutting nesting software",
    "free nesting software",
    "browser-based nesting tool",
    "true-shape nesting",
    "SVG nesting",
    "DXF nesting",
    "CNC sheet nesting",
    "sign making nesting",
    "acrylic sheet optimizer",
    "DottNest",
    "OneDott",
  ],
  formatDetection: { telephone: false },
  other: {
    "google-adsense-account": "ca-pub-5162289536932866",
  },
  verification: {
    google: "zj-UvfgQ2W9yNMRgvzS-RvQjCYwiTuFhZlJmvow-0WU",
  },
  robots:
    process.env.VERCEL_ENV === "preview"
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: BRAND.productName,
    title: homeTitle,
    description: homeDescription,
    ...(BRAND.siteOrigin ? { url: BRAND.siteOrigin } : {}),
    ...(homeImage
      ? { images: [{ url: homeImage, width: 1200, height: 630, alt: "DottNest free laser cutting nesting tool with a validated layout of nested letter shapes." }] }
      : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: homeTitle,
    description: homeDescription,
    ...(homeImage
      ? { images: [{ url: homeImage, alt: "DottNest free laser cutting nesting tool with a validated layout of nested letter shapes." }] }
      : {}),
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        />
        <script
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-N89C29NS"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}');
            `,
          }}
        />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5162289536932866"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <ScrollManager />
        <GoogleAnalyticsTracker />
        {children}
      </body>
    </html>
  );
}
