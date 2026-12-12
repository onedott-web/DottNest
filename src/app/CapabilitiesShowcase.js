"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

export default function CapabilitiesShowcase() {
  const [setsActive, setSetsActive] = useState(false);
  const [keepOutActive, setKeepOutActive] = useState(false);
  const [exportCheckActive, setExportCheckActive] = useState(false);

  return (
    <div className="dn-editorial-stack">
      {/* 1. Parts & Sets */}
      <div className="dn-feature-split dn-split-a">
        <div className="dn-shot-frame dn-crop-wide dn-overlay-wrap">
          <Image
            src="/showcase/ui-parts.png"
            alt="DottNest Parts sidebar showing part thumbnails, include checkboxes, and Sets bulk multiplier"
            width={355}
            height={485}
            className="dn-shot-img"
          />
          <div
            className={`dn-spot-box ${setsActive ? "is-active" : ""}`}
            style={{ left: "2%", top: "17%", width: "96%", height: "11%" }}
            aria-hidden="true"
          />
        </div>
        <div className="dn-feature-copy">
          <span className="dn-eyebrow">01 · PARTS &amp; SETS</span>
          <h3>Manage every contour and multiply whole kits at once.</h3>
          <p>
            Review unclipped vector thumbnails with hole counts and dimensions, toggle individual parts, or use the{" "}
            <strong>Sets</strong> bar (<code>Set all</code> or <code>×N</code>) to scale selected parts from 1 to 500
            copies in a single undoable step.
          </p>
          <div className="dn-cap-actions">
            <button
              type="button"
              className={`dn-demo-btn ${setsActive ? "is-active" : ""}`}
              onClick={() => setSetsActive((v) => !v)}
              aria-pressed={setsActive}
            >
              {setsActive ? "Hide Sets highlight" : "Highlight Sets (×N) bar"}
            </button>
            <Link className="dn-inline-link" href="/help#sets">
              Parts &amp; Sets guide <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Sheet Constraints */}
      <div className="dn-feature-split dn-split-b">
        <div className="dn-feature-copy">
          <span className="dn-eyebrow">02 · SHEET CONSTRAINTS</span>
          <h3>Exact stock dimensions, clearance modes, and keep-outs.</h3>
          <p>
            Switch cleanly between millimetres and inches up to 4 × 8 ft (1219.2 × 2438.4 mm). Configure edge margins,
            part gap, gap/conservative kerf modes, Auto or explicit multi-sheet limits (up to 20), and rectangular
            keep-out zones with live edge distances.
          </p>
          <div className="dn-cap-actions">
            <button
              type="button"
              className={`dn-demo-btn ${keepOutActive ? "is-active" : ""}`}
              onClick={() => setKeepOutActive((v) => !v)}
              aria-pressed={keepOutActive}
            >
              {keepOutActive ? "Hide margin & gap highlight" : "Highlight sheet & clearance"}
            </button>
            <Link className="dn-inline-link" href="/help#sheets">
              Sheets &amp; Keep-outs guide <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
        <div className="dn-shot-frame dn-crop-wide dn-overlay-wrap">
          <Image
            src="/showcase/ui-sheet.png"
            alt="DottNest Settings sidebar showing mm/in units, sheet presets, margin, part gap, rotation, and budget"
            width={355}
            height={620}
            className="dn-shot-img"
          />
          <div
            className={`dn-spot-box ${keepOutActive ? "is-active" : ""}`}
            style={{ left: "3%", top: "24%", width: "94%", height: "23%" }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* 3. Validation & Export */}
      <div className="dn-feature-split dn-split-c">
        <div className="dn-shot-frame dn-overlay-wrap">
          <Image
            src="/showcase/ui-export.png"
            alt="DottNest Export layout dialog with file name, SVG exact curves option, and cut path ordering summary"
            width={540}
            height={340}
            className="dn-shot-img"
          />
          <div
            className={`dn-spot-box dn-spot-valid ${exportCheckActive ? "is-active" : ""}`}
            style={{ left: "73%", top: "79%", width: "22%", height: "13%" }}
            aria-hidden="true"
          />
        </div>
        <div className="dn-feature-copy">
          <span className="dn-eyebrow">03 · VALIDATION &amp; EXPORT</span>
          <h3>Independent layout checks before you cut stock.</h3>
          <p>
            Before any production export unlocks, DottNest independently checks sheet bounds, margins, keep-outs, and
            part-to-part clearance. Export validated SVG (mm), ASCII R2000 DXF (y-up), Vector PDF, or a multi-sheet
            ZIP bundle with cut-path ordering.
          </p>
          <div className="dn-cap-actions">
            <button
              type="button"
              className={`dn-demo-btn ${exportCheckActive ? "is-active" : ""}`}
              onClick={() => setExportCheckActive((v) => !v)}
              aria-pressed={exportCheckActive}
            >
              {exportCheckActive ? "Hide export trigger" : "Highlight validated export"}
            </button>
            <Link className="dn-inline-link" href="/help#validation">
              Validation &amp; Export guide <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
