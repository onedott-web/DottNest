"use client";

import { useState } from "react";
import { CheckCircle2, MessageSquarePlus, X } from "lucide-react";

export default function FeedbackModal({ open, onClose, pagePath = "/" }) {
  const [category, setCategory] = useState("GENERAL");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          email: email.trim() || undefined,
          message: message.trim(),
          pagePath,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Could not send feedback right now.");
        return;
      }
      setSent(true);
      setMessage("");
    } catch {
      setError("Network error while sending feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setSent(false);
    setError("");
    onClose?.();
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1300,
        background: "rgba(37, 36, 34, 0.45)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Send feedback"
    >
      <div
        style={{
          width: "min(440px, 100%)",
          background: "#FFFFFF",
          border: "1px solid #E5E3DF",
          borderRadius: 14,
          padding: 22,
          boxShadow: "0 18px 48px rgba(37, 36, 34, 0.18)",
          color: "#252422",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 16 }}>
            <MessageSquarePlus size={18} color="#FB6107" />
            <span>Send feedback</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close feedback modal"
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

        {sent ? (
          <div style={{ display: "grid", gap: 12, padding: "8px 0" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#15803d", fontWeight: 600 }}>
              <CheckCircle2 size={18} />
              <span>Thank you! Your feedback has been received.</span>
            </div>
            <button type="button" className="dn-btn dn-btn-primary dn-btn-sm" onClick={handleClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
            {error && (
              <div
                role="alert"
                style={{
                  padding: "9px 12px",
                  borderRadius: 8,
                  background: "#FEF2F2",
                  border: "1px solid #FECACA",
                  color: "#B91C1C",
                  fontSize: 13,
                }}
              >
                {error}
              </div>
            )}

            <label style={{ display: "grid", gap: 5, fontSize: 13, fontWeight: 600 }}>
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  height: 40,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "1px solid #CCC5B9",
                  background: "#FFFFFF",
                  fontSize: 14,
                }}
              >
                <option value="GENERAL">General feedback</option>
                <option value="FEATURE">Feature request</option>
                <option value="BUG">Bug report</option>
              </select>
            </label>

            <label style={{ display: "grid", gap: 5, fontSize: 13, fontWeight: 600 }}>
              <span>Email (optional)</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={{
                  height: 40,
                  padding: "0 11px",
                  borderRadius: 8,
                  border: "1px solid #CCC5B9",
                  background: "#FFFFFF",
                  fontSize: 14,
                }}
              />
            </label>

            <label style={{ display: "grid", gap: 5, fontSize: 13, fontWeight: 600 }}>
              <span>Message</span>
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what's working well or what we should improve..."
                style={{
                  padding: "10px 11px",
                  borderRadius: 8,
                  border: "1px solid #CCC5B9",
                  background: "#FFFFFF",
                  fontSize: 14,
                  resize: "vertical",
                }}
              />
            </label>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
              <button type="button" className="dn-btn dn-btn-secondary dn-btn-sm" onClick={handleClose}>
                Cancel
              </button>
              <button type="submit" className="dn-btn dn-btn-primary dn-btn-sm" disabled={submitting}>
                {submitting ? "Sending…" : "Send feedback"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
