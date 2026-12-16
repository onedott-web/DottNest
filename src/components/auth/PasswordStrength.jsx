"use client";

import { evaluatePasswordStrength } from "@/lib/auth/password";
import styles from "./AuthForm.module.css";

export default function PasswordStrength({ password = "", id = "password-strength" }) {
  const { score, label, tone } = evaluatePasswordStrength(password);

  const segmentClass =
    tone === "weak"
      ? styles.strengthWeak
      : tone === "fair"
        ? styles.strengthFair
        : tone === "good"
          ? styles.strengthGood
          : tone === "strong"
            ? styles.strengthStrong
            : "";

  const labelClass =
    tone === "weak"
      ? styles.labelWeak
      : tone === "fair"
        ? styles.labelFair
        : tone === "good"
          ? styles.labelGood
          : tone === "strong"
            ? styles.labelStrong
            : "";

  return (
    <div id={id} className={styles.strengthWrap} aria-live="polite">
      <div className={styles.strengthHeader}>
        <div className={styles.strengthBars} role="progressbar" aria-valuemin={0} aria-valuemax={4} aria-valuenow={score} aria-label="Password strength">
          {[1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={`${styles.strengthSegment} ${score >= idx ? segmentClass : ""}`}
            />
          ))}
        </div>
        <span className={`${styles.strengthLabel} ${labelClass}`}>
          {label || ""}
        </span>
      </div>
    </div>
  );
}
