"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import styles from "./AuthForm.module.css";

export default function AuthSubmitButton({
  label,
  loadingLabel,
  loading = false,
  disabled = false,
  title = undefined,
}) {
  return (
    <button
      type="submit"
      className={styles.submitBtn}
      disabled={loading || disabled}
      title={title}
    >
      {loading ? (
        <>
          <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
          <span>{loadingLabel}</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          <ArrowRight size={17} className={styles.submitArrow} aria-hidden="true" />
        </>
      )}
    </button>
  );
}
