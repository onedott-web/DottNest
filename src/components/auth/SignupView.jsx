"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isPasswordValid } from "@/lib/auth/password";
import AuthLayout from "./AuthLayout";
import AuthFormHeader from "./AuthFormHeader";
import GoogleAuthButton from "./GoogleAuthButton";
import AuthDivider from "./AuthDivider";
import AuthInput from "./AuthInput";
import PasswordInput from "./PasswordInput";
import PasswordStrength from "./PasswordStrength";
import PasswordRequirements from "./PasswordRequirements";
import AuthSubmitButton from "./AuthSubmitButton";
import AuthFooter from "./AuthFooter";
import VerificationState from "./VerificationState";
import styles from "./AuthForm.module.css";

export default function SignupView({ nextPath = "/workspace" }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touchedConfirm, setTouchedConfirm] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [step, setStep] = useState("form"); // "form" | "otp"
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") && !nextPath.includes("\\")
      ? nextPath
      : "/workspace";

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const passwordValid = isPasswordValid(password);
  const passwordsMatch = Boolean(confirmPassword) && password === confirmPassword;
  const confirmError =
    touchedConfirm && confirmPassword && !passwordsMatch ? "Passwords do not match" : "";
  const confirmSuccess = passwordsMatch ? "Passwords match" : "";
  const canSubmit = Boolean(
    fullName.trim() && email.trim() && passwordValid && passwordsMatch && acceptTerms,
  );
  const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading || oauthLoading) return;
    setError("");
    setInfo("");
    setTouchedConfirm(true);

    if (!passwordValid || !passwordsMatch || !acceptTerms) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          purpose: "SIGNUP",
          password,
          acceptTerms,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Unable to send verification code right now. Please try again.");
        return;
      }

      setOtpCode("");
      setCooldown(30);
      setStep("otp");
      setInfo(`We sent a 6-digit verification code to ${email.trim()}.`);
    } catch {
      setError("Unable to create your account right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (loading || cleanOtp.length !== 6) return;
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/verify-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          fullName: fullName.trim(),
          password,
          code: cleanOtp,
          acceptTerms,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Invalid or expired verification code.");
        return;
      }

      setStep("verified");
    } catch {
      setError("Could not verify your code right now. Please try again.");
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
          purpose: "SIGNUP",
          isResend: true,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Could not resend verification code right now.");
        return;
      }
      setCooldown(30);
      setInfo("A fresh 6-digit code has been sent to your email.");
    } catch {
      setError("Could not resend verification code right now.");
    } finally {
      setResending(false);
    }
  }

  async function handleGoogleSignup() {
    if (loading || oauthLoading) return;
    setError("");
    setOauthLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) {
        setError("Could not start Google sign-up. Please try again.");
        setOauthLoading(false);
      }
    } catch {
      setError("Could not start Google sign-up. Please try again.");
      setOauthLoading(false);
    }
  }

  if (step === "verified") {
    return (
      <AuthLayout variant="signup">
        <VerificationState
          title="Account verified"
          message="Your DottNest account has been created and verified. Please sign in to open your workspace."
          backHref={`/login?next=${encodeURIComponent(safeNext)}`}
          backLabel="Sign in"
          successVariant
        />
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout variant="signup">
        <AuthFormHeader
          title="Verify your email"
          description={`Enter the 6-digit code sent to ${email.trim()}.`}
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

        <form className={styles.form} onSubmit={handleVerifyOtp}>
          <AuthInput
            id="signup-otp"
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

          <AuthSubmitButton
            label="Verify & create account"
            loadingLabel="Verifying code…"
            loading={loading}
            disabled={cleanOtp.length !== 6}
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
                setStep("form");
                setError("");
                setInfo("");
              }}
              disabled={loading}
            >
              Change email
            </button>
          </div>
        </form>

        <AuthFooter
          promptText="Already have an account?"
          linkLabel="Sign in"
          linkHref={`/login?next=${encodeURIComponent(safeNext)}`}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="signup">
      <AuthFormHeader
        title="Create your account"
        description="Start nesting your first sheet for free."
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

      <GoogleAuthButton
        onClick={handleGoogleSignup}
        loading={oauthLoading}
        disabled={loading}
      />

      <AuthDivider label="or sign up with email" />

      <form className={styles.form} onSubmit={handleSubmit}>
        <AuthInput
          id="signup-name"
          type="text"
          label="Full name"
          placeholder="Your full name"
          autoComplete="name"
          required
          disabled={loading || oauthLoading}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

        <AuthInput
          id="signup-email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={loading || oauthLoading}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div>
          <PasswordInput
            id="signup-password"
            label="Password"
            placeholder="Create a password"
            autoComplete="new-password"
            required
            disabled={loading || oauthLoading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            describedBy="signup-password-strength signup-password-requirements"
          />
          <PasswordStrength id="signup-password-strength" password={password} />
          <PasswordRequirements id="signup-password-requirements" password={password} />
        </div>

        <PasswordInput
          id="signup-confirm"
          label="Confirm password"
          placeholder="Confirm your password"
          autoComplete="new-password"
          required
          disabled={loading || oauthLoading}
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (!touchedConfirm) setTouchedConfirm(true);
          }}
          onBlur={() => setTouchedConfirm(true)}
          error={confirmError}
          success={confirmSuccess}
        />

        <label className={styles.termsCheckRow} htmlFor="signup-accept-terms">
          <input
            id="signup-accept-terms"
            type="checkbox"
            className={styles.termsCheckbox}
            checked={acceptTerms}
            disabled={loading || oauthLoading}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            required
          />
          <span className={styles.termsCheckLabel}>
            I agree to the{" "}
            <Link href="/terms" className={styles.legalLink} target="_blank" rel="noopener noreferrer">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className={styles.legalLink} target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <AuthSubmitButton
          label="Create account"
          loadingLabel="Sending verification code…"
          loading={loading}
          disabled={oauthLoading || !canSubmit}
          title={!canSubmit ? "Complete all fields, password requirements, and accept the Terms to continue" : undefined}
        />
      </form>

      <AuthFooter
        promptText="Already have an account?"
        linkLabel="Sign in"
        linkHref={`/login?next=${encodeURIComponent(safeNext)}`}
      />
    </AuthLayout>
  );
}
