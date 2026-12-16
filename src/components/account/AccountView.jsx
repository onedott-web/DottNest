"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound, ShieldAlert, Trash2, User, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isPasswordValid } from "@/lib/auth/password";
import { PublicFooter, PublicHeader } from "@/components/shared/PublicChrome";
import PasswordInput from "@/components/auth/PasswordInput";
import PasswordStrength from "@/components/auth/PasswordStrength";
import PasswordRequirements from "@/components/auth/PasswordRequirements";

export default function AccountView({ profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile?.fullName || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteCode, setDeleteCode] = useState("");
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState("");

  const isEmailUser = profile?.authProvider === "email";
  const passwordValid = isPasswordValid(newPassword);
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;

  function openDeactivateModal() {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setDeleteCode(code);
    setDeleteInput("");
    setDeleteErr("");
    setDeleteOpen(true);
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

  async function handleChangePassword(e) {
    e.preventDefault();
    if (savingPassword || !passwordValid || !passwordsMatch) return;
    setPasswordMsg("");
    setPasswordErr("");
    setSavingPassword(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPasswordErr(error.message || "Could not update password.");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg("Password updated successfully.");
    } catch {
      setPasswordErr("Could not update password.");
    } finally {
      setSavingPassword(false);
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

  return (
    <main className="dn-page">
      <PublicHeader activeRoute="/account" />
      <div className="dn-wrap" style={{ maxWidth: 920, padding: "48px 0 76px" }}>
        <span className="dn-eyebrow">ACCOUNT &amp; SECURITY</span>
        <h1 style={{ margin: "10px 0 8px", fontSize: "clamp(30px, 4vw, 40px)", color: "#252422" }}>
          Account Settings
        </h1>
        <p style={{ margin: "0 0 28px", fontSize: 15.5, color: "#403D39" }}>
          Manage your DottNest profile, password, and account status.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 20,
            alignItems: "start",
          }}
        >
          {/* Profile Card */}
          <form
            onSubmit={handleSaveProfile}
            style={{
              background: "#FFFFFF",
              border: "1px solid #E5E3DF",
              borderRadius: 16,
              padding: 24,
              display: "grid",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "#FFF4EC",
                  color: "#FB6107",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <User size={18} />
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: 17, color: "#252422" }}>Profile</h2>
                <span style={{ fontSize: 12.5, color: "#696259" }}>
                  Signed in via {isEmailUser ? "Email & Password" : "Google OAuth"}
                </span>
              </div>
            </div>

            <div
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: "#FAF7F0",
                border: "1px solid #EDE7DC",
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "#696259", textTransform: "uppercase" }}>
                Email address
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 600, color: "#252422", marginTop: 2 }}>
                {profile?.email}
              </div>
            </div>

            <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600, color: "#252422" }}>
              <span>Full name</span>
              <input
                type="text"
                required
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={{
                  height: 44,
                  padding: "0 12px",
                  borderRadius: 10,
                  border: "1px solid #CCC5B9",
                  fontSize: 15,
                  background: "#FFFFFF",
                }}
              />
            </label>

            {profileMsg && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#15803d", fontSize: 13 }}>
                <CheckCircle2 size={15} /> {profileMsg}
              </div>
            )}
            {profileErr && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#b91c1c", fontSize: 13 }}>
                <AlertCircle size={15} /> {profileErr}
              </div>
            )}

            <div>
              <button type="submit" className="dn-btn dn-btn-primary dn-btn-sm" disabled={savingProfile}>
                {savingProfile ? "Saving…" : "Save profile"}
              </button>
            </div>
          </form>

          {/* Security Card */}
          {isEmailUser && (
            <form
              onSubmit={handleChangePassword}
              style={{
                background: "#FFFFFF",
                border: "1px solid #E5E3DF",
                borderRadius: 16,
                padding: 24,
                display: "grid",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "#FFF4EC",
                    color: "#FB6107",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <KeyRound size={18} />
                </span>
                <div>
                  <h2 style={{ margin: 0, fontSize: 17, color: "#252422" }}>Password</h2>
                  <span style={{ fontSize: 12.5, color: "#696259" }}>Update your account password</span>
                </div>
              </div>

              <div>
                <PasswordInput
                  id="account-new-password"
                  label="New password"
                  placeholder="Create a new password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={savingPassword}
                />
                <PasswordStrength id="account-pw-strength" password={newPassword} />
                <PasswordRequirements id="account-pw-reqs" password={newPassword} />
              </div>

              <PasswordInput
                id="account-confirm-password"
                label="Confirm new password"
                placeholder="Confirm your new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={savingPassword}
                error={confirmPassword && !passwordsMatch ? "Passwords do not match" : ""}
                success={passwordsMatch ? "Passwords match" : ""}
              />

              {passwordMsg && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#15803d", fontSize: 13 }}>
                  <CheckCircle2 size={15} /> {passwordMsg}
                </div>
              )}
              {passwordErr && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#b91c1c", fontSize: 13 }}>
                  <AlertCircle size={15} /> {passwordErr}
                </div>
              )}

              <div>
                <button
                  type="submit"
                  className="dn-btn dn-btn-primary dn-btn-sm"
                  disabled={savingPassword || !passwordValid || !passwordsMatch}
                >
                  {savingPassword ? "Updating…" : "Update password"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Deactivate Account Card */}
        <div
          style={{
            marginTop: 24,
            background: "#FEF2F2",
            border: "1px solid #FECACA",
            borderRadius: 16,
            padding: 22,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ maxWidth: 560 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, color: "#B91C1C" }}>
              <ShieldAlert size={18} />
              <span>Deactivate Account</span>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.5, color: "#7F1D1D" }}>
              Deactivating your account signs you out and disables access while keeping your records safely archived.
            </p>
          </div>
          <button
            type="button"
            onClick={openDeactivateModal}
            style={{
              height: 40,
              padding: "0 16px",
              borderRadius: 10,
              border: "1px solid #DC2626",
              background: "#FFFFFF",
              color: "#B91C1C",
              fontWeight: 700,
              fontSize: 13.5,
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              cursor: "pointer",
            }}
          >
            <Trash2 size={15} /> Deactivate account
          </button>
        </div>

        <div className="dn-legal-actions" style={{ marginTop: 28 }}>
          <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/workspace">
            Back to workspace
          </Link>
        </div>
      </div>

      {/* Deactivate Confirmation Popup with Random 4-Digit Code */}
      {deleteOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1350,
            background: "rgba(37, 36, 34, 0.45)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => !deleting && setDeleteOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm account deactivation"
        >
          <div
            style={{
              width: "min(420px, 100%)",
              background: "#FFFFFF",
              border: "1px solid #E5E3DF",
              borderRadius: 14,
              padding: 22,
              boxShadow: "0 18px 48px rgba(37, 36, 34, 0.18)",
              color: "#252422",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 16, color: "#B91C1C" }}>
                <ShieldAlert size={18} />
                <span>Deactivate account?</span>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setDeleteOpen(false)}
                aria-label="Close"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  border: "1px solid #E5E3DF",
                  background: "#FFFFFF",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <X size={15} />
              </button>
            </div>

            <p style={{ margin: "0 0 14px", fontSize: 14, lineHeight: 1.55, color: "#403D39" }}>
              Enter the 4-digit confirmation number below to deactivate your account:
            </p>

            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                textAlign: "center",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: "0.28em",
                color: "#991B1B",
                marginBottom: 14,
              }}
            >
              {deleteCode}
            </div>

            <form onSubmit={handleSoftDelete} style={{ display: "grid", gap: 12 }}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={deleteInput}
                onChange={(e) => setDeleteInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder={`Type ${deleteCode}`}
                style={{
                  height: 44,
                  padding: "0 12px",
                  borderRadius: 10,
                  border: "1px solid #CCC5B9",
                  fontSize: 16,
                  textAlign: "center",
                  letterSpacing: "0.2em",
                  fontWeight: 700,
                }}
              />
              {deleteErr && <div style={{ color: "#B91C1C", fontSize: 13 }}>{deleteErr}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="dn-btn dn-btn-secondary dn-btn-sm"
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || deleteInput.trim() !== deleteCode}
                  style={{
                    height: 36,
                    padding: "0 16px",
                    borderRadius: 8,
                    border: 0,
                    background: "#DC2626",
                    color: "#FFFFFF",
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: deleting || deleteInput.trim() !== deleteCode ? "not-allowed" : "pointer",
                    opacity: deleting || deleteInput.trim() !== deleteCode ? 0.5 : 1,
                  }}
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
