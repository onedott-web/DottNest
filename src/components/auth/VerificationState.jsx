"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail, RefreshCw } from "lucide-react";
import styles from "./AuthForm.module.css";

export default function VerificationState({
  title = "Check your inbox",
  message,
  email = "",
  onResend = null,
  backHref = "/login",
  backLabel = "Back to sign in",
  successVariant = false,
}) {
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusErr, setStatusErr] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleResend() {
    if (!onResend || cooldown > 0 || resending) return;
    setResending(true);
    setStatusMsg("");
    setStatusErr("");
    try {
      await onResend();
      setStatusMsg("A fresh email has been sent.");
      setCooldown(30);
    } catch (err) {
      setStatusErr(err?.message || "Could not resend right now. Please try again in a moment.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className={styles.verifyBox}>
      <div className={styles.verifyIcon} aria-hidden="true">
        {successVariant ? <CheckCircle2 size={26} /> : <Mail size={26} />}
      </div>
      <h1 className={styles.verifyTitle}>{title}</h1>
      <p className={styles.verifyText}>
        {message}{" "}
        {email ? <span className={styles.verifyEmail}>{email}</span> : null}
      </p>

      {statusMsg ? (
        <div className={`${styles.alert} ${styles.alertSuccess}`} role="status" style={{ marginBottom: 0 }}>
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {statusErr ? (
        <div className={`${styles.alert} ${styles.alertError}`} role="alert" style={{ marginBottom: 0 }}>
          <span>{statusErr}</span>
        </div>
      ) : null}

      <div className={styles.verifyActions}>
        {onResend ? (
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleResend}
            disabled={resending || cooldown > 0}
          >
            {resending ? (
              <>
                <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
                <span>Sending…</span>
              </>
            ) : (
              <>
                <RefreshCw size={16} aria-hidden="true" />
                <span>{cooldown > 0 ? `Resend email (${cooldown}s)` : "Resend email"}</span>
              </>
            )}
          </button>
        ) : null}

        <Link href={backHref} className={styles.secondaryBtn}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      </div>
    </div>
  );
}
