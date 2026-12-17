"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { checkAuthRateLimit } from "@/lib/auth/clientRateLimit";
import AuthLayout from "./AuthLayout";
import AuthFormHeader from "./AuthFormHeader";
import GoogleAuthButton from "./GoogleAuthButton";
import AuthDivider from "./AuthDivider";
import AuthInput from "./AuthInput";
import PasswordInput from "./PasswordInput";
import AuthSubmitButton from "./AuthSubmitButton";
import AuthFooter from "./AuthFooter";
import styles from "./AuthForm.module.css";

const ERROR_MESSAGES = {
  account_suspended: "Your account is currently suspended. Please contact helloonedott@gmail.com for assistance.",
  oauth_cancelled: "Google sign-in was cancelled. You can try again or sign in with your email and password.",
  oauth_callback_failed: "Could not complete sign-in. Please try again.",
  missing_code: "This sign-in link has expired or was already used. Please sign in again below.",
  auth_unavailable: "Authentication service is temporarily unavailable. Please try again shortly.",
};

function friendlyLoginError(raw = "") {
  const msg = String(raw || "");
  if (/invalid login credentials/i.test(msg)) {
    return "Incorrect email or password. Please check your details and try again.";
  }
  if (/email not confirmed/i.test(msg)) {
    return "Please verify your email address before signing in. Check your inbox for the confirmation link.";
  }
  if (/too many requests|rate limit/i.test(msg)) {
    return "Too many sign-in attempts. Please wait a minute and try again.";
  }
  if (/network|fetch/i.test(msg)) {
    return "Network error while signing in. Check your connection and try again.";
  }
  return "Unable to sign in right now. Please check your email and password.";
}

export default function LoginView({ nextPath = "/workspace", initialError = "" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState(ERROR_MESSAGES[initialError] || "");
  const [info, setInfo] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);

  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") && !nextPath.includes("\\")
      ? nextPath
      : "/workspace";

  useEffect(() => {
    if (initialError && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("error")) {
        url.searchParams.delete("error");
        window.history.replaceState({}, "", url.pathname + url.search);
      }
    }
  }, [initialError]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading || oauthLoading) return;
    setError("");
    setInfo("");
    setNeedsVerify(false);
    setLoading(true);

    try {
      const limitCheck = await checkAuthRateLimit("login", email.trim());
      if (!limitCheck.allowed) {
        setError(limitCheck.message);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        if (/email not confirmed/i.test(signInError.message)) {
          setNeedsVerify(true);
        }
        setError(friendlyLoginError(signInError.message));
        return;
      }

      if (!data?.user) {
        setError("Sign-in could not be completed. Please try again.");
        return;
      }

      const syncRes = await fetch("/api/auth/sync-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logLogin: true }),
      });
      const syncJson = await syncRes.json().catch(() => ({}));
      if (!syncRes.ok || !syncJson.ok) {
        await supabase.auth.signOut().catch(() => {});
        setError(syncJson?.error?.message || "Unable to sign in with this account.");
        return;
      }

      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    if (loading || oauthLoading) return;
    setError("");
    setInfo("");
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
        setError("Could not start Google sign-in. Please try again.");
        setOauthLoading(false);
      }
    } catch {
      setError("Could not start Google sign-in. Please try again.");
      setOauthLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) return;
    setError("");
    setInfo("");
    try {
      const limitCheck = await checkAuthRateLimit("resend_verification", email.trim());
      if (!limitCheck.allowed) {
        setError(limitCheck.message);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (resendErr) {
        setError("Could not resend the verification email right now. Please try again shortly.");
      } else {
        setInfo("Verification email sent. Check your inbox and spam folder.");
      }
    } catch {
      setError("Could not resend the verification email right now.");
    }
  }

  return (
    <AuthLayout>
      <AuthFormHeader title="Welcome back" description="Sign in to your DottNest workspace." />

      {error ? (
        <div className={`${styles.alert} ${styles.alertError}`} role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <div>{error}</div>
            {needsVerify ? (
              <button type="button" className={styles.resendInline} onClick={handleResendVerification}>
                Resend verification email
              </button>
            ) : null}
          </div>
          <button type="button" className={styles.alertClose} onClick={() => setError("")} aria-label="Dismiss error">
            <X size={15} />
          </button>
        </div>
      ) : null}

      {info ? (
        <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>{info}</div>
          <button type="button" className={styles.alertClose} onClick={() => setInfo("")} aria-label="Dismiss notice">
            <X size={15} />
          </button>
        </div>
      ) : null}

      <GoogleAuthButton onClick={handleGoogleLogin} loading={oauthLoading} disabled={loading} />

      <AuthDivider label="or continue with email" />

      <form className={styles.form} onSubmit={handleSubmit}>
        <AuthInput
          id="login-email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={loading || oauthLoading}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <PasswordInput
          id="login-password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          disabled={loading || oauthLoading}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          rightLabel={
            <Link href="/forgot-password" className={styles.inlineLink}>
              Forgot password?
            </Link>
          }
        />

        <AuthSubmitButton label="Sign in" loadingLabel="Signing in…" loading={loading} disabled={oauthLoading} />
      </form>

      <AuthFooter
        promptText="Don't have an account?"
        linkLabel="Create account"
        linkHref={`/signup?next=${encodeURIComponent(safeNext)}`}
      />
    </AuthLayout>
  );
}
