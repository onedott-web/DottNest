import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, MoveUpRight } from "lucide-react";
import { BRAND } from "@/config/brand";
import styles from "./AuthLayout.module.css";

export default function AuthVisualPanel({ variant }) {
  const signup = variant === "signup";
  return (
    <aside className={styles.visualPanel} aria-label="Your DottNest creative studio">
      <div className={styles.visualTop}>
        <Link href="/" aria-label="DottNest home" className={styles.brandLink}>
          <Image src="/dottnest-wordmark.png" alt="DottNest" width={152} height={22} priority className={styles.brandLogo} />
        </Link>
      </div>
      <div className={styles.copyBlock}>
        <div className={styles.eyebrow}><span /> A BETTER FIT FOR YOUR IDEAS</div>
        <h2 className={styles.headline}>{signup ? "Make room" : "Great things"}<br />{signup ? "for " : "take "}<span>{signup ? "possibility." : "shape here."}</span></h2>
        <p className={styles.supporting}>From the first shape to the final cut.<br />Less wasted material. More of what you love making.</p>
      </div>
      <div className={styles.artwork}>
        <Image src="/editorial/hero-craft.jpg" alt="Precisely cut orange and charcoal letters and geometric parts, arranged on a work surface" fill sizes="(max-width: 850px) 1px, 50vw" priority className={styles.craftImage} />
        <div className={styles.artworkLabel}><span className={styles.labelIcon}><MoveUpRight size={18} aria-hidden="true" /></span><span>Every shape has potential.<small>Give yours the perfect place.</small></span></div>
      </div>
      <div className={styles.visualBottom}>
        <div className={styles.featureRow}><span><Check size={13} aria-hidden="true" /> Free to use</span><span><Check size={13} aria-hidden="true" /> Files stay local</span><span><Check size={13} aria-hidden="true" /> No installs</span></div>
        <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer" className={styles.attribution}>A product by <strong>OneDott</strong><ArrowUpRight size={12} aria-hidden="true" /></a>
      </div>
    </aside>
  );
}
