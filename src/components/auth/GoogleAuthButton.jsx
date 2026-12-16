"use client";

import Image from "next/image";
import { Loader2 } from "lucide-react";
import styles from "./AuthForm.module.css";

export default function GoogleAuthButton({ onClick, loading = false, disabled = false }) {
  return (
    <button
      type="button"
      className={styles.googleBtn}
      onClick={onClick}
      disabled={loading || disabled}
    >
      {loading ? (
        <>
          <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
          <span>Connecting to Google…</span>
        </>
      ) : (
        <>
          <Image src="/google-g.svg" alt="" width={20} height={20} aria-hidden="true" />
          <span>Continue with Google</span>
        </>
      )}
    </button>
  );
}
