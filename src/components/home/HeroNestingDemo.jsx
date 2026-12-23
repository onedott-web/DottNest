"use client";

import { useEffect, useId, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import layout from "@/data/hero-layout.json";
import styles from "./HeroNestingDemo.module.css";

gsap.registerPlugin(ScrollTrigger);

/** A precomputed, validated example: no solver or design files enter this bundle. */
export default function HeroNestingDemo({ children }) {
  const root = useRef(null);
  const uid = useId().replaceAll(":", "");

  useEffect(() => {
    const element = root.current;
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const select = gsap.utils.selector(element);
      const parts = select("[data-nesting-part]");
      const traces = select("[data-cut-trace]");
      const point = select("[data-cut-point]")[0];
      const waste = select("[data-remaining]");
      const intro = select("[data-hero-enter]");
      const sweep = { progress: 0 };
      let inView = false;
      const sequence = gsap.timeline({ paused: true });

      gsap.set(waste, { opacity: 0 });
      gsap.set(intro, { opacity: 0, y: 14 });
      gsap.set(traces, { opacity: 0, strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(point, { opacity: 0 });

      parts.forEach((part, index) => {
        const { from, to } = layout.parts[index];
        const pose = { ...from };
        const renderPose = () => part.setAttribute("transform", `translate(${pose.x} ${pose.y}) rotate(${pose.rotation})`);
        renderPose();
        const rotation = from.rotation + ((to.rotation - from.rotation + 540) % 360) - 180;
        sequence.to(pose, { x: to.x, y: to.y, rotation, duration: 1.65, ease: "power2.inOut", onUpdate: renderPose }, 0.65 + index * 0.026);
      });
      gsap.to(intro, { opacity: 1, y: 0, stagger: 0.075, duration: 0.5, ease: "power2.out" });

      // Trace real outer and inner contours; the cutting point follows SVG geometry.
      const lengths = traces.map((path) => path.getTotalLength());
      const totalLength = lengths.reduce((sum, length) => sum + length, 0);
      let distance = 0;
      traces.forEach((path, index) => {
        const start = 2.95 + (distance / totalLength) * 1.15;
        sequence.set(path, { opacity: 1 }, start);
        sequence.to(path, { strokeDashoffset: 0, duration: (lengths[index] / totalLength) * 1.15, ease: "none" }, start);
        distance += lengths[index];
      });
      sequence.set(point, { opacity: 1 }, 2.95);
      sequence.to(sweep, {
        progress: 1, duration: 1.15, ease: "none",
        onUpdate: () => {
          let remaining = sweep.progress * totalLength;
          let index = 0;
          while (index < lengths.length - 1 && remaining > lengths[index]) remaining -= lengths[index++];
          const path = traces[index];
          const location = path.getPointAtLength(remaining);
          const matrix = path.getCTM();
          const canvasMatrix = point.ownerSVGElement.getCTM();
          if (!matrix || !canvasMatrix) return;
          const position = new DOMPoint(location.x, location.y).matrixTransform(canvasMatrix.inverse().multiply(matrix));
          point.setAttribute("cx", position.x);
          point.setAttribute("cy", position.y);
        },
      }, 2.95);
      sequence.to(point, { opacity: 0, duration: 0.15 }, 4.1);
      sequence.to(traces, { opacity: 0, duration: 0.45 }, 4.15);
      sequence.to(waste, { opacity: 1, duration: 0.65, ease: "power1.out" }, 4.2);
      sequence.fromTo(select("[data-metal-finish]"), { opacity: 0 }, { opacity: 0.24, duration: 0.6 }, 4.25);

      // Play once, then hold. Resume only when visible; no replay control or loop.
      const updatePlayback = () => {
        if (inView && !document.hidden) sequence.play();
        else sequence.pause();
      };
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updatePlayback();
      }, { threshold: 0.12 });
      observer.observe(select("[data-sheet-depth]")[0]);
      document.addEventListener("visibilitychange", updatePlayback);

      const scroll = gsap.timeline({ scrollTrigger: {
        trigger: element, start: "top top", end: "bottom top", scrub: 0.5,
      } });
      scroll.to(select("[data-hero-copy]"), { y: -24, ease: "none" }, 0);
      scroll.to(select("[data-sheet-zoom]"), { scale: 1.035, transformOrigin: "50% 50%", ease: "none" }, 0);

      const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
      const visual = select("[data-sheet-depth]")[0];
      const moveX = gsap.quickTo(visual, "x", { duration: 0.7, ease: "power2.out" });
      const moveY = gsap.quickTo(visual, "y", { duration: 0.7, ease: "power2.out" });
      const onMove = (event) => {
        if (!pointer.matches) return;
        const bounds = element.getBoundingClientRect();
        moveX(((event.clientX - bounds.left) / bounds.width - 0.5) * 5);
        moveY(((event.clientY - bounds.top) / bounds.height - 0.5) * 5);
      };
      const onLeave = () => { moveX(0); moveY(0); };
      element.addEventListener("pointermove", onMove);
      element.addEventListener("pointerleave", onLeave);
      return () => {
        observer.disconnect();
        document.removeEventListener("visibilitychange", updatePlayback);
        element.removeEventListener("pointermove", onMove);
        element.removeEventListener("pointerleave", onLeave);
        parts.forEach((part, index) => {
          const { to } = layout.parts[index];
          part.setAttribute("transform", `translate(${to.x} ${to.y}) rotate(${to.rotation})`);
        });
      };
    }, element);
    return () => { media.revert(); };
  }, []);

  const cutParts = new Set(["letter-R", "ring-1", "flange-rect", "active-slot-tab"]);
  const wasteWidth = layout.sheet.width - layout.remainingX;

  return (
    <section ref={root} aria-labelledby="home-hero-heading" className={`${styles.hero} dn-cutting-hero relative overflow-hidden border-b border-[var(--dn-border)] bg-[var(--dn-bg)] text-[var(--dn-text)]`}>
      <div className={`${styles.layout} dn-wrap grid items-center gap-9`}>
        {children}
        <figure
          className={`${styles.figure} m-0 min-w-0 rounded-3xl border border-[#E5E7EB] bg-white/95 p-3 shadow-[0_24px_60px_-18px_rgba(16,18,23,0.12)] sm:p-4`}
          data-sheet-depth
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2.5 px-1">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#101217]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              True-Shape NFP
            </span>
            <span className="font-mono text-[11px] font-medium text-[#6B7280]">
              600 × 400 mm · 0 Collisions
            </span>
          </div>
          <div data-sheet-zoom>
            <svg viewBox="20 8 638 468" preserveAspectRatio="xMinYMid meet" className="block h-auto w-full overflow-visible" role="img" aria-labelledby={`${uid}-title ${uid}-desc`}>
              <title id={`${uid}-title`}>Every part finds its place.</title>
              <desc id={`${uid}-desc`}>A sample of 22 letters, numbers, brackets and flanges arranged with 4 millimetres of clearance on a 600 by 400 millimetre sheet. A hatched strip on the right shows the remaining material.</desc>
              <defs>
                <pattern id={`${uid}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="var(--dn-border)" strokeWidth="0.6" opacity="0.55" />
                </pattern>
                <pattern id={`${uid}-hatch`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <path d="M0 0V12" stroke="var(--dn-accent)" strokeWidth="0.8" opacity="0.38" />
                </pattern>
                <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="var(--dn-subtle)" /><stop offset="0.55" stopColor="var(--dn-border)" /><stop offset="1" stopColor="var(--dn-subtle)" />
                </linearGradient>
                <clipPath id={`${uid}-sheet`}><rect width="600" height="400" /></clipPath>
              </defs>

              <g className="hidden sm:block" fill="none" stroke="var(--dn-text-secondary)" strokeWidth="0.8" opacity="0.65" aria-hidden="true">
                <path d="M30 22H630M30 15V29M630 15V29" />
                <path d="M645 46V446M640 46H650M640 446H650" />
              </g>
              <g className="hidden sm:block" fill="var(--dn-text-muted)" fontSize="10" fontFamily="var(--mono)" letterSpacing="1" aria-hidden="true">
                <rect x="294" y="14" width="72" height="16" fill="var(--dn-bg)" />
                <text x="330" y="25" textAnchor="middle">600 mm</text>
                <text x="653" y="246" textAnchor="middle" transform="rotate(90 653 246)">400 mm</text>
              </g>

              <g transform="translate(30 46)">
                <rect width="600" height="400" fill={`url(#${uid}-grid)`} />
                <g clipPath={`url(#${uid}-sheet)`}>
                  <g data-remaining>
                    <rect x={layout.remainingX} width={wasteWidth} height="400" fill="var(--dn-accent)" opacity="0.035" />
                    <rect x={layout.remainingX} width={wasteWidth} height="400" fill={`url(#${uid}-hatch)`} />
                    <path d={`M${layout.remainingX} 0V400`} stroke="var(--dn-accent)" strokeWidth="1.6" strokeDasharray="8 6" />
                    <rect x={layout.remainingX + 20} y="180" width={wasteWidth - 40} height="40" fill="var(--dn-bg)" />
                    <text className="text-[19px] sm:text-[13px]" x={layout.remainingX + wasteWidth / 2} y="205" textAnchor="middle" fill="var(--dn-accent-text)" fontWeight="500">Reusable material</text>
                  </g>
                  {layout.parts.map((part, index) => (
                    <g key={part.id} data-nesting-part transform={`translate(${part.to.x} ${part.to.y}) rotate(${part.to.rotation})`}>
                      <g transform={part.sourceTransform}>
                        <path d={part.d} fill={index % 6 === 0 ? "var(--dn-text-secondary)" : "var(--dn-border)"} fillOpacity={index % 6 === 0 ? 0.92 : index % 3 === 0 ? 0.8 : 0.5} stroke="var(--dn-text-secondary)" strokeWidth="1.3" vectorEffect="non-scaling-stroke" fillRule="evenodd" strokeLinejoin="round" />
                        {index % 3 === 0 && <path data-metal-finish d={part.d} fill={`url(#${uid}-metal)`} fillRule="evenodd" opacity="0.24" />}
                        {cutParts.has(part.id) && part.d.match(/M[^M]+/g)?.map((contour, contourIndex) => (
                          <path key={contourIndex} data-cut-trace d={contour} fill="none" stroke="var(--dn-accent)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" pathLength="1" opacity="0" />
                        ))}
                      </g>
                    </g>
                  ))}
                </g>
                <rect width="600" height="400" fill="none" stroke="var(--dn-text-secondary)" strokeWidth="1.4" />
              </g>
              <circle data-cut-point r="2.3" fill="var(--dn-accent)" opacity="0" />
              <g className="hidden sm:block" fill="var(--dn-text-muted)" fontFamily="var(--mono)" fontSize="9" letterSpacing="1.1" aria-hidden="true">
                <text x="30" y="466">SHEET 01</text>
                <text x="630" y="466" textAnchor="end">22 PARTS · 4 mm GAP</text>
              </g>
            </svg>
          </div>
          <figcaption className={`${styles.caption} flex items-center gap-2 text-[11px] tracking-wide text-[var(--dn-text-secondary)] sm:text-xs`}>
            <span className="h-1.5 w-1.5 shrink-0 bg-[var(--dn-accent)]" aria-hidden="true" />
            A place for every part. Space for what comes next.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
