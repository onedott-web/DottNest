"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { isPasswordValid } from "@/lib/auth/password";
import AuthLayout from "./AuthLayout";
import AuthFormHeader from "./AuthFormHeader";
import AuthInput from "./AuthInput";
import PasswordInput from "./PasswordInput";
import PasswordStrength from "./PasswordStrength";
import PasswordRequirements from "./PasswordRequirements";
import AuthSubmitButton from "./AuthSubmitButton";
import AuthFooter from "./AuthFooter";
import VerificationState from "./VerificationState";
import styles from "./AuthForm.module.css";

export default function ForgotPasswordView() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("email"); // "email" | "otp" | "done"
  const [otpCode, setOtpCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touchedConfirm, setTouchedConfirm] = useState(false);

  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
  const passwordValid = isPasswordValid(password);
  const passwordsMatch = Boolean(confirmPassword) && password === confirmPassword;
  const confirmError =
    touchedConfirm && confirmPassword && !passwordsMatch ? "Passwords do not match" : "";
  const confirmSuccess = passwordsMatch ? "Passwords match" : "";
  const canReset = cleanOtp.length === 6 && passwordValid && passwordsMatch;

  async function handleSendOtp(e) {
    e.preventDefault();
    if (loading || !email.trim()) return;
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          purpose: "PASSWORD_RESET",
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Unable to send reset code right now. Please try again.");
        return;
      }

      setOtpCode("");
      setCooldown(30);
      setStep("otp");
      setInfo(`If an account exists for ${email.trim()}, a 6-digit code has been sent.`);
    } catch {
      setError("Unable to send reset code right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (resending || cooldown > 0 || loading) return;
    setError("");
    setInfo("");
    setResending(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          purpose: "PASSWORD_RESET",
          isResend: true,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Could not resend code right now.");
        return;
      }
      setCooldown(30);
      setInfo("A fresh 6-digit code has been sent if the account exists.");
    } catch {
      setError("Could not resend code right now.");
    } finally {
      setResending(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    if (loading || !canReset) return;
    setError("");
    setInfo("");
    setTouchedConfirm(true);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: cleanOtp,
          password,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Could not update your password. Please check the code and try again.");
        return;
      }

      setStep("done");
    } catch {
      setError("Could not update your password right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <AuthLayout>
        <VerificationState
          title="Password updated"
          message="Your DottNest password has been updated. Please sign in with your new password to continue."
          backHref="/login"
          backLabel="Sign in"
          successVariant
        />
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout>
        <AuthFormHeader
          title="Reset your password"
          description={`Enter the 6-digit code sent to ${email.trim()} and choose a new password.`}
        />

        {error ? (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ flex: 1 }}>{error}</div>
            <button type="button" className={styles.alertClose} onClick={() => setError("")} aria-label="Dismiss error">
              <X size={15} />
            </button>
          </div>
        ) : null}

        {info ? (
          <div className={`${styles.alert} ${styles.alertInfo}`} role="status">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ flex: 1 }}>{info}</div>
            <button type="button" className={styles.alertClose} onClick={() => setInfo("")} aria-label="Dismiss notice">
              <X size={15} />
            </button>
          </div>
        ) : null}

        <form className={styles.form} onSubmit={handleResetSubmit}>
          <AuthInput
            id="forgot-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            label="6-digit verification code"
            placeholder="000000"
            maxLength={6}
            required
            disabled={loading}
            className={styles.otpInput}
            value={cleanOtp}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          />

          <div>
            <PasswordInput
              id="forgot-new-password"
              label="New password"
              placeholder="Create a new password"
              autoComplete="new-password"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              describedBy="forgot-password-strength forgot-password-requirements"
            />
            <PasswordStrength id="forgot-password-strength" password={password} />
            <PasswordRequirements id="forgot-password-requirements" password={password} />
          </div>

          <PasswordInput
            id="forgot-confirm-password"
            label="Confirm new password"
            placeholder="Confirm your new password"
            autoComplete="new-password"
            required
            disabled={loading}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (!touchedConfirm) setTouchedConfirm(true);
            }}
            onBlur={() => setTouchedConfirm(true)}
            error={confirmError}
            success={confirmSuccess}
          />

          <AuthSubmitButton
            label="Update password"
            loadingLabel="Updating password…"
            loading={loading}
            disabled={!canReset}
          />

          <div className={styles.otpMetaRow}>
            <button
              type="button"
              className={styles.otpTextBtn}
              onClick={handleResendOtp}
              disabled={resending || cooldown > 0 || loading}
            >
              {resending
                ? "Sending…"
                : cooldown > 0
                  ? `Resend code (${cooldown}s)`
                  : "Resend code"}
            </button>
            <button
              type="button"
              className={styles.otpTextBtn}
              onClick={() => {
                setStep("email");
                setError("");
                setInfo("");
              }}
              disabled={loading}
            >
              Use a different email
            </button>
          </div>
        </form>

        <AuthFooter promptText="Remembered your password?" linkLabel="Back to sign in" linkHref="/login" />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthFormHeader
        title="Forgot password?"
        description="Enter your email address and we'll send you a 6-digit code to reset your password."
      />

      {error ? (
        <div className={`${styles.alert} ${styles.alertError}`} role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>{error}</div>
          <button type="button" className={styles.alertClose} onClick={() => setError("")} aria-label="Dismiss error">
            <X size={15} />
          </button>
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSendOtp}>
        <AuthInput
          id="forgot-email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={loading}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <AuthSubmitButton
          label="Send reset code"
          loadingLabel="Sending code…"
          loading={loading}
          disabled={!email.trim()}
        />
      </form>

      <AuthFooter promptText="Remembered your password?" linkLabel="Back to sign in" linkHref="/login" />
    </AuthLayout>
  );
}
