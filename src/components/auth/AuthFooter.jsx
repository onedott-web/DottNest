import Link from "next/link";
import styles from "./AuthForm.module.css";

export default function AuthFooter({ promptText, linkLabel, linkHref, showLegal = false }) {
  return (
    <div className={styles.footer}>
      <div>
        {promptText}{" "}
        <Link href={linkHref} className={styles.footerLink}>
          {linkLabel}
        </Link>
      </div>
      {showLegal ? (
        <p className={styles.legalNote}>
          By creating an account, you agree to our <Link href="/terms">Terms</Link> and{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      ) : null}
    </div>
  );
}
