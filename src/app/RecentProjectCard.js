"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadLatestProject } from "../features/project/storage.js";

export default function RecentProjectCard() {
  const [saved, setSaved] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadLatestProject()
      .then((proj) => {
        if (!active) return;
        setSaved(proj || null);
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (ready && saved) {
    const partCount = saved.parts?.length || 0;
    return (
      <div className="dn-hero-utility">
        <Link href="/workspace" className="dn-utility-link">
          Resume &ldquo;{saved.name || "Untitled project"}&rdquo; ({partCount} part{partCount === 1 ? "" : "s"})
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/workspace?dialog=open" className="dn-utility-link">
          Open .dottnest file
        </Link>
      </div>
    );
  }

  return (
    <div className="dn-hero-utility">
      <Link href="/workspace?action=new" className="dn-utility-link">
        New project
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/workspace?dialog=open" className="dn-utility-link">
        Open .dottnest file
      </Link>
    </div>
  );
}
