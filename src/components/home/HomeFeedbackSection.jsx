"use client";

import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import FeedbackModal from "@/components/shared/FeedbackModal";

export default function HomeFeedbackSection() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-3xl border border-[#101217]/10 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(16,18,23,0.28)] sm:p-7">
      <div className="flex flex-col items-start justify-between gap-5">
        <div>
          <span className="dn-eyebrow">FEEDBACK</span>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">
            Help shape DottNest
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#20242C]/80">
            Found a bug, need a specific export option, or want to share how you use DottNest in your workshop?
          </p>
        </div>
        <button type="button" className="dn-btn dn-btn-primary" onClick={() => setOpen(true)}>
          <MessageSquarePlus size={16} /> Send feedback
        </button>
      </div>
      <FeedbackModal open={open} onClose={() => setOpen(false)} pagePath="/" />
    </div>
  );
}
