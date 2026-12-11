import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./marketing.css";
import "./workspace/workspace.css";
import { BRAND } from "../config/brand.js";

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
  metadataBase: new URL(BRAND.siteOrigin),
  title: {
    default: "DottNest — Free Laser Cutting Nesting Tool",
    template: "%s",
  },
  description:
    "Arrange letters and irregular shapes with DottNest. Optimize material sheets, control spacing and export validated SVG, DXF and vector PDF layouts.",
  applicationName: BRAND.productName,
  authors: [{ name: BRAND.publisherName, url: BRAND.publisherWebsite }],
  creator: BRAND.publisherName,
  publisher: BRAND.publisherName,
  icons: {
    icon: "/dottnest-logo.png",
    apple: "/dottnest-logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: BRAND.productName,
    title: "DottNest — Free Laser Cutting Nesting Tool",
    description:
      "Arrange letters and irregular shapes with DottNest. Optimize material sheets, control spacing and export validated SVG, DXF and vector PDF layouts.",
  },
  twitter: {
    card: "summary_large_image",
    title: "DottNest — Free Laser Cutting Nesting Tool",
    description:
      "Arrange letters and irregular shapes with DottNest. Optimize material sheets, control spacing and export validated SVG, DXF and vector PDF layouts.",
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
      <body>{children}</body>
    </html>
  );
}
