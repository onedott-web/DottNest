"use client";

import { useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { checkAuthRateLimit } from "@/lib/auth/clientRateLimit";
import { isPasswordValid } from "@/lib/auth/password";
import AuthLayout from "./AuthLayout";
import AuthFormHeader from "./AuthFormHeader";
import PasswordInput from "./PasswordInput";
import PasswordStrength from "./PasswordStrength";
import PasswordRequirements from "./PasswordRequirements";
import AuthSubmitButton from "./AuthSubmitButton";
import AuthFooter from "./AuthFooter";
import VerificationState from "./VerificationState";
import styles from "./AuthForm.module.css";

export default function ResetPasswordView() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touchedConfirm, setTouchedConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(false);

  const passwordValid = isPasswordValid(password);
  const passwordsMatch = Boolean(confirmPassword) && password === confirmPassword;
  const confirmError =
    touchedConfirm && confirmPassword && !passwordsMatch ? "Passwords do not match" : "";
  const confirmSuccess = passwordsMatch ? "Passwords match" : "";
  const canSubmit = passwordValid && passwordsMatch;

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setTouchedConfirm(true);
    if (!canSubmit) return;

    setLoading(true);
    try {
      const limitCheck = await checkAuthRateLimit("reset_password");
      if (!limitCheck.allowed) {
        setError(limitCheck.message);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        if (/session|expired|token/i.test(updateErr.message)) {
          setError("This reset link has expired or is invalid. Please request a new password reset.");
        } else if (/different/i.test(updateErr.message)) {
          setError("Please choose a new password that differs from your previous one.");
        } else {
          setError("Could not update your password right now. Please try again.");
        }
        return;
      }
      await supabase.auth.signOut().catch(() => {});
      setUpdated(true);
    } catch {
      setError("Could not update your password right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (updated) {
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

  return (
    <AuthLayout>
      <AuthFormHeader
        title="Set a new password"
        description="Choose a strong password to protect your DottNest account."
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

      <form className={styles.form} onSubmit={handleSubmit}>
        <div>
          <PasswordInput
            id="reset-password"
            label="New password"
            placeholder="Create a new password"
            autoComplete="new-password"
            required
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            describedBy="reset-password-strength reset-password-requirements"
          />
          <PasswordStrength id="reset-password-strength" password={password} />
          <PasswordRequirements id="reset-password-requirements" password={password} />
        </div>

        <PasswordInput
          id="reset-confirm"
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
          disabled={!canSubmit}
          title={!canSubmit ? "Meet all password requirements to continue" : undefined}
        />
      </form>

      <AuthFooter promptText="Need a new reset link?" linkLabel="Forgot password" linkHref="/forgot-password" />
    </AuthLayout>
  );
}
