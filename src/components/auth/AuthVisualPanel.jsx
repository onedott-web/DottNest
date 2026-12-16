"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BRAND } from "@/config/brand";
import NestingCanvas from "./NestingCanvas";
import styles from "./AuthLayout.module.css";

export default function AuthVisualPanel() {
  return (
    <aside className={styles.visualPanel} aria-label="DottNest Interactive Nesting Preview">
      <div className={styles.visualTop}>
        <Link href="/" className={styles.brandLink} aria-label="DottNest Home">
          <Image
            src="/dottnest-wordmark.png"
            alt="DottNest"
            width={165}
            height={23}
            priority
            className={styles.brandLogo}
          />
        </Link>
      </div>

      <div className={styles.visualCenter}>
        <div className={styles.canvasWrap}>
          <NestingCanvas />
        </div>

        <div className={styles.copyBlock}>
          <h2 className={styles.headline}>
            Every shape.
            <br />
            <span className={styles.headlineAccent}>Perfectly placed.</span>
          </h2>
          <p className={styles.supporting}>
            Arrange your parts smarter and make the most of every sheet.
          </p>
        </div>
      </div>

      <div className={styles.visualBottom}>
        <a
          href={BRAND.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.attribution}
        >
          <span>Made by</span>
          <Image
            src="/onedott-logo.png"
            alt={BRAND.publisherName}
            width={72}
            height={18}
            className={styles.onedottLogo}
          />
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
}
