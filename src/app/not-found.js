import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "Page Not Found — DottNest",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="dn-page dn-notfound">
      <Link href="/" className="dn-brand">
        <Image src="/dottnest-logo.png" alt="DottNest" width={32} height={32} />
        <span>
          Dott<em>Nest</em>
        </span>
      </Link>
      <span className="dn-eyebrow">ERROR · 404</span>
      <h1>
        This page isn&rsquo;t
        <br />
        <em>on the sheet.</em>
      </h1>
      <p>The address may have moved, or it may not exist.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        <Link className="dn-btn dn-btn-primary" href="/">
          Go home <ArrowRight size={16} />
        </Link>
        <Link className="dn-btn dn-btn-secondary" href="/workspace">
          Open workspace
        </Link>
      </div>
    </main>
  );
}
