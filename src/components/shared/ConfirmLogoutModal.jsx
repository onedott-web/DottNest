"use client";

import { LogOut, X } from "lucide-react";

export default function ConfirmLogoutModal({ open, loading = false, onCancel, onConfirm }) {
  if (!open) return null;

  return (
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
      onClick={() => !loading && onCancel?.()}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm log out"
    >
      <div
        style={{
          width: "min(400px, 100%)",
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
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 16 }}>
            <LogOut size={18} color="#FB6107" />
            <span>Log out?</span>
          </div>
          <button
            type="button"
            onClick={() => !loading && onCancel?.()}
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

        <p style={{ margin: "0 0 18px", fontSize: 14, lineHeight: 1.55, color: "#403D39" }}>
          Are you sure you want to sign out of your DottNest account?
        </p>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button
            type="button"
            className="dn-btn dn-btn-secondary dn-btn-sm"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="dn-btn dn-btn-primary dn-btn-sm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Logging out…" : "Log out"}
          </button>
        </div>
      </div>
    </div>
  );
}
