import "./globals.css";
import "./workspace/workspace.css";

export const metadata = {
  title: "DottNest — Precision in Every Placement",
  description: "An offline-first vector nesting workspace by OneDott.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
