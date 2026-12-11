"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FilePlus2, FolderOpen, Layers } from "lucide-react";
import { loadLatestProject } from "../features/project/storage.js";

export default function RecentProjectCard() {
  const [saved, setSaved] = useState(null);
  const [status, setStatus] = useState("idle"); // "idle" | "ready" | "error"

  useEffect(() => {
    let active = true;
    loadLatestProject()
      .then((proj) => {
        if (!active) return;
        setSaved(proj || null);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const partCount = saved?.parts?.length || 0;
  const sheetW = Math.round(saved?.sheet?.widthMm || 1219);
  const sheetH = Math.round(saved?.sheet?.heightMm || 2438);
  const updatedLabel = saved?.updatedAt
    ? new Date(saved.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : null;

  return (
    <div className="dn-quick-strip">
      <div className="dn-quick-actions">
        <Link className="dn-btn dn-btn-primary" href="/workspace?action=new">
          <FilePlus2 size={16} /> New project
        </Link>
        <Link className="dn-btn dn-btn-secondary" href="/workspace?dialog=open">
          <FolderOpen size={16} /> Open .dottnest
        </Link>
      </div>

      <div className="dn-recent-inline">
        {status === "ready" && saved ? (
          <>
            <span className="dn-recent-icon">
              <Layers size={18} />
            </span>
            <div className="dn-recent-meta">
              <strong>{saved.name || "Untitled project"}</strong>
              <span>
                {partCount} part{partCount === 1 ? "" : "s"} · {sheetW} × {sheetH} mm
                {updatedLabel ? ` · Saved ${updatedLabel}` : ""}
              </span>
            </div>
            <Link className="dn-btn dn-btn-secondary dn-btn-sm" href="/workspace">
              Resume latest <ArrowRight size={14} />
            </Link>
          </>
        ) : (
          <span className="dn-recent-empty">
            {status === "error"
              ? "Local browser storage unavailable in this session — you can still open or export .dottnest files."
              : status === "ready"
                ? "No local project saved yet — start a new project or import a .dottnest file."
                : "Checking local IndexedDB workspace…"}
          </span>
        )}
      </div>
    </div>
  );
}
