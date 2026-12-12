"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

const OVERLAYS = {
  sidebar: { left: "5.56%", top: "32.82%", width: "19.65%", height: "10.04%" },
  sheetPart: { left: "33.42%", top: "35.96%", width: "7.72%", height: "14.62%" },
  badge: { left: "90.2%", top: "6.85%", width: "8.6%", height: "3.2%" },
};

export default function HeroWorkspaceViewer() {
  // step: 1 = sidebar part, 2 = sheet contour, 3 = validation status (finished state)
  const [step, setStep] = useState(3);

  const runSequence = () => {
    setStep(1);
    window.setTimeout(() => setStep(2), 900);
    window.setTimeout(() => setStep(3), 1800);
  };

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) return;
    const startTimer = window.setTimeout(() => setStep(1), 250);
    const t1 = window.setTimeout(() => setStep(2), 1150);
    const t2 = window.setTimeout(() => setStep(3), 2050);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const stepLabel =
    step === 1
      ? "1/3 · Selected Letter-B 1 in Parts"
      : step === 2
        ? "2/3 · Matched Letter-B 1 on Sheet 01"
        : "3/3 · Validated layout · 600 × 400 mm · 18 placed";

  return (
    <figure className="dn-hero-figure">
      <div className="dn-shot-frame dn-hero-stage">
        <Image
          src="/showcase/workspace-nested.png"
          alt="DottNest workspace showing Letter-B 1 in the Parts sidebar, its nested contour on a 600 by 400 mm sheet, and the Validated layout status"
          width={1440}
          height={900}
          className="dn-shot-img"
          priority
        />

        {/* Step 1: Sidebar part highlight (#FB6107) */}
        <div
          className={`dn-spot-box ${step === 1 ? "is-active" : ""}`}
          style={OVERLAYS.sidebar}
          aria-hidden="true"
        />

        {/* Step 2: Sheet contour highlight (#FB6107) */}
        <div
          className={`dn-spot-box ${step === 2 || step === 3 ? "is-active" : ""} ${step === 3 ? "is-settled" : ""}`}
          style={OVERLAYS.sheetPart}
          aria-hidden="true"
        />

        {/* Step 3: Validation badge highlight */}
        <div
          className={`dn-spot-box dn-spot-valid ${step === 3 ? "is-active" : ""}`}
          style={OVERLAYS.badge}
          aria-hidden="true"
        />
      </div>

      <figcaption className="dn-hero-figcap">
        <span className="dn-mono" aria-live="polite">{stepLabel}</span>
        <button
          type="button"
          className="dn-demo-btn dn-replay-btn"
          onClick={runSequence}
          aria-label="Replay workspace highlight sequence"
        >
          <RotateCcw size={12} /> Replay
        </button>
      </figcaption>
      <p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: 1.5, color: "var(--dn-text-muted)" }}>
        Demo transcript: Letter-B is highlighted in the parts list, matched to its position on the sheet, then shown
        with the validated layout status.
      </p>
    </figure>
  );
}
