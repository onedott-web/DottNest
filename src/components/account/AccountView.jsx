"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isPasswordValid } from "@/lib/auth/password";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import ConfirmLogoutModal from "@/components/shared/ConfirmLogoutModal";
import PasswordInput from "@/components/auth/PasswordInput";
import PasswordStrength from "@/components/auth/PasswordStrength";
import PasswordRequirements from "@/components/auth/PasswordRequirements";

export default function AccountView({ profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile?.fullName || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  // Email OTP password reset state ("idle" | "otp" | "done")
  const [resetStep, setResetStep] = useState("idle");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touchedConfirm, setTouchedConfirm] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resetLoading, setResetLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resetInfo, setResetInfo] = useState("");
  const [resetErr, setResetErr] = useState("");

  // Logout confirmation modal state
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Soft-delete modal state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteCode, setDeleteCode] = useState("");
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState("");

  const isEmailUser = profile?.authProvider === "email";
  const userEmail = profile?.email || "";
  const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
  const passwordValid = isPasswordValid(newPassword);
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;
  const confirmError =
    touchedConfirm && confirmPassword && !passwordsMatch ? "Passwords do not match" : "";
  const confirmSuccess = passwordsMatch ? "Passwords match" : "";
  const canSubmitReset = cleanOtp.length === 6 && passwordValid && passwordsMatch;

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function openDeactivateModal() {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setDeleteCode(code);
    setDeleteInput("");
    setDeleteErr("");
    setDeleteOpen(true);
  }

  function resetOtpForm() {
    setResetStep("idle");
    setOtpCode("");
    setNewPassword("");
    setConfirmPassword("");
    setTouchedConfirm(false);
    setResetInfo("");
    setResetErr("");
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut().catch(() => {});
      setLogoutOpen(false);
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (savingProfile) return;
    setProfileMsg("");
    setProfileErr("");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: fullName.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setProfileErr(json?.error?.message || "Could not update profile.");
        return;
      }
      setProfileMsg("Profile updated.");
      router.refresh();
    } catch {
      setProfileErr("Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStartResetOtp() {
    if (resetLoading || !userEmail) return;
    setResetErr("");
    setResetInfo("");
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          purpose: "PASSWORD_RESET",
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setResetErr(json?.error?.message || "Unable to send reset code right now. Please try again.");
        return;
      }
      setOtpCode("");
      setNewPassword("");
      setConfirmPassword("");
      setTouchedConfirm(false);
      setCooldown(30);
      setResetStep("otp");
      setResetInfo(`A 6-digit verification code has been sent to ${userEmail}.`);
    } catch {
      setResetErr("Unable to send reset code right now. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  async function handleResendOtp() {
    if (resending || cooldown > 0 || resetLoading || !userEmail) return;
    setResetErr("");
    setResetInfo("");
    setResending(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          purpose: "PASSWORD_RESET",
          isResend: true,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setResetErr(json?.error?.message || "Could not resend code right now.");
        return;
      }
      setCooldown(30);
      setResetInfo("A fresh 6-digit code has been sent to your email.");
    } catch {
      setResetErr("Could not resend code right now.");
    } finally {
      setResending(false);
    }
  }

  async function handleConfirmReset(e) {
    e.preventDefault();
    if (resetLoading || !canSubmitReset) return;
    setResetErr("");
    setResetInfo("");
    setTouchedConfirm(true);
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/otp/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          code: cleanOtp,
          password: newPassword,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setResetErr(json?.error?.message || "Could not update your password. Check the code and try again.");
        return;
      }
      setOtpCode("");
      setNewPassword("");
      setConfirmPassword("");
      setTouchedConfirm(false);
      setResetStep("done");
    } catch {
      setResetErr("Could not update your password right now. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  async function handleSoftDelete(e) {
    e.preventDefault();
    if (deleting || deleteInput.trim() !== deleteCode) return;
    setDeleteErr("");
    setDeleting(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setDeleteErr(json?.error?.message || "Could not deactivate account.");
        return;
      }
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut().catch(() => {});
      router.replace("/login");
      router.refresh();
    } catch {
      setDeleteErr("Could not deactivate account.");
    } finally {
      setDeleting(false);
    }
  }

  const displayName = (profile?.fullName || "").trim() || userEmail.split("@")[0] || "Account";
  const initials = (profile?.fullName || userEmail || "DN")
    .trim()
    .split(/[\s.@_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "DN";

  return (
    <main className="dn-page bg-[#FAFAF8] text-[#101217]">
      <PublicHeader activeRoute="/account" />

      {/* Minimal Architectural Header */}
      <section className="relative overflow-hidden border-b border-[#E5E7EB] bg-[#FAFAF8] py-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#D1D5DB_1px,transparent_1px)] [background-size:24px_24px] opacity-35"
        />
        <div className="dn-wrap relative z-10 flex max-w-5xl flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#20242C]/60 transition hover:text-[#101217]"
            >
              <ArrowLeft size={13} /> Back to workspace
            </Link>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">
              Account Settings
            </h1>
          </div>

          <Link
            href="/workspace"
            className="inline-flex h-10 w-fit items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-bold !text-[#101217] shadow-xs transition hover:border-[#101217]/30"
          >
            Open workspace <ArrowUpRight size={14} className="text-[#FB6107]" />
          </Link>
        </div>
      </section>

      {/* Main 2-Column Account Shell */}
      <section className="py-10 sm:py-12">
        <div className="dn-wrap grid max-w-5xl items-start gap-6 lg:grid-cols-[280px_1fr] lg:gap-8">
          {/* Left Sticky Identity Rail */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#101217] font-mono text-xl font-extrabold tracking-tight text-white shadow-sm ring-4 ring-[#FAFAF8]">
                  {initials}
                </div>
                <div className="mt-3.5 text-base font-extrabold text-[#101217]">{displayName}</div>
                <div className="mt-0.5 max-w-full truncate text-xs text-[#20242C]/65">{userEmail}</div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-3 py-1 text-[11px] font-semibold text-[#101217]">
                  <ShieldCheck size={13} className="text-emerald-600" />
                  {isEmailUser ? "Email & Password" : "Google OAuth"}
                </span>
              </div>

              <div className="mt-6 space-y-1 border-t border-[#E5E7EB] pt-4 text-xs font-semibold">
                <a
                  href="#profile"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#20242C]/80 transition hover:bg-[#FAFAF8] hover:text-[#101217]"
                >
                  <User size={14} className="text-[#FB6107]" /> Profile details
                </a>
                <a
                  href="#security"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#20242C]/80 transition hover:bg-[#FAFAF8] hover:text-[#101217]"
                >
                  <KeyRound size={14} className="text-[#5271FF]" /> Security &amp; password
                </a>
                <a
                  href="#session"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#20242C]/80 transition hover:bg-[#FAFAF8] hover:text-[#101217]"
                >
                  <LogOut size={14} className="text-[#20242C]/60" /> Session
                </a>
                <a
                  href="#danger"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-red-700/85 transition hover:bg-red-50 hover:text-red-700"
                >
                  <ShieldAlert size={14} /> Deactivate
                </a>
              </div>

              <div className="mt-4 border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  onClick={() => setLogoutOpen(true)}
                  disabled={signingOut}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-4 text-xs font-bold text-[#101217] transition hover:border-[#101217]/30 hover:bg-white disabled:opacity-60"
                >
                  <LogOut size={14} />
                  {signingOut ? "Logging out…" : "Log out"}
                </button>
              </div>
            </div>
          </aside>

          {/* Right Settings Column */}
          <div className="space-y-5">
            {/* 1. Profile Card */}
            <form
              id="profile"
              onSubmit={handleSaveProfile}
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-7"
            >
              <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FB6107]/10 text-[#FB6107]">
                  <User size={17} />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#101217]">Profile</h2>
                  <p className="text-xs text-[#20242C]/65">Update your display name shown across DottNest.</p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#20242C]/60">
                    Full name
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#101217] outline-none transition focus:border-[#FB6107] focus:ring-2 focus:ring-[#FB6107]/15"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#20242C]/60">
                    Email address
                  </span>
                  <div className="flex h-11 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] px-3.5 text-sm text-[#20242C]/80">
                    <Mail size={14} className="shrink-0 text-[#20242C]/45" />
                    <span className="truncate font-medium">{userEmail}</span>
                  </div>
                </div>
              </div>

              {profileMsg && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={15} className="shrink-0" /> {profileMsg}
                </div>
              )}
              {profileErr && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  <AlertCircle size={15} className="shrink-0" /> {profileErr}
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#FB6107] px-5 text-xs font-bold !text-white shadow-xs transition hover:bg-[#e55604] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProfile ? "Saving…" : "Save profile"}
                </button>
              </div>
            </form>

            {/* 2. Security / Reset Password via Email OTP */}
            <div
              id="security"
              className="scroll-mt-24 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-7"
            >
              <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#101217] text-white">
                  <KeyRound size={17} />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#101217]">Security &amp; Password</h2>
                  <p className="text-xs text-[#20242C]/65">
                    {isEmailUser
                      ? "Verified via a 6-digit one-time code sent to your email."
                      : "Authentication is managed by your Google account."}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                {!isEmailUser ? (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] p-4 text-sm leading-relaxed text-[#20242C]/80">
                    You signed in with <strong className="text-[#101217]">Google OAuth</strong>. Manage your password
                    and two-step verification directly from your Google account settings.
                  </div>
                ) : resetStep === "done" ? (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                      <div>
                        <div className="font-bold">Password updated</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-emerald-700">
                          Your DottNest password has been reset successfully via email OTP. Use your new password the
                          next time you sign in.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={resetOtpForm}
                      className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-5 text-xs font-semibold text-[#101217] transition hover:border-[#101217]/30"
                    >
                      Done
                    </button>
                  </div>
                ) : resetStep === "otp" ? (
                  <form onSubmit={handleConfirmReset} className="space-y-4">
                    {resetErr && (
                      <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700" role="alert">
                        <AlertCircle size={15} className="mt-0.5 shrink-0" />
                        <span className="flex-1">{resetErr}</span>
                        <button type="button" onClick={() => setResetErr("")} aria-label="Dismiss error" className="cursor-pointer opacity-70 hover:opacity-100">
                          <X size={14} />
                        </button>
                      </div>
                    )}
                    {resetInfo && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#5271FF]/25 bg-[#5271FF]/10 px-3.5 py-2.5 text-xs font-medium text-[#101217]" role="status">
                        <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#5271FF]" />
                        <span className="flex-1">{resetInfo}</span>
                      </div>
                    )}

                    <label className="block space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#20242C]/60">
                        6-digit verification code
                      </span>
                      <input
                        id="account-reset-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        disabled={resetLoading}
                        placeholder="000000"
                        value={cleanOtp}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] px-4 text-center font-mono text-lg font-bold tracking-[0.35em] text-[#101217] outline-none transition focus:border-[#FB6107] focus:bg-white focus:ring-2 focus:ring-[#FB6107]/15"
                      />
                    </label>

                    <div>
                      <PasswordInput
                        id="account-new-password"
                        label="New password"
                        placeholder="Create a new password"
                        autoComplete="new-password"
                        required
                        disabled={resetLoading}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        describedBy="account-pw-strength account-pw-reqs"
                      />
                      <PasswordStrength id="account-pw-strength" password={newPassword} />
                      <PasswordRequirements id="account-pw-reqs" password={newPassword} />
                    </div>

                    <PasswordInput
                      id="account-confirm-password"
                      label="Confirm new password"
                      placeholder="Confirm your new password"
                      autoComplete="new-password"
                      required
                      disabled={resetLoading}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (!touchedConfirm) setTouchedConfirm(true);
                      }}
                      onBlur={() => setTouchedConfirm(true)}
                      error={confirmError}
                      success={confirmSuccess}
                    />

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={resetLoading || !canSubmitReset}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#FB6107] px-5 text-xs font-bold !text-white shadow-xs transition hover:bg-[#e55604] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {resetLoading ? "Updating password…" : "Update password"}
                      </button>
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resending || cooldown > 0 || resetLoading}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#101217] transition hover:border-[#101217]/30 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        {resending
                          ? "Sending…"
                          : cooldown > 0
                            ? `Resend (${cooldown}s)`
                            : "Resend code"}
                      </button>
                      <button
                        type="button"
                        onClick={resetOtpForm}
                        disabled={resetLoading}
                        className="ml-auto cursor-pointer text-xs font-semibold text-[#20242C]/65 transition hover:text-[#101217]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] p-4 sm:flex-row sm:items-center">
                    <div className="text-sm leading-relaxed text-[#20242C]/80">
                      Send a 6-digit reset code to{" "}
                      <strong className="font-semibold text-[#101217] break-all">{userEmail}</strong> to choose a new
                      password.
                    </div>
                    <button
                      type="button"
                      onClick={handleStartResetOtp}
                      disabled={resetLoading}
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#101217] px-5 text-xs font-bold !text-white shadow-xs transition hover:bg-[#20242C] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <KeyRound size={14} />
                      {resetLoading ? "Sending code…" : "Reset password"}
                    </button>
                  </div>
                )}

                {resetStep === "idle" && resetErr && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700" role="alert">
                    <AlertCircle size={15} className="shrink-0" /> {resetErr}
                  </div>
                )}
              </div>
            </div>

            {/* 3. Session Card */}
            <div
              id="session"
              className="scroll-mt-24 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-7"
            >
              <div>
                <h2 className="text-base font-extrabold text-[#101217]">Current Session</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#20242C]/70">
                  Sign out of DottNest on this browser. Local project autosaves in this browser are preserved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogoutOpen(true)}
                disabled={signingOut}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-5 text-xs font-bold text-[#101217] transition hover:border-[#101217]/30 hover:bg-white disabled:opacity-60"
              >
                <LogOut size={14} />
                {signingOut ? "Logging out…" : "Log out"}
              </button>
            </div>

            {/* 4. Danger Zone */}
            <div
              id="danger"
              className="scroll-mt-24 flex flex-col items-start justify-between gap-4 rounded-3xl border border-red-200 bg-red-50/75 p-6 sm:flex-row sm:items-center sm:p-7"
            >
              <div className="max-w-lg">
                <div className="inline-flex items-center gap-2 text-sm font-extrabold text-red-700">
                  <ShieldAlert size={17} />
                  <span>Deactivate Account</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-red-900/80">
                  Deactivating signs you out and disables access while keeping your records safely archived.
                </p>
              </div>
              <button
                type="button"
                onClick={openDeactivateModal}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-red-300 bg-white px-5 text-xs font-bold text-red-700 shadow-xs transition hover:border-red-500 hover:bg-red-50"
              >
                <Trash2 size={14} /> Deactivate account
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Logout Confirmation Modal */}
      <ConfirmLogoutModal
        open={logoutOpen}
        loading={signingOut}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleSignOut}
      />

      {/* Deactivate Confirmation Popup with Random 4-Digit Code */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-[1350] flex items-center justify-center bg-[#101217]/50 p-4 backdrop-blur-xs"
          onClick={() => !deleting && setDeleteOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm account deactivation"
        >
          <div
            className="w-full max-w-[420px] rounded-3xl border border-[#E5E7EB] bg-white p-6 text-[#101217] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-base font-extrabold text-red-700">
                <ShieldAlert size={18} />
                <span>Deactivate account?</span>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setDeleteOpen(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#20242C] transition hover:bg-[#FAFAF8]"
              >
                <X size={15} />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#20242C]/80">
              Enter the 4-digit confirmation number below to deactivate your account:
            </p>

            <div className="my-4 rounded-2xl border border-red-200 bg-red-50 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.28em] text-red-800">
              {deleteCode}
            </div>

            <form onSubmit={handleSoftDelete} className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={deleteInput}
                onChange={(e) => setDeleteInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder={`Type ${deleteCode}`}
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] px-3 text-center font-mono text-base font-bold tracking-[0.25em] text-[#101217] outline-none focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-500/15"
              />
              {deleteErr && <div className="text-xs font-semibold text-red-700">{deleteErr}</div>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleting}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white px-5 text-xs font-semibold text-[#101217] transition hover:bg-[#FAFAF8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || deleteInput.trim() !== deleteCode}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-red-600 px-5 text-xs font-bold !text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? "Deactivating…" : "Deactivate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PublicFooter />
    </main>
  );
}
