"use client";

import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import FeedbackModal from "@/components/shared/FeedbackModal";

export default function HomeFeedbackSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="dn-section" style={{ borderTop: "1px solid var(--dn-border)", background: "var(--dn-subtle)" }}>
      <div
        className="dn-wrap"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 20,
        }}
      >
        <div style={{ maxWidth: 560 }}>
          <span className="dn-eyebrow">FEEDBACK</span>
          <h2 style={{ margin: "8px 0 8px", fontSize: "clamp(24px, 3vw, 32px)", color: "var(--dn-text)" }}>
            Help shape DottNest
          </h2>
          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.6, color: "var(--dn-text-secondary)" }}>
            Found a bug, need a specific export option, or want to share how you use DottNest in your workshop?
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" className="dn-btn dn-btn-primary" onClick={() => setOpen(true)}>
            <MessageSquarePlus size={16} /> Send feedback
          </button>
        </div>
      </div>
      <FeedbackModal open={open} onClose={() => setOpen(false)} pagePath="/" />
    </section>
  );
}
