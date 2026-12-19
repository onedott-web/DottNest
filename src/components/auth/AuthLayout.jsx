import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Fingerprint, LockKeyhole } from "lucide-react";
import AuthVisualPanel from "./AuthVisualPanel";
import styles from "./AuthLayout.module.css";

export default function AuthLayout({ children, variant = "login" }) {
  return (
    <div className={styles.shell}>
      <AuthVisualPanel variant={variant} />
      <main className={styles.formPanel}>
        <header className={styles.header}>
          <Link href="/" className={styles.mobileBrand} aria-label="DottNest home">
            <Image src="/dottnest-wordmark.png" alt="DottNest" width={138} height={20} className={styles.brandLogo} />
          </Link>
          <Link href="/" className={styles.backLink}><ArrowLeft size={15} aria-hidden="true" /> Back to home</Link>
          <Link href="/help" className={styles.helpLink}>Need a hand? <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </header>
        <div className={styles.formCenter}>
          <div className={styles.formContainer}>
            <div className={styles.formIcon}><Fingerprint size={25} strokeWidth={1.5} aria-hidden="true" /></div>
            {children}
          </div>
        </div>
        <footer className={styles.footer}>
          <span><LockKeyhole size={12} aria-hidden="true" /> A private space for your next big idea.</span>
          <div><Link href="/privacy">Privacy</Link><span aria-hidden="true">&middot;</span><Link href="/terms">Terms</Link></div>
        </footer>
      </main>
    </div>
  );
}
