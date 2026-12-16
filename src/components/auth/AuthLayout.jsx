"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AuthVisualPanel from "./AuthVisualPanel";
import styles from "./AuthLayout.module.css";

export default function AuthLayout({ children }) {
  return (
    <div className={styles.shell}>
      <AuthVisualPanel />

      <main className={styles.formPanel}>
        <header className={styles.mobileHeader}>
          <Link href="/" className={styles.mobileLogoLink} aria-label="DottNest Home">
            <Image
              src="/dottnest-wordmark.png"
              alt="DottNest"
              width={134}
              height={19}
              priority
              className={styles.mobileLogo}
            />
          </Link>

          <Link href="/" className={styles.backLink}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </header>

        <div className={styles.formCenter}>
          <div style={{ width: "100%", maxWidth: 440 }}>
            <div className={styles.tabletStrip} aria-hidden="true">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span className={styles.tabletStripDot} />
                <span>True-shape SVG &amp; DXF laser nesting</span>
              </span>
              <span style={{ fontFamily: "var(--font-geist-mono), monospace", fontSize: 11 }}>2:1 SHEET</span>
            </div>
            <div className={styles.formContainer}>{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
