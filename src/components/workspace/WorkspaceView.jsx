"use client";

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FilePlus2,
  FileCode2,
  FileUp,
  Grid2X2,
  HelpCircle,
  Info,
  Layers,
  Loader2,
  Lock,
  MessageSquarePlus,
  Monitor,
  PlayCircle,
  Redo2,
  RotateCcw,
  Save,
  Shapes,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  SquareDashedBottom,
  SquarePen,
  Trash2,
  Undo2,
  Unlock,
  WandSparkles,
  X,
} from "lucide-react";
import SettingTooltip from "./SettingTooltip";
import NumericField from "./NumericField";
import TutorialModal from "./TutorialModal";
import FeedbackModal from "@/components/shared/FeedbackModal";
import {
  computeSettingsHash,
  createProject,
  MAX_SHEET_LONG_MM,
  MAX_SHEET_SHORT_MM,
  parseProject,
  serializeProject,
} from "@/features/contracts.js";
import { inspectSvgFile } from "@/features/import/svg.js";
import { inspectDxfFile } from "@/features/import/dxf.js";
import { nestPolygons } from "@/features/nesting/engine.js";
import { validatePlacements } from "@/features/nesting/validate.js";
import {
  mirrorPolygonX,
  polygonArea,
  polygonBounds,
  rotatePolygon,
  translatePolygon,
} from "@/features/core/polygon.js";
import {
  computeSheetMetrics,
} from "@/features/export/metrics.js";
import { MM_PER_INCH } from "@/features/core/units.js";
import {
  exportSheetToDxf,
  exportSheetToSvg,
} from "@/features/export/vectors.js";
import { buildZipArchive } from "@/features/export/zip.js";
import { loadLatestProject, saveAutosave } from "@/features/project/storage.js";
import { extractWorkspaceSettingsFromState } from "@/features/settings/schema.js";
import { useWorkspaceSettingsSync } from "@/features/settings/useWorkspaceSettingsSync.js";
import { SettingsSyncControls, SettingsSyncModals } from "@/components/workspace/SettingsSyncControls.jsx";
import WorkspaceProfileLink from "./WorkspaceProfileLink";
import { clampSidebarWidth, DEFAULT_SIDEBAR_WIDTH, MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH } from "./sidebarWidth";

const EMPTY_PROJECT = createProject();

const PART_PALETTE = [
  { fill: "rgba(24, 155, 108, 0.22)", stroke: "#147a55" }, // Mint
  { fill: "rgba(14, 165, 233, 0.22)", stroke: "#0284c7" }, // Sky
  { fill: "rgba(139, 92, 246, 0.22)", stroke: "#7c3aed" }, // Violet
  { fill: "rgba(245, 158, 11, 0.22)", stroke: "#d97706" }, // Amber
  { fill: "rgba(37, 99, 235, 0.20)", stroke: "#2563eb" }, // Royal Blue
  { fill: "rgba(20, 184, 166, 0.22)", stroke: "#0f766e" }, // Teal
  { fill: "rgba(99, 102, 241, 0.22)", stroke: "#4f46e5" }, // Indigo
  { fill: "rgba(6, 182, 212, 0.22)", stroke: "#0891b2" }, // Cyan
  { fill: "rgba(132, 204, 22, 0.22)", stroke: "#4d7c0f" }, // Lime
  { fill: "rgba(168, 85, 247, 0.20)", stroke: "#9333ea" }, // Purple
];

function getPartColor(index = 0) {
  return PART_PALETTE[Math.abs(index) % PART_PALETTE.length];
}

function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function downloadText(name, contents, type) {
  downloadBlob(name, new Blob([contents], { type }));
}

function PolygonPreview({ points, holes = [], engravePaths = [], color = null, className = "" }) {
  if (!points?.length) return null;
  const contours = [points, ...holes];
  const allPoints = [...contours.flat(), ...engravePaths.flat()];
  const xs = allPoints.map((p) => p.x);
  const ys = allPoints.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX || 1;
  const height = Math.max(...ys) - minY || 1;
  const pad = Math.max(width, height) * 0.08;
  const viewBox = `${minX - pad} ${minY - pad} ${width + pad * 2} ${height + pad * 2}`;
  const pathData = contours
    .map((contour) => contour.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ") + " Z")
    .join(" ");
  const engraveD = engravePaths
    .map((ep) => ep.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" "))
    .join(" ");
  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      overflow="visible"
      role="img"
      aria-label="Imported vector contour"
    >
      <path
        d={pathData}
        fillRule="evenodd"
        style={color ? { fill: color.fill, stroke: color.stroke } : undefined}
      />
      {engraveD && <path d={engraveD} className="phase2-engrave-line" />}
    </svg>
  );
}

function transformPartPolygon(part, xMm, yMm, rotationDeg = 0, mirrored = false) {
  const baseOuter = mirrored ? mirrorPolygonX(part.points) : part.points;
  const rotOuter = rotatePolygon(baseOuter, rotationDeg);
  const b = polygonBounds(rotOuter);
  const dx = -b.minX + xMm;
  const dy = -b.minY + yMm;
  const polygon = translatePolygon(rotOuter, dx, dy);
  const holes = (part.holes || []).map((h) => {
    const bh = mirrored ? mirrorPolygonX(h) : h;
    return translatePolygon(rotatePolygon(bh, rotationDeg), dx, dy);
  });
  return { polygon, holes, bounds: polygonBounds(polygon) };
}

function SheetPreview({
  project,
  placements,
  activeSheetIndex,
  grid,
  displayUnit,
  unitFactor,
  partColorMap,
  selectedInstanceId,
  selectedKeepOutId,
  invalidInstanceIds,
  onSelectPlacement,
  onMovePlacement,
  onSelectKeepOut,
  onMoveKeepOut,
}) {
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const { widthMm, heightMm, marginMm, keepOuts = [] } = project.sheet;
  const sheetPlacements = useMemo(
    () => placements.filter((p) => (p.sheetIndex ?? 0) === activeSheetIndex),
    [placements, activeSheetIndex],
  );

  const clientToMm = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * widthMm,
      y: ((clientY - rect.top) / rect.height) * heightMm,
    };
  };

  const handlePointerDown = (e, placement) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelectKeepOut?.("");
    onSelectPlacement(placement.instanceId);
    if (placement.locked) return;
    const pt = clientToMm(e.clientX, e.clientY);
    dragRef.current = {
      kind: "placement",
      instanceId: placement.instanceId,
      startMouse: pt,
      origX: placement.xMm,
      origY: placement.yMm,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleKeepOutPointerDown = (e, ko) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelectPlacement("");
    onSelectKeepOut?.(ko.id);
    const pt = clientToMm(e.clientX, e.clientY);
    const b = polygonBounds(ko.points);
    dragRef.current = {
      kind: "keepout",
      keepOutId: ko.id,
      startMouse: pt,
      origX: b.minX,
      origY: b.minY,
      w: b.maxX - b.minX,
      h: b.maxY - b.minY,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    if (e.buttons === 0) {
      handlePointerUp();
      return;
    }
    const pt = clientToMm(e.clientX, e.clientY);
    const dx = pt.x - dragRef.current.startMouse.x;
    const dy = pt.y - dragRef.current.startMouse.y;
    if (!dragRef.current.moved) {
      if (Math.hypot(dx, dy) < 0.05) return;
      dragRef.current.moved = true;
    }
    if (dragRef.current.kind === "placement") {
      onMovePlacement(dragRef.current.instanceId, dragRef.current.origX + dx, dragRef.current.origY + dy, false);
    } else if (dragRef.current.kind === "keepout") {
      onMoveKeepOut?.(
        dragRef.current.keepOutId,
        Math.max(0, dragRef.current.origX + dx),
        Math.max(0, dragRef.current.origY + dy),
        dragRef.current.w,
        dragRef.current.h,
        false,
      );
    }
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;
    const ref = dragRef.current;
    dragRef.current = null;
    if (!ref.moved) return;
    if (ref.kind === "placement") {
      onMovePlacement(ref.instanceId, null, null, true);
    } else if (ref.kind === "keepout") {
      onMoveKeepOut?.(ref.keepOutId, null, null, null, null, true);
    }
  };

  return (
    <svg
      ref={svgRef}
      className="phase2-sheet"
      viewBox={`0 0 ${widthMm} ${heightMm}`}
      role="img"
      aria-label={`Sheet ${activeSheetIndex + 1} layout preview`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={() => {
        onSelectPlacement("");
        onSelectKeepOut?.("");
      }}
    >
      <defs>
        <pattern id="phase2-grid" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M 50 0 L 0 0 0 50" className="phase2-grid-line" />
        </pattern>
      </defs>
      {grid && <rect width={widthMm} height={heightMm} fill="url(#phase2-grid)" />}
      <rect
        x={marginMm}
        y={marginMm}
        width={Math.max(0, widthMm - marginMm * 2)}
        height={Math.max(0, heightMm - marginMm * 2)}
        className="phase2-margin"
      />
      {keepOuts.map((ko) => {
        const isSel = selectedKeepOutId === ko.id;
        const kb = isSel ? polygonBounds(ko.points) : null;
        const fmt = (mm) => `${(mm / (unitFactor || 1)).toFixed(displayUnit === "in" ? 2 : 1)} ${displayUnit || "mm"}`;
        return (
          <g key={ko.id}>
            <polygon
              points={ko.points.map((p) => `${p.x},${p.y}`).join(" ")}
              className={`phase2-keepout ${isSel ? "is-selected" : ""}`}
              onPointerDown={(e) => handleKeepOutPointerDown(e, ko)}
            />
            {isSel && kb && (() => {
              const fontSize = Math.max(7, Math.min(widthMm, heightMm) * 0.02);
              const pad = fontSize * 1.4;
              const cx = (kb.minX + kb.maxX) / 2;
              const cy = (kb.minY + kb.maxY) / 2;
              const dLeft = kb.minX;
              const dRight = Math.max(0, widthMm - kb.maxX);
              const dTop = kb.minY;
              const dBottom = Math.max(0, heightMm - kb.maxY);
              return (
                <g pointerEvents="none" style={{ fontSize, fontWeight: 700, fill: "#92400e" }}>
                  {dLeft > 0.5 && (
                    <>
                      <line x1={0} y1={cy} x2={kb.minX} y2={cy} stroke="#d97706" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
                      <text
                        x={dLeft < pad * 3.6 ? Math.max(4, kb.minX + 4) : kb.minX / 2}
                        y={Math.max(pad, Math.min(heightMm - pad * 0.4, cy - fontSize * 0.45))}
                        textAnchor={dLeft < pad * 3.6 ? "start" : "middle"}
                      >
                        {fmt(dLeft)}
                      </text>
                    </>
                  )}
                  {dRight > 0.5 && (
                    <>
                      <line x1={kb.maxX} y1={cy} x2={widthMm} y2={cy} stroke="#d97706" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
                      <text
                        x={dRight < pad * 3.6 ? Math.min(widthMm - 4, kb.maxX - 4) : kb.maxX + dRight / 2}
                        y={Math.max(pad, Math.min(heightMm - pad * 0.4, cy - fontSize * 0.45))}
                        textAnchor={dRight < pad * 3.6 ? "end" : "middle"}
                      >
                        {fmt(dRight)}
                      </text>
                    </>
                  )}
                  {dTop > 0.5 && (
                    <>
                      <line x1={cx} y1={0} x2={cx} y2={kb.minY} stroke="#d97706" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
                      <text
                        x={Math.min(widthMm - pad * 1.6, Math.max(pad * 0.5, cx + fontSize * 0.4))}
                        y={Math.max(fontSize, kb.minY / 2)}
                        dominantBaseline="middle"
                      >
                        {fmt(dTop)}
                      </text>
                    </>
                  )}
                  {dBottom > 0.5 && (
                    <>
                      <line x1={cx} y1={kb.maxY} x2={cx} y2={heightMm} stroke="#d97706" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
                      <text
                        x={Math.min(widthMm - pad * 1.6, Math.max(pad * 0.5, cx + fontSize * 0.4))}
                        y={Math.min(heightMm - fontSize * 0.7, kb.maxY + dBottom / 2)}
                        dominantBaseline="middle"
                      >
                        {fmt(dBottom)}
                      </text>
                    </>
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}
      {sheetPlacements.map((placement) => {
        const isSel = selectedInstanceId === placement.instanceId;
        const isInvalid = invalidInstanceIds.has(placement.instanceId);
        const color = partColorMap?.get(placement.partId);
        const cls = [
          "phase2-placement",
          isSel ? "is-selected" : "",
          placement.locked ? "is-locked" : "",
          isInvalid ? "is-invalid" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <path
            key={placement.instanceId}
            d={[placement.polygon, ...(placement.holes || [])]
              .map((contour) => contour.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ") + " Z")
              .join(" ")}
            fillRule="evenodd"
            className={cls}
            style={
              !isInvalid
                ? isSel
                  ? { fill: "#fff1e8", stroke: "#FB6107", strokeWidth: 2 }
                  : color
                    ? { fill: color.fill, stroke: color.stroke }
                    : undefined
                : undefined
            }
            onPointerDown={(e) => handlePointerDown(e, placement)}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSelectPlacement(placement.instanceId);
            }}
          />
        );
      })}
    </svg>
  );
}

export default function Workspace({ userId = "", userEmail = "", userName = "", userRole = "USER" }) {
  const router = useRouter();
  const lastUsageFlushRef = useRef(0);

  useEffect(() => {
    lastUsageFlushRef.current = Date.now();
    const flushUsage = (useBeacon = false) => {
      if (document.visibilityState === "hidden" && !useBeacon) return;
      const now = Date.now();
      const deltaSeconds = Math.round((now - lastUsageFlushRef.current) / 1000);
      if (deltaSeconds < 5) return;
      lastUsageFlushRef.current = now;
      const payload = JSON.stringify({ deltaSeconds: Math.min(300, deltaSeconds) });
      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/auth/usage", new Blob([payload], { type: "application/json" }));
        return;
      }
      fetch("/api/auth/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      })
        .then(async (res) => {
          if (res.status === 403) {
            const supabase = getSupabaseBrowserClient();
            await supabase.auth.signOut().catch(() => {});
            router.replace("/login?error=account_suspended");
            router.refresh();
          }
        })
        .catch(() => {});
    };

    const interval = setInterval(() => flushUsage(false), 60000);
    const onPageHide = () => flushUsage(true);
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushUsage(true);
      } else {
        lastUsageFlushRef.current = Date.now();
      }
    };

    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [router]);

  const [project, setProject] = useState(EMPTY_PROJECT);
  const [history, setHistory] = useState({ past: [], future: [] });
  const [selectedId, setSelectedId] = useState("");
  const [selectedInstanceId, setSelectedInstanceId] = useState("");
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [grid, setGrid] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const stageRef = useRef(null);
  const stagePanRef = useRef(null);
  const dragStartResultRef = useRef(null);
  const keepOutDragStartRef = useRef(null);
  const [selectedKeepOutId, setSelectedKeepOutId] = useState("");
  const [leftSidebarW, setLeftSidebarW] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [resizingSide, setResizingSide] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [nestingJob, setNestingJob] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  // Modals
  const [unitPrompt, setUnitPrompt] = useState(null); // { file, format, unit: "mm" }
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFileName, setExportFileName] = useState("dott-nest-layout");
  const [exportFormat, setExportFormat] = useState("svg");
  const [exportScope, setExportScope] = useState("all"); // "all" | "selected"
  const [exportSelectedSheets, setExportSelectedSheets] = useState([0]);
  const [exportIncludeRef, setExportIncludeRef] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [firstNestPromptOpen, setFirstNestPromptOpen] = useState(false);
  const [activePanel, setActivePanel] = useState("parts"); // "parts" | "settings" | "keepout"
  const [collisionDismissed, setCollisionDismissed] = useState(false);
  const [bulkQty, setBulkQty] = useState("");
  const [bulkMode, setBulkMode] = useState("set");
  const [bulkOpen, setBulkOpen] = useState(false);

  const fileInputRef = useRef(null);
  const workerRef = useRef(null);
  const preNestSnapshotRef = useRef(null);
  const latestBestRef = useRef(null);
  const toastTimersRef = useRef(new Map());
  const projectRef = useRef(project);
  const resultRef = useRef(result);
  const historyRef = useRef(history);

  useEffect(() => {
    projectRef.current = project;
    resultRef.current = result;
    historyRef.current = history;
  }, [project, result, history]);

  useEffect(() => {
    let timer = null;
    try {
      if (window.localStorage.getItem("dottnest.tutorial.seen.v1") !== "1") {
        timer = window.setTimeout(() => {
          setTutorialOpen(true);
        }, 2500);
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const closeTutorial = useCallback(() => {
    setTutorialOpen(false);
    try {
      window.localStorage.setItem("dottnest.tutorial.seen.v1", "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!result?.placements?.length || busy) return;
    try {
      if (window.localStorage.getItem("dottnest.firstNestFeedback.seen.v1") !== "1") {
        window.localStorage.setItem("dottnest.firstNestFeedback.seen.v1", "1");
        setFirstNestPromptOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [result?.placements?.length, busy]);

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const scheduleToastDismiss = useCallback(
    (id, kind) => {
      const existing = toastTimersRef.current.get(id);
      if (existing) window.clearTimeout(existing);
      const duration = kind === "error" ? 8500 : kind === "warning" ? 6000 : 4200;
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
      toastTimersRef.current.set(id, timer);
    },
    [],
  );

  const pauseToastDismiss = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
  }, []);

  const showMessage = useCallback(
    (text, kind = "info") => {
      const normalized = typeof text === "string" ? text.trim() : String(text || "").trim();
      if (!normalized) {
        for (const timer of toastTimersRef.current.values()) {
          window.clearTimeout(timer);
        }
        toastTimersRef.current.clear();
        setToasts([]);
        return;
      }
      const safeKind = kind === "error" || kind === "warning" || kind === "success" ? kind : "info";
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => {
        const deduped = prev.filter((t) => !(t.text === normalized && t.kind === safeKind));
        for (const removed of prev) {
          if (removed.text === normalized && removed.kind === safeKind) {
            const oldTimer = toastTimersRef.current.get(removed.id);
            if (oldTimer) {
              window.clearTimeout(oldTimer);
              toastTimersRef.current.delete(removed.id);
            }
          }
        }
        return [...deduped.slice(-3), { id, text: normalized, kind: safeKind }];
      });
      scheduleToastDismiss(id, safeKind);
    },
    [scheduleToastDismiss],
  );

  const currentWorkspaceSettings = useMemo(
    () =>
      extractWorkspaceSettingsFromState({
        project,
        grid,
        exportFormat,
        exportIncludeRef,
      }),
    [project, grid, exportFormat, exportIncludeRef],
  );

  const applyWorkspaceSettings = useCallback((nextConfig) => {
    if (!nextConfig) return;
    setProject((cur) => ({
      ...cur,
      sheet: {
        ...cur.sheet,
        ...nextConfig.sheet,
        keepOuts: cur.sheet?.keepOuts || [],
      },
      settings: {
        ...cur.settings,
        ...nextConfig.settings,
      },
    }));
    if (nextConfig.preferences) {
      setGrid(Boolean(nextConfig.preferences.grid));
      setExportFormat(nextConfig.preferences.exportFormat === "dxf" ? "dxf" : "svg");
      setExportIncludeRef(Boolean(nextConfig.preferences.exportIncludeRef));
    }
  }, []);

  const settingsSync = useWorkspaceSettingsSync({
    userId,
    hydrated,
    currentSettings: currentWorkspaceSettings,
    onApplySettings: applyWorkspaceSettings,
    showMessage,
  });

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadLatestProject().then((saved) => {
      if (!active) return;
      startTransition(() => {
        if (saved) {
          setProject(saved);
          setSelectedId(saved.parts[0]?.id || "");
          if (saved.placements?.length) {
            const expectedIds = saved.parts
              .filter((p) => p.included !== false)
              .flatMap((p) => Array.from({ length: Math.max(1, p.quantity || 1) }, (_, i) => `${p.id}:${i + 1}`));
            const validation = validatePlacements(saved.placements, saved.sheet, saved.settings?.gapMm ?? 2, {
              expectedIds,
              unplaced: saved.unplaced || [],
              kerfMm: saved.settings?.kerfMm ?? 0,
              clearanceMode: saved.settings?.clearanceMode ?? "gap",
              holePacking: Boolean(saved.settings?.holePacking),
              lockedInstances: saved.lockedInstances || {},
              revision: saved.revision,
              settingsHash: computeSettingsHash(saved.sheet, saved.settings || {}),
            });
            setResult({ placements: saved.placements, unplaced: saved.unplaced || [], usedSheets: 1, validation });
          }
        }
        setHydrated(true);
      });
    });
  return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      saveAutosave(project);
    }, 300);
  return () => window.clearTimeout(timer);
  }, [hydrated, project]);

  const pushHistory = useCallback((snapProject, snapResult) => {
    const h = historyRef.current;
    const next = {
      past: [...h.past.slice(-24), { project: snapProject, result: snapResult }],
      future: [],
    };
    historyRef.current = next;
    setHistory(next);
  }, []);

  const commitProject = useCallback(
    (updater, recordHistory = true) => {
      const current = projectRef.current;
      const nextBase = typeof updater === "function" ? updater(current) : { ...current, ...updater };
      const next = {
        ...nextBase,
        revision: (current.revision ?? 0) + 1,
        updatedAt: new Date().toISOString(),
      };
      if (recordHistory) {
        pushHistory(current, resultRef.current);
      }
      projectRef.current = next;
      setProject(next);
    },
    [pushHistory],
  );

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (!h.past.length) return;
    const previous = h.past[h.past.length - 1];
    const currentSnap = { project: projectRef.current, result: resultRef.current };
    const nextHistory = {
      past: h.past.slice(0, -1),
      future: [currentSnap, ...h.future],
    };
    historyRef.current = nextHistory;
    projectRef.current = previous.project;
    resultRef.current = previous.result;
    setHistory(nextHistory);
    setProject(previous.project);
    setResult(previous.result);
    showMessage("Undid last change.", "info");
  }, [showMessage]);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (!h.future.length) return;
    const next = h.future[0];
    const currentSnap = { project: projectRef.current, result: resultRef.current };
    const nextHistory = {
      past: [...h.past, currentSnap],
      future: h.future.slice(1),
    };
    historyRef.current = nextHistory;
    projectRef.current = next.project;
    resultRef.current = next.result;
    setHistory(nextHistory);
    setProject(next.project);
    setResult(next.result);
    showMessage("Redid change.", "info");
  }, [showMessage]);

  // Non-passive wheel listener so Ctrl+Wheel / pinch zooms ONLY the sheet canvas, never the web page
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setZoom((v) => Math.round(Math.max(50, Math.min(1600, v * factor))));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
  return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const includedParts = useMemo(() => project.parts.filter((part) => part.included), [project.parts]);
  const displayUnit = project.settings?.displayUnit === "in" ? "in" : "mm";
  const unitFactor = displayUnit === "in" ? MM_PER_INCH : 1;
  const toDisplay = useCallback(
    (mmVal, decimals = displayUnit === "in" ? 3 : 2) => {
      if (!Number.isFinite(mmVal)) return 0;
      return Number((mmVal / unitFactor).toFixed(decimals));
    },
    [displayUnit, unitFactor],
  );
  const fromDisplay = useCallback(
    (displayVal) => {
      const n = Number(displayVal);
      return Number.isFinite(n) ? n * unitFactor : 0;
    },
    [unitFactor],
  );
  const partColorMap = useMemo(() => {
    const map = new Map();
    project.parts.forEach((part, idx) => map.set(part.id, getPartColor(idx)));
    return map;
  }, [project.parts]);
  const includedCount = includedParts.reduce((sum, part) => sum + (part.quantity || 1), 0);

  const evaluateSheetFit = useCallback((sheetObj, partsList, rotationPolicy) => {
    const margin = sheetObj.marginMm ?? 0;
    const usableW = Math.max(0, (sheetObj.widthMm ?? 0) - 2 * margin);
    const usableH = Math.max(0, (sheetObj.heightMm ?? 0) - 2 * margin);
    const allowRotate = (rotationPolicy ?? "90") !== "0";

    let offendingPart = null;
    let widthError = false;
    let heightError = false;
    let minSheetW = 0;
    let minSheetH = 0;

    for (const part of partsList) {
      if (part.included === false) continue;
      const w = part.widthMm || 0;
      const h = part.heightMm || 0;
      const fitsNormal = w <= usableW + 1e-6 && h <= usableH + 1e-6;
      const fitsRotated = allowRotate && h <= usableW + 1e-6 && w <= usableH + 1e-6;
      if (fitsNormal || fitsRotated) continue;

      const reqWNormal = w + 2 * margin;
      const reqHNormal = h + 2 * margin;
      const reqWRot = allowRotate ? h + 2 * margin : Infinity;
      const reqHRot = allowRotate ? w + 2 * margin : Infinity;

      const pickRotated = allowRotate && Math.max(0, reqWRot - sheetObj.widthMm) + Math.max(0, reqHRot - sheetObj.heightMm) <
        Math.max(0, reqWNormal - sheetObj.widthMm) + Math.max(0, reqHNormal - sheetObj.heightMm);

      const reqW = pickRotated ? reqWRot : reqWNormal;
      const reqH = pickRotated ? reqHRot : reqHNormal;

      if (reqW > sheetObj.widthMm + 1e-6) {
        widthError = true;
        if (reqW > minSheetW) minSheetW = reqW;
      }
      if (reqH > sheetObj.heightMm + 1e-6) {
        heightError = true;
        if (reqH > minSheetH) minSheetH = reqH;
      }
      if (!offendingPart) offendingPart = part;
    }

    return { widthError, heightError, offendingPart, minSheetW, minSheetH, usableW, usableH };
  }, []);

  const sheetFit = useMemo(
    () => evaluateSheetFit(project.sheet, includedParts, project.settings?.rotationPolicy),
    [evaluateSheetFit, project.sheet, includedParts, project.settings?.rotationPolicy],
  );
  const selectedPart = project.parts.find((part) => part.id === selectedId);
  const selectedPlacement = useMemo(
    () => result?.placements?.find((p) => p.instanceId === selectedInstanceId) || null,
    [result, selectedInstanceId],
  );
  const selectedPlacementPart = useMemo(
    () => (selectedPlacement ? project.parts.find((p) => p.id === selectedPlacement.partId) : null),
    [selectedPlacement, project.parts],
  );

  const metrics = useMemo(() => computeSheetMetrics(project, result), [project, result]);
  const currentSheetMetrics = metrics.sheets[activeSheetIndex] || metrics.sheets[0];

  const isValidationCurrent = useMemo(() => {
    if (!result?.validation) return false;
    if (result.validation.revision != null && result.validation.revision !== project.revision) return false;
    const curHash = computeSettingsHash(project.sheet, project.settings || {});
    if (result.validation.settingsHash && result.validation.settingsHash !== curHash) return false;
    return result.validation.passed;
  }, [result, project.revision, project.sheet, project.settings]);

  const invalidInstanceIds = useMemo(() => {
    const set = new Set();
    for (const err of result?.validation?.errors || []) {
      const match = err.match(/^([^\s]+)/);
      if (match) set.add(match[1]);
    }
    return set;
  }, [result]);

  const collisionItems = useMemo(() => {
    const errs = result?.validation?.errors || [];
    const labelForId = (instId) => {
      const [partId, copy] = String(instId).split(":");
      const part = project.parts.find((p) => p.id === partId);
      if (!part) return instId;
      return copy && (part.quantity || 1) > 1 ? `${part.name} #${copy}` : part.name;
    };
    return errs.map((err, idx) => {
      const match = err.match(/^([^\s]+)/);
      const primaryId = match ? match[1] : "";
      // Replace UUID:copy tokens in the error string with human-readable part names
      const readable = err.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?::\d+)?/gi, (tok) =>
        labelForId(tok),
      );
      return { id: idx, instanceId: primaryId, message: readable };
    });
  }, [result, project.parts]);

  const appendImportedItems = useCallback(
    (imported, fileName, { replace = true } = {}) => {
      const sourceRecord = { ...imported.source, id: crypto.randomUUID() };
      const stagedItems = imported.items.map((item) => ({ ...item, included: false }));
      commitProject((cur) => ({
        ...cur,
        sources: replace ? [sourceRecord] : [...cur.sources, sourceRecord],
        parts: replace ? stagedItems : [...cur.parts, ...stagedItems],
      }));
      if (stagedItems.length) setSelectedId(stagedItems[0].id);
      else setSelectedId("");
      setSelectedInstanceId("");
      setActivePanel("parts");
      setResult(null);
      const warnText = imported.warnings?.slice(1).join("\n") || "";
      showMessage(
        `Imported ${stagedItems.length} part(s) from ${fileName}. Select parts or click "Select all", then configure Settings to nest.${warnText ? `\n${warnText}` : ""}`,
        warnText ? "warning" : "success",
      );
    },
    [commitProject, showMessage],
  );

  async function handleFiles(files) {
    const selectedFiles = Array.from(files || []);
    if (!selectedFiles.length) return;
    showMessage("");
    setBusy(true);

    try {
      if (selectedFiles.length === 1 && selectedFiles[0].name.toLowerCase().endsWith(".dottnest")) {
        const file = selectedFiles[0];
        const restored = parseProject(await file.text());
        setProject(restored);
        setHistory({ past: [], future: [] });
        setSelectedId(restored.parts[0]?.id || "");
        setResult(null);
        showMessage(`Opened ${file.name}.`, "success");
        return;
      }

      for (let i = 0; i < selectedFiles.length; i += 1) {
        const file = selectedFiles[i];
        const replace = i === 0;
        const ext = file.name.split(".").at(-1)?.toLowerCase();
        if (ext === "svg") {
          const imported = await inspectSvgFile(file, { toleranceMm: project.settings?.toleranceMm ?? 0.05 });
          if (imported.needsUnitReview) {
            setUnitPrompt({ file, format: "svg", unit: "px" });
          } else {
            appendImportedItems(imported, file.name, { replace });
          }
        } else if (ext === "dxf") {
      
    try {
            const imported = await inspectDxfFile(file, {
              toleranceMm: project.settings?.toleranceMm ?? 0.05,
              stitchLines: true,
            });
            appendImportedItems(imported, file.name, { replace });
          } catch (err) {
            if (/units are missing/i.test(err.message)) {
              setUnitPrompt({ file, format: "dxf", unit: "mm" });
            } else {
              throw err;
            }
          }
        } else {
          showMessage(
            `${file.name}: Unsupported format "${ext}". Supported formats are SVG and ASCII DXF.`,
            "error",
          );
        }
      }
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "The file could not be imported.", "error");
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function confirmUnitPrompt() {
    if (!unitPrompt) return;
    setBusy(true);

    try {
      const { file, format, unit } = unitPrompt;
      const imported =
        format === "svg"
          ? await inspectSvgFile(file, { overrideUnit: unit, toleranceMm: project.settings?.toleranceMm ?? 0.05 })
          : await inspectDxfFile(file, {
              overrideUnit: unit,
              toleranceMm: project.settings?.toleranceMm ?? 0.05,
              stitchLines: true,
            });
      setUnitPrompt(null);
      appendImportedItems(imported, file.name);
    } catch (err) {
      showMessage(err instanceof Error ? err.message : "Import failed.", "error");
    } finally {
      setBusy(false);
    }
  }

  const revalidatePlacements = useCallback(
    (nextPlacements, nextUnplaced, nextProject) => {
      const expectedIds = nextProject.parts
        .filter((p) => p.included !== false)
        .flatMap((p) => Array.from({ length: Math.max(1, p.quantity || 1) }, (_, i) => `${p.id}:${i + 1}`));
      return validatePlacements(nextPlacements, nextProject.sheet, nextProject.settings?.gapMm ?? 2, {
        expectedIds,
        unplaced: nextUnplaced,
        kerfMm: nextProject.settings?.kerfMm ?? 0,
        clearanceMode: nextProject.settings?.clearanceMode ?? "gap",
        holePacking: Boolean(nextProject.settings?.holePacking),
        lockedInstances: nextProject.lockedInstances || {},
        revision: nextProject.revision,
        settingsHash: computeSettingsHash(nextProject.sheet, nextProject.settings || {}),
      });
    },
    [],
  );

  const runNesting = useCallback(() => {
    if (!includedParts.length) {
      showMessage("Import a supported design and include at least one part first.", "warning");
      return;
    }
    const jobId = crypto.randomUUID();
    const inputRevision = project.revision;
    const settingsHash = computeSettingsHash(project.sheet, project.settings || {});
    preNestSnapshotRef.current = { project, result };
    latestBestRef.current = null;
    const budgetMode = project.settings?.budgetMode || "fast";
    const maxTrials = budgetMode === "thorough" ? 48 : budgetMode === "balanced" ? 24 : 8;
    setBusy(true);
    setNestingJob({ jobId, elapsedMs: 0, evaluations: 0, placedCount: 0, maxTrials });
    showMessage("");

    const finishWithResult = (next) => {
      const validation = {
        ...next.validation,
        revision: inputRevision,
        settingsHash,
      };
      const enriched = { ...next, validation };
      pushHistory(project, result);
      setResult(enriched);
      setProject((cur) => ({
        ...cur,
        placements: enriched.placements,
        unplaced: enriched.unplaced,
      }));
      setActiveSheetIndex(0);
      setBusy(false);
      setNestingJob(null);
      showMessage(
        validation.passed
          ? `Placed ${enriched.placements.length} part(s) across ${enriched.usedSheets || 1} sheet(s) · ${enriched.evaluations} trial(s) in ${enriched.elapsedMs} ms.`
          : `Validation failed: ${validation.errors.join(" ")}`,
        validation.passed ? "success" : "error",
      );
    };

    try {
      const worker = new Worker(new URL("../../workers/nesting.worker.js", import.meta.url), { type: "module" });
      workerRef.current = worker;
      worker.onmessage = (event) => {
        const data = event.data;
        if (!data || data.jobId !== jobId) return;
        if (data.type === "progress") {
          setNestingJob((prev) => ({
            jobId,
            maxTrials: prev?.maxTrials || maxTrials,
            elapsedMs: data.elapsedMs,
            evaluations: data.evaluations,
            placedCount: data.placedCount,
          }));
        } else if (data.type === "best") {
          latestBestRef.current = {
            placements: data.placements,
            unplaced: data.unplaced,
            usedSheets: data.usedSheets,
            evaluations: 1,
            elapsedMs: 0,
          };
          setResult((prev) => ({
            ...(prev || {}),
            placements: data.placements,
            unplaced: data.unplaced,
            usedSheets: data.usedSheets,
          }));
        } else if (data.type === "done") {
          worker.terminate();
          workerRef.current = null;
          finishWithResult(data.result);
        } else if (data.type === "cancelled") {
          worker.terminate();
          workerRef.current = null;
          if (preNestSnapshotRef.current) {
            setProject(preNestSnapshotRef.current.project);
            setResult(preNestSnapshotRef.current.result);
          }
          setBusy(false);
          setNestingJob(null);
          showMessage("Nesting cancelled; previous layout restored.", "info");
        } else if (data.type === "error") {
          worker.terminate();
          workerRef.current = null;
          setBusy(false);
          setNestingJob(null);
          showMessage(data.message || "Nesting worker error.", "error");
        }
      };
      worker.onerror = () => {
        worker.terminate();
        workerRef.current = null;
        // Fallback to synchronous run
        const next = nestPolygons(includedParts, project.sheet, {
          ...(project.settings || {}),
          lockedInstances: project.lockedInstances || {},
        });
        finishWithResult(next);
      };
      worker.postMessage({
        type: "start",
        jobId,
        inputRevision,
        parts: includedParts,
        sheet: project.sheet,
        settings: {
          ...(project.settings || {}),
          maxSheets: (project.settings?.sheetMode || "auto") === "auto" ? 100 : (project.settings?.maxSheets ?? 1),
          lockedInstances: project.lockedInstances || {},
        },
      });
    } catch {
      const next = nestPolygons(includedParts, project.sheet, {
        ...(project.settings || {}),
        maxSheets: (project.settings?.sheetMode || "auto") === "auto" ? 100 : (project.settings?.maxSheets ?? 1),
        lockedInstances: project.lockedInstances || {},
      });
      finishWithResult(next);
    }
  }, [includedParts, project, pushHistory, result, showMessage]);

  const stopKeepBest = () => {
    if (!nestingJob) return;
    if (!latestBestRef.current) {
      showMessage("Still searching for the first valid layout…", "info");
      return;
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    const best = latestBestRef.current;
    latestBestRef.current = null;
    const nextProject = {
      ...projectRef.current,
      placements: best.placements,
      unplaced: best.unplaced,
      revision: projectRef.current.revision + 1,
      updatedAt: new Date().toISOString(),
    };
    const validation = revalidatePlacements(best.placements, best.unplaced, nextProject);
    setProject(nextProject);
    setResult({
      placements: best.placements,
      unplaced: best.unplaced,
      usedSheets: best.usedSheets || 1,
      validation,
    });
    setActiveSheetIndex(0);
    setBusy(false);
    setNestingJob(null);
    showMessage(`Stopped and kept best layout (${best.placements.length} part(s) placed).`, "info");
  };

  const cancelNesting = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    if (preNestSnapshotRef.current) {
      setProject(preNestSnapshotRef.current.project);
      setResult(preNestSnapshotRef.current.result);
      preNestSnapshotRef.current = null;
    }
    setBusy(false);
    setNestingJob(null);
    showMessage("Nesting cancelled; previous layout restored.", "info");
  };

  const handleMovePlacement = useCallback(
    (instanceId, nextX, nextY, commit) => {
      const prev = resultRef.current;
      if (!prev?.placements) return;
      const curProject = projectRef.current;
      if (!commit && !dragStartResultRef.current) {
        dragStartResultRef.current = prev;
      }
      if (commit) {
        const snapshot = dragStartResultRef.current;
        dragStartResultRef.current = null;
        if (snapshot) {
          pushHistory(curProject, snapshot);
        }
      }
      const placements = prev.placements.map((p) => {
        if (p.instanceId !== instanceId) return p;
        if (nextX == null || nextY == null) return p;
        const part = curProject.parts.find((item) => item.id === p.partId);
        if (!part) return p;
        const geom = transformPartPolygon(part, nextX, nextY, p.rotationDeg, p.mirrored);
        return { ...p, xMm: nextX, yMm: nextY, ...geom };
      });
      if (!commit) {
        const nextResult = { ...prev, placements };
        resultRef.current = nextResult;
        setResult(nextResult);
        return;
      }
      const validation = revalidatePlacements(placements, prev.unplaced || [], curProject);
      setCollisionDismissed(false);
      if (validation.passed) showMessage("");
      const nextResult = { ...prev, placements, validation };
      resultRef.current = nextResult;
      setResult(nextResult);
    },
    [pushHistory, revalidatePlacements, showMessage],
  );

  const toggleLockAll = useCallback(() => {
    if (!result?.placements?.length) return;
    const allLocked = result.placements.every((p) => p.locked);
    const nextLocked = !allLocked;
    pushHistory(project, result);
    const nextLocks = {};
    if (nextLocked) {
      for (const p of result.placements) {
        nextLocks[p.instanceId] = {
          sheetIndex: p.sheetIndex ?? 0,
          xMm: p.xMm,
          yMm: p.yMm,
          rotationDeg: p.rotationDeg,
          mirrored: Boolean(p.mirrored),
        };
      }
    }
    const nextPlacements = result.placements.map((p) => ({ ...p, locked: nextLocked }));
    setProject((cur) => ({ ...cur, lockedInstances: nextLocks, revision: cur.revision + 1 }));
    setResult((prev) => ({ ...prev, placements: nextPlacements }));
    showMessage(nextLocked ? "Locked all placed parts so they cannot move." : "Unlocked all placed parts.", "info");
  }, [result, project, pushHistory, showMessage]);

  const updateKeepOutRect = useCallback(
    (keepOutId, x, y, w, h, commit = true) => {
      const curProject = projectRef.current;
      if (!commit && !keepOutDragStartRef.current) {
        keepOutDragStartRef.current = curProject;
      }
      const updater = (cur) => ({
        ...cur,
        sheet: {
          ...cur.sheet,
          keepOuts: (cur.sheet.keepOuts || []).map((ko) => {
            if (ko.id !== keepOutId) return ko;
            if (x == null || y == null || w == null || h == null) return ko;
            const sheetW = cur.sheet.widthMm || 100;
            const sheetH = cur.sheet.heightMm || 100;
            const safeW = Math.min(sheetW, Math.max(5, w));
            const safeH = Math.min(sheetH, Math.max(5, h));
            const cx = Math.max(0, Math.min(sheetW - safeW, x));
            const cy = Math.max(0, Math.min(sheetH - safeH, y));
            return {
              ...ko,
              points: [
                { x: cx, y: cy },
                { x: cx + safeW, y: cy },
                { x: cx + safeW, y: cy + safeH },
                { x: cx, y: cy + safeH },
              ],
            };
          }),
        },
      });
      if (commit) {
        const snap = keepOutDragStartRef.current || curProject;
        keepOutDragStartRef.current = null;
        pushHistory(snap, resultRef.current);
        const nextProject = {
          ...updater(curProject),
          revision: (curProject.revision ?? 0) + 1,
          updatedAt: new Date().toISOString(),
        };
        projectRef.current = nextProject;
        setProject(nextProject);
        const prevResult = resultRef.current;
        if (prevResult?.placements) {
          const validation = revalidatePlacements(prevResult.placements, prevResult.unplaced || [], nextProject);
          setCollisionDismissed(false);
          if (validation.passed) showMessage("");
          const nextResult = { ...prevResult, validation };
          resultRef.current = nextResult;
          setResult(nextResult);
        }
      } else {
        const nextProject = updater(curProject);
        projectRef.current = nextProject;
        setProject(nextProject);
      }
    },
    [pushHistory, revalidatePlacements, showMessage],
  );

  const transformSelectedPlacement = useCallback(
    (deltaRotDeg = 0, toggleMirror = false, toggleLock = false, dx = 0, dy = 0) => {
      if (!selectedInstanceId || !result?.placements) return;
      const target = result.placements.find((p) => p.instanceId === selectedInstanceId);
      if (!target) return;
      const part = project.parts.find((item) => item.id === target.partId);
      if (!part) return;

      if (toggleLock) {
        const nextLocked = !target.locked;
        const nextLocks = { ...(project.lockedInstances || {}) };
        if (nextLocked) {
          nextLocks[target.instanceId] = {
            sheetIndex: target.sheetIndex ?? 0,
            xMm: target.xMm,
            yMm: target.yMm,
            rotationDeg: target.rotationDeg,
            mirrored: Boolean(target.mirrored),
          };
        } else {
          delete nextLocks[target.instanceId];
        }
        commitProject((cur) => ({ ...cur, lockedInstances: nextLocks }));
        setResult((prev) => {
          const placements = prev.placements.map((p) =>
            p.instanceId === target.instanceId ? { ...p, locked: nextLocked } : p,
          );
          return { ...prev, placements };
        });
        return;
      }

      if (target.locked) {
        showMessage("This placement is locked. Press L to unlock before moving or rotating.", "warning");
        return;
      }

      const nextRot = ((target.rotationDeg ?? 0) + deltaRotDeg + 360) % 360;
      const nextMirror = toggleMirror
        ? project.settings?.allowMirror || part.allowMirror
          ? !target.mirrored
          : target.mirrored
        : Boolean(target.mirrored);
      const nextX = target.xMm + dx;
      const nextY = target.yMm + dy;
      const geom = transformPartPolygon(part, nextX, nextY, nextRot, nextMirror);

      const curResult = resultRef.current;
      const curProject = projectRef.current;
      pushHistory(curProject, curResult);
      const placements = curResult.placements.map((p) =>
        p.instanceId === target.instanceId
          ? { ...p, xMm: nextX, yMm: nextY, rotationDeg: nextRot, mirrored: nextMirror, ...geom }
          : p,
      );
      const validation = revalidatePlacements(placements, curResult.unplaced || [], curProject);
      setCollisionDismissed(false);
      if (validation.passed) showMessage("");
      const nextResult = { ...curResult, placements, validation };
      resultRef.current = nextResult;
      setResult(nextResult);
    },
    [selectedInstanceId, result, project, commitProject, pushHistory, revalidatePlacements, showMessage],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        document.activeElement?.isContentEditable
      ) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === "i" && !busy) {
        e.preventDefault();
        fileInputRef.current?.click();
      } else if (mod && key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (key === "y" || (key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      } else if (mod && key === "s") {
        e.preventDefault();
        downloadText(`${project.name || "dott-nest"}.dottnest`, serializeProject(project), "application/json");
      } else if (mod && key === "e") {
        e.preventDefault();
        setExportModalOpen(true);
      } else if (mod && e.key === "Enter") {
        e.preventDefault();
        runNesting();
      } else if (e.key === "?") {
        setShortcutsOpen((v) => !v);
      } else if (e.key === "Escape") {
        setShortcutsOpen(false);
        setExportModalOpen(false);
        setSelectedInstanceId("");
      } else if (e.key.toLowerCase() === "g" && !mod) {
        setGrid((v) => !v);
      } else if (e.key.toLowerCase() === "r" && !mod && selectedInstanceId) {
        e.preventDefault();
        transformSelectedPlacement(e.shiftKey ? -90 : 90);
      } else if (e.key.toLowerCase() === "m" && !mod && selectedInstanceId) {
        e.preventDefault();
        transformSelectedPlacement(0, true);
      } else if (e.key.toLowerCase() === "l" && !mod && selectedInstanceId) {
        e.preventDefault();
        transformSelectedPlacement(0, false, true);
      } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) && selectedInstanceId) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        transformSelectedPlacement(0, false, false, dx, dy);
      }
    };
    window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, project, runNesting, selectedInstanceId, transformSelectedPlacement, busy]);

  function addKeepOutRect() {
    const x = 10;
    const y = 10;
    const w = Math.min(100, project.sheet.widthMm * 0.2);
    const h = Math.min(100, project.sheet.heightMm * 0.2);
    const nextKo = {
      id: crypto.randomUUID(),
      name: `Keep-out ${(project.sheet.keepOuts?.length || 0) + 1}`,
      points: [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ],
    };
    commitProject((cur) => ({
      ...cur,
      sheet: { ...cur.sheet, keepOuts: [...(cur.sheet.keepOuts || []), nextKo] },
    }));
    setSelectedKeepOutId(nextKo.id);
    setActivePanel("keepout");
    setResult(null);
  }

  function executeExport() {
    if (!result?.placements?.length) {
      showMessage("Nothing placed to export. Run nesting first.", "warning");
      return;
    }
    const isPreviewFormat = exportFormat === "png" || exportFormat === "jpg" || exportFormat === "json" || exportFormat === "csv";
    let activeValidation = result.validation;
    if (!isPreviewFormat && !isValidationCurrent) {
      activeValidation = revalidatePlacements(result.placements, result.unplaced || [], project);
      setResult((prev) => (prev ? { ...prev, validation: activeValidation } : prev));
    }
    if (!isPreviewFormat && !activeValidation?.passed) {
      const details = activeValidation?.errors?.length ? ` ${activeValidation.errors[0]}` : "";
      showMessage(`Layout validation failed:${details}`, "error");
      return;
    }
    if (!isPreviewFormat && result.unplaced?.length) {
      const ok = window.confirm(
        `${result.unplaced.length} requested instance(s) are unplaced. Export only the ${result.placements.length} placed part(s)?`,
      );
      if (!ok) return;
    }

    const rawBase = (exportFileName || project.name || "dott-nest-layout")
      .trim()
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "dott-nest-layout";
    const baseName = rawBase.toLowerCase();

    if (sheetCount > 1 && exportScope === "all") {
      const files = Array.from({ length: sheetCount }, (_, i) => {
        const sheetNum = String(i + 1).padStart(2, "0");
        if (exportFormat === "svg") {
          return {
            name: `${baseName}-sheet-${sheetNum}.svg`,
            content: exportSheetToSvg(project, result.placements, i, {
              includeSheetReference: exportIncludeRef,
            }),
          };
        }
        return {
          name: `${baseName}-sheet-${sheetNum}.dxf`,
          content: exportSheetToDxf(project, result.placements, i),
        };
      });
      const zipBytes = buildZipArchive(files);
      const blob = new Blob([zipBytes], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}-all-sheets.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showMessage(`Exported all ${sheetCount} sheets as ${exportFormat.toUpperCase()} in a ZIP archive.`, "success");
    } else if (sheetCount > 1 && exportScope === "selected") {
      const chosenIndices = exportSelectedSheets
        .filter((i) => i >= 0 && i < sheetCount)
        .sort((a, b) => a - b);
      if (!chosenIndices.length) {
        showMessage("Select at least one sheet to download.", "warning");
        return;
      }
      for (const i of chosenIndices) {
        const sheetNum = String(i + 1).padStart(2, "0");
        if (exportFormat === "svg") {
          const svg = exportSheetToSvg(project, result.placements, i, {
            includeSheetReference: exportIncludeRef,
          });
          downloadText(`${baseName}-sheet-${sheetNum}.svg`, svg, "image/svg+xml");
        } else {
          const dxf = exportSheetToDxf(project, result.placements, i);
          downloadText(`${baseName}-sheet-${sheetNum}.dxf`, dxf, "application/dxf");
        }
      }
      showMessage(
        `Downloaded ${chosenIndices.length} ${exportFormat.toUpperCase()} file(s) (Sheet ${chosenIndices.map((i) => i + 1).join(", ")}).`,
        "success",
      );
    } else if (exportFormat === "svg") {
      const svg = exportSheetToSvg(project, result.placements, activeSheetIndex, {
        includeSheetReference: exportIncludeRef,
      });
      downloadText(`${baseName}-sheet-${activeSheetIndex + 1}.svg`, svg, "image/svg+xml");
      showMessage(`Exported Sheet ${activeSheetIndex + 1} as SVG in millimetres.`, "success");
    } else if (exportFormat === "dxf") {
      const dxf = exportSheetToDxf(project, result.placements, activeSheetIndex);
      downloadText(`${baseName}-sheet-${activeSheetIndex + 1}.dxf`, dxf, "application/dxf");
      showMessage(`Exported Sheet ${activeSheetIndex + 1} as ASCII R2000 DXF (mm, y-up).`, "success");
    }
    setExportModalOpen(false);
  }

  function updatePart(id, changes) {
    commitProject((cur) => ({
      ...cur,
      parts: cur.parts.map((part) => (part.id === id ? { ...part, ...changes } : part)),
    }));
    setResult(null);
  }

  function applyBulkQuantity(mode = bulkMode) {
    const trimmed = String(bulkQty).trim();
    const parsed = Number(trimmed);
    if (!trimmed || !Number.isFinite(parsed) || parsed < 1) {
      showMessage("Enter a valid quantity (1 or higher) before clicking Apply.", "warning");
      return;
    }
    const qty = Math.max(1, Math.min(500, Math.round(parsed)));
    setBulkQty(String(qty));
    const applyToSelectedOnly = includedCount > 0;
    const targetCount = applyToSelectedOnly ? includedCount : project.parts.length;
    if (!targetCount) return;
    commitProject((cur) => ({
      ...cur,
      parts: cur.parts.map((part) => {
        if (applyToSelectedOnly && part.included === false) return part;
        const nextQty =
          mode === "multiply"
            ? Math.min(500, Math.max(1, (part.quantity || 1) * qty))
            : mode === "subtract"
              ? Math.max(1, (part.quantity || 1) - qty)
              : qty;
        return { ...part, quantity: nextQty };
      }),
    }));
    setResult(null);
    const scopeLabel = applyToSelectedOnly ? `${targetCount} selected part(s)` : `all ${targetCount} part(s)`;
    showMessage(
      mode === "multiply"
        ? `Multiplied quantity by ${qty}× for ${scopeLabel}.`
        : mode === "subtract"
          ? `Reduced quantity by ${qty} for ${scopeLabel}.`
          : `Set quantity to ${qty} for ${scopeLabel}.`,
      "success",
    );
  }

  function duplicatePart(part) {
    const copy = {
      ...part,
      id: crypto.randomUUID(),
      name: `${part.name} (copy)`,
    };
    commitProject((cur) => ({
      ...cur,
      parts: [...cur.parts, copy],
    }));
    setSelectedId(copy.id);
    setResult(null);
  }

  function deletePart(id) {
    commitProject((cur) => ({
      ...cur,
      parts: cur.parts.filter((p) => p.id !== id),
    }));
    if (selectedId === id) setSelectedId("");
    setResult(null);
  }

  const loadSampleLetters = async () => {
    const sampleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="320mm" height="120mm" viewBox="0 0 320 120">
      <path id="Letter-A" fill-rule="evenodd" d="M 20 100 L 50 15 L 70 15 L 100 100 L 82 100 L 75 78 L 45 78 L 38 100 Z M 50 62 L 70 62 L 60 32 Z" />
      <path id="Letter-B" fill-rule="evenodd" d="M 120 15 L 165 15 C 185 15 192 28 192 40 C 192 50 185 57 175 60 C 188 63 196 72 196 84 C 196 98 184 105 164 105 L 120 105 Z M 138 30 L 138 52 L 162 52 C 171 52 175 48 175 41 C 175 34 171 30 162 30 Z M 138 66 L 138 90 L 164 90 C 174 90 179 86 179 78 C 179 70 174 66 164 66 Z" />
      <path id="Letter-O" fill-rule="evenodd" d="M 255 15 C 282 15 298 34 298 60 C 298 86 282 105 255 105 C 228 105 212 86 212 60 C 212 34 228 15 255 15 Z M 255 32 C 239 32 230 44 230 60 C 230 76 239 88 255 88 C 271 88 280 76 280 60 C 280 44 271 32 255 32 Z" />
    </svg>`;
    const file = new File([sampleSvg], "sample-letters-ABO.svg", { type: "image/svg+xml" });
    await handleFiles([file]);
  };

  function resetProject() {
    if (project.parts.length && !window.confirm("Start a new project and clear the current workspace?")) return;
    const fresh = createProject();
    setProject(fresh);
    setHistory({ past: [], future: [] });
    setSelectedId("");
    setSelectedInstanceId("");
    setResult(null);
    showMessage("New project created.", "info");
  }

  const sheetCount = Math.max(1, metrics.sheetCount || 1);

  const startResize = useCallback((startClientX) => {
    setResizingSide("left");
    const startW = leftSidebarW;
    const onMove = (e) => {
      const delta = e.clientX - startClientX;
      setLeftSidebarW(clampSidebarWidth(startW + delta));
    };
    const onUp = () => {
      setResizingSide(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }, [leftSidebarW]);

  return (
    <>
      <section className="phase2-mobile-gate" aria-label="Desktop workspace required">
        <header className="phase2-mobile-gate-top">
          <Link href="/" aria-label="DottNest Home">
            <Image
              src="/dottnest-wordmark.png"
              alt="DottNest"
              width={148}
              height={21}
              style={{ width: 148, height: "auto" }}
            />
          </Link>
          <WorkspaceProfileLink name={userName} email={userEmail} />
        </header>

        <div className="phase2-mobile-gate-body">
          <div className="phase2-mobile-gate-card">
            <div className="phase2-mobile-gate-icon" aria-hidden="true">
              <Monitor size={28} />
            </div>
            <span className="phase2-kicker">DESKTOP WORKSPACE</span>
            <h1>Open DottNest Workspace on a desktop or laptop</h1>
            <p>
              Precision SVG &amp; DXF nesting, interactive sheet inspection, and keep-out editing are built for larger
              screens (1024px or wider) with mouse or trackpad control.
            </p>
            <ul className="phase2-mobile-gate-list">
              <li>Import SVG &amp; ASCII DXF designs with exact millimetre scale</li>
              <li>Nest up to 4 × 8 ft sheets with Auto N-sheet overflow</li>
              <li>Validate 0 collisions and export production SVG / DXF files</li>
            </ul>
            <div className="phase2-mobile-gate-actions">
              <Link href="/" className="phase2-button phase2-primary">
                <ArrowLeft size={15} /> Back to Home
              </Link>
              <Link href="/help" className="phase2-button phase2-quiet">
                <HelpCircle size={15} /> Help Center
              </Link>
              {(userRole === "ADMIN" || userRole === "OWNER") && (
                <Link href="/admin" className="phase2-button phase2-quiet">
                  <ShieldCheck size={15} /> Admin Console
                </Link>
              )}
            </div>
            {userEmail ? (
              <p className="phase2-mobile-gate-user">
                Signed in as <strong>{userEmail}</strong>
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <main className="phase2-app">
      <nav className="phase2-toolbar" aria-label="Workspace tools">
        <Link className="phase2-button phase2-quiet" href="/" title="Back to home">
          <ArrowLeft size={15} /> Back
        </Link>
        <Link href="/" title="DottNest Home" style={{ display: "inline-flex", alignItems: "center", flex: "none" }}>
          <Image
            src="/dottnest-logo.png"
            alt="DottNest"
            width={28}
            height={28}
            style={{ width: 28, height: 28, display: "block" }}
            priority
          />
        </Link>
        <span className="phase2-divider" />
        <button
          className="phase2-button phase2-import"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          title="Import design (Ctrl+I)"
          style={busy ? { color: "#101217", backgroundColor: "#FAFAF8" } : undefined}
        >
          <FileUp size={16} /> {busy ? "Working…" : "Import SVG / DXF"}
        </button>
        <button
          type="button"
          className="phase2-button phase2-quiet"
          onClick={resetProject}
          title="Start new project"
          aria-label="Start new project"
        >
          <FilePlus2 size={15} /> New
        </button>
        <input
          ref={fileInputRef}
          className="phase2-hidden-input"
          type="file"
          accept=".svg,.dxf,.dottnest,image/svg+xml,application/dxf,application/json"
          multiple
          onChange={(event) => handleFiles(event.target.files)}
        />
        <span className="phase2-divider" />
        <button className="phase2-button phase2-quiet" onClick={undo} disabled={!history.past.length} title="Undo (Ctrl+Z)">
          <Undo2 size={15} />
        </button>
        <button className="phase2-button phase2-quiet" onClick={redo} disabled={!history.future.length} title="Redo (Ctrl+Y)">
          <Redo2 size={15} />
        </button>
        <button
          className={`phase2-button phase2-quiet ${grid ? "phase2-selected" : ""}`}
          onClick={() => setGrid((value) => !value)}
          aria-pressed={grid}
        >
          <Grid2X2 size={15} /> Grid
        </button>
        {result?.placements?.length > 0 && (
          <button
            className={`phase2-button phase2-quiet ${result.placements.every((p) => p.locked) ? "phase2-selected" : ""}`}
            onClick={toggleLockAll}
            title="Lock or unlock all placed parts so they cannot move"
          >
            {result.placements.every((p) => p.locked) ? <Unlock size={14} /> : <Lock size={14} />}
            {result.placements.every((p) => p.locked) ? "Unlock all" : "Lock all"}
          </button>
        )}
        <div className="phase2-toolbar-actions">
          <button
            type="button"
            className="phase2-button phase2-primary"
            onClick={() => setExportModalOpen(true)}
            disabled={!result?.placements?.length}
            title={
              result?.placements?.length
                ? "Export cut files (Ctrl+E)"
                : "Run nesting first before exporting"
            }
          >
            <Download size={15} /> Export
          </button>
          {(userRole === "ADMIN" || userRole === "OWNER") && (
            <Link
              href="/admin"
              className="phase2-button phase2-quiet"
              title="Open Admin Console"
            >
              <ShieldCheck size={15} /> Admin
            </Link>
          )}
          <WorkspaceProfileLink name={userName} email={userEmail} />
        </div>
      </nav>

      {toasts.length > 0 && (
        <div className="phase2-toast-stack" aria-label="Notifications">
          {toasts.map((toast) => {
            const ToastIcon =
              toast.kind === "error"
                ? ShieldAlert
                : toast.kind === "warning"
                  ? AlertTriangle
                  : toast.kind === "success"
                    ? CheckCircle2
                    : Info;
            const toastTitle =
              toast.kind === "error"
                ? "Error"
                : toast.kind === "warning"
                  ? "Warning"
                  : toast.kind === "success"
                    ? "Success"
                    : "Notice";
            return (
              <div
                key={toast.id}
                className={`phase2-toast phase2-toast-${toast.kind}`}
                role={toast.kind === "error" ? "alert" : "status"}
                aria-live={toast.kind === "error" ? "assertive" : "polite"}
                onMouseEnter={() => pauseToastDismiss(toast.id)}
                onMouseLeave={() => scheduleToastDismiss(toast.id, toast.kind)}
              >
                <span className="phase2-toast-icon" aria-hidden="true">
                  <ToastIcon size={16} />
                </span>
                <div className="phase2-toast-body">
                  <strong>{toastTitle}</strong>
                  <p>{toast.text}</p>
                </div>
                <button
                  type="button"
                  className="phase2-toast-dismiss"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <section
        className="phase2-workspace-rail"
        style={{
          "--left-sidebar-w": `${leftSidebarW}px`,
        }}
      >
        <aside className="phase2-rail" aria-label="Workspace navigation">
          <button
            className={`phase2-rail-btn ${activePanel === "parts" ? "is-active" : ""}`}
            onClick={() => setActivePanel("parts")}
            title="Parts list"
            aria-label="Parts list"
          >
            <Shapes size={18} />
            <span>Parts</span>
            {project.parts.length > 0 && <span className="phase2-rail-badge">{project.parts.length}</span>}
          </button>
          <button
            className={`phase2-rail-btn ${activePanel === "settings" ? "is-active" : ""}`}
            onClick={() => setActivePanel("settings")}
            title="All Nesting Settings"
            aria-label="All Nesting Settings"
          >
            <SlidersHorizontal size={18} />
            <span>Settings</span>
          </button>
          <button
            className={`phase2-rail-btn ${activePanel === "keepout" ? "is-active" : ""}`}
            onClick={() => setActivePanel("keepout")}
            title="Keep-out Zones"
            aria-label="Keep-out Zones"
          >
            <SquareDashedBottom size={18} />
            <span>Keep-out</span>
            {(project.sheet.keepOuts?.length || 0) > 0 && (
              <span className="phase2-rail-badge">{project.sheet.keepOuts.length}</span>
            )}
          </button>
          <div className="phase2-rail-spacer" />
          <button
            className="phase2-rail-btn phase2-rail-btn-tutorial"
            onClick={() => setTutorialOpen(true)}
            title="Watch workspace tutorial"
            aria-label="Watch workspace tutorial"
          >
            <PlayCircle size={18} />
            <span>Tutorial</span>
          </button>
          <button
            className="phase2-rail-btn phase2-rail-btn-feedback"
            onClick={() => setFeedbackOpen(true)}
            title="Send feedback"
            aria-label="Send feedback"
          >
            <MessageSquarePlus size={18} />
            <span>Feedback</span>
          </button>
          <button
            className="phase2-rail-btn"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <HelpCircle size={18} />
            <span>Shortcuts</span>
          </button>
          <button
            className="phase2-rail-btn"
            onClick={() =>
              downloadText(`${project.name || "dott-nest"}.dottnest`, serializeProject(project), "application/json")
            }
            title="Save .dottnest backup (Ctrl+S)"
            aria-label="Save project backup"
          >
            <Save size={18} />
            <span>Backup</span>
          </button>
          <button
            className="phase2-rail-btn"
            onClick={() => setExportModalOpen(true)}
            disabled={!result?.placements?.length}
            title="Export layout (Ctrl+E)"
            aria-label="Export layout"
          >
            <Download size={18} />
            <span>Export</span>
          </button>
        </aside>

        <aside id="workspace-sidebar" className={`phase2-parts-panel ${activePanel === "settings" ? "phase2-settings-sidebar" : ""}`}>
          {activePanel === "parts" ? (
            <>
              <div className="phase2-panel-heading phase2-parts-heading">
                <div className="phase2-parts-top-row">
                  {project.sources.length > 0 ? (
                    <div className="phase2-sources-top">
                      {project.sources.map((source, idx) => (
                        <div className="phase2-source" key={source.id}>
                          <span className="phase2-source-dot" />
                          <span className="phase2-source-name" title={source.name}>{source.name}</span>
                          <div className="phase2-source-badges">
                            {idx === 0 && (
                              <span className="phase2-parts-count-pill" title={`${project.parts.length} total parts`}>
                                {project.parts.length} {project.parts.length === 1 ? "part" : "parts"}
                              </span>
                            )}
                            <small>{source.format.toUpperCase()}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="phase2-source">
                      <span className="phase2-source-dot" />
                      <span className="phase2-source-name">Imported parts</span>
                      <div className="phase2-source-badges">
                        <span className="phase2-parts-count-pill">0 parts</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {project.parts.length > 0 && (
                <>
                  <div className="phase2-list-actions">
                    <span>
                      <strong>{includedCount}</strong> selected to nest
                    </span>
                    <button
                      type="button"
                      className="phase2-select-all-btn"
                      onClick={() =>
                        commitProject((cur) => ({
                          ...cur,
                          parts: cur.parts.map((part) => ({ ...part, included: true })),
                        }))
                      }
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      className="phase2-clear-btn"
                      onClick={() =>
                        commitProject((cur) => ({
                          ...cur,
                          parts: cur.parts.map((part) => ({ ...part, included: false })),
                        }))
                      }
                    >
                      Clear
                    </button>
                  </div>
                  <div
                    className={`phase2-bulk-qty ${bulkOpen ? "is-open" : ""}`}
                    title={
                      includedCount > 0
                        ? `Applies to ${includedCount} selected part(s)`
                        : "Applies to all parts"
                    }
                  >
                    <button
                      type="button"
                      className="phase2-bulk-toggle"
                      aria-expanded={bulkOpen}
                      onClick={() => setBulkOpen((v) => !v)}
                    >
                      <span className="phase2-bulk-qty-label">
                        Bulk quantity
                        <span className="phase2-bulk-scope-pill">
                          {includedCount > 0 ? `${includedCount} selected` : "All parts"}
                        </span>
                      </span>
                      <ChevronDown size={15} className={`phase2-bulk-chevron ${bulkOpen ? "is-open" : ""}`} />
                    </button>
                    {bulkOpen && (
                      <div className="phase2-bulk-dropdown">
                        <div className="phase2-bulk-mode-toggle" role="group" aria-label="Quantity mode">
                          <button
                            type="button"
                            className={`phase2-mode-btn ${bulkMode === "set" ? "is-active" : ""}`}
                            onClick={() => setBulkMode("set")}
                          >
                            Exact
                          </button>
                          <button
                            type="button"
                            className={`phase2-mode-btn ${bulkMode === "multiply" ? "is-active" : ""}`}
                            onClick={() => setBulkMode("multiply")}
                          >
                            Multiply ×
                          </button>
                          <button
                            type="button"
                            className={`phase2-mode-btn ${bulkMode === "subtract" ? "is-active" : ""}`}
                            onClick={() => setBulkMode("subtract")}
                          >
                            Reduce −
                          </button>
                        </div>
                        <div className="phase2-bulk-qty-controls">
                          <input
                            type="number"
                            min={1}
                            max={500}
                            className="phase2-bulk-input"
                            placeholder={
                              bulkMode === "multiply"
                                ? "Multiply by (e.g. 2)…"
                                : bulkMode === "subtract"
                                  ? "Reduce by (e.g. 1)…"
                                  : "Set qty (e.g. 4)…"
                            }
                            value={bulkQty}
                            aria-label="Bulk quantity or multiplier"
                            onChange={(e) => setBulkQty(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") applyBulkQuantity(bulkMode);
                            }}
                          />
                          <button
                            type="button"
                            className={`phase2-bulk-btn phase2-bulk-btn-accent ${Number(bulkQty) >= 1 ? "is-ready" : ""}`}
                            onClick={() => applyBulkQuantity(bulkMode)}
                            title={
                              bulkMode === "multiply"
                                ? "Multiply selected quantities"
                                : bulkMode === "subtract"
                                  ? "Reduce selected quantities"
                                  : "Set exact quantity for selected parts"
                            }
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
              <div className="phase2-parts-list">
            {project.parts.map((part) => (
              <div
                key={part.id}
                className="phase2-part-row"
              >
                <input
                  aria-label={`Include ${part.name}`}
                  type="checkbox"
                  checked={part.included}
                  onChange={(event) => updatePart(part.id, { included: event.target.checked })}
                />
                <div className="phase2-part-thumb">
                  <PolygonPreview
                    points={part.points}
                    holes={part.holes}
                    engravePaths={part.engravePaths}
                    color={partColorMap.get(part.id)}
                  />
                </div>
                <div className="phase2-part-body">
                  <div className="phase2-part-top">
                    <strong title={part.name}>{part.name}</strong>
                    <span className="phase2-operation">{part.operation}</span>
                  </div>
                  <div className="phase2-part-meta">
                    {toDisplay(part.widthMm, 2)} × {toDisplay(part.heightMm, 2)} {displayUnit}
                    {part.holes?.length ? ` · ${part.holes.length} hole${part.holes.length > 1 ? "s" : ""}` : ""}
                  </div>
                  <div className="phase2-part-actions">
                    <span className="phase2-quantity" aria-label={`Quantity for ${part.name}`}>
                      <button
                        type="button"
                        aria-label={`Decrease ${part.name} quantity`}
                        disabled={(part.quantity || 1) <= 1}
                        onClick={() => updatePart(part.id, { quantity: Math.max(1, (part.quantity || 1) - 1) })}
                      >
                        −
                      </button>
                      <NumericField
                        min={1}
                        max={500}
                        className="phase2-qty-input"
                        ariaLabel={`Quantity for ${part.name}`}
                        value={part.quantity || 1}
                        onCommit={(num) => updatePart(part.id, { quantity: Math.max(1, Math.min(500, Math.round(num) || 1)) })}
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${part.name} quantity`}
                        onClick={() => updatePart(part.id, { quantity: Math.min(500, (part.quantity || 1) + 1) })}
                      >
                        +
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {!project.parts.length && (
              <div className="phase2-empty-parts">
                <span className="phase2-empty-icon">
                  <FileUp size={19} />
                </span>
                <strong>No parts loaded</strong>
                <p>Import an SVG or ASCII DXF file (or open a .dottnest project) to begin.</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                  <button className="phase2-button phase2-primary" onClick={() => fileInputRef.current?.click()}>
                    Choose file
                  </button>
                  <button className="phase2-button phase2-quiet" onClick={loadSampleLetters}>
                    Load sample (A B O)
                  </button>
                </div>
              </div>
            )}
              </div>
              <div className="phase2-nest-action">
                {includedCount === 0 ? (
                  <div className="phase2-nest-empty-cta">
                    <span>Select at least 1 part to continue</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="phase2-button phase2-primary phase2-nest-button"
                    onClick={() => setActivePanel("settings")}
                  >
                    <span className="phase2-nest-btn-label">Next: Nesting Settings</span>
                    <span className="phase2-nest-btn-meta">
                      <span className="phase2-nest-btn-count">{includedCount}</span>
                      <ArrowRight size={15} />
                    </span>
                  </button>
                )}
              </div>
            </>
          ) : activePanel === "keepout" ? (
            <>
              <div className="phase2-panel-heading">
                <div>
                  <span className="phase2-kicker">EXCLUSION ZONES</span>
                  <h2>
                    Keep-out <span>{project.sheet.keepOuts?.length || 0}</span>
                  </h2>
                </div>
                <button
                  type="button"
                  className="phase2-button phase2-primary"
                  style={{ height: 30, padding: "0 10px", fontSize: 12 }}
                  onClick={addKeepOutRect}
                >
                  + Add
                </button>
              </div>
              <div className="phase2-inspector-scroll">
                {!project.sheet.keepOuts?.length ? (
                  <div className="phase2-empty-parts">
                    <span className="phase2-empty-icon">
                      <SquareDashedBottom size={19} />
                    </span>
                    <strong>No keep-out zones</strong>
                    <p>Block out clamps, fixtures, or damaged areas of your stock sheet. Click a zone on the canvas to drag and measure from edges.</p>
                    <button type="button" className="phase2-button phase2-primary" onClick={addKeepOutRect}>
                      + Add Keep-out Zone
                    </button>
                  </div>
                ) : (
                  <div className="phase2-inspector-section">
                    <span className="phase2-kicker">ZONES ({project.sheet.keepOuts.length})</span>
                    {project.sheet.keepOuts.map((ko) => {
                      const kb = polygonBounds(ko.points);
                      const kx = kb.minX;
                      const ky = kb.minY;
                      const kw = kb.maxX - kb.minX;
                      const kh = kb.maxY - kb.minY;
                      const fromRight = Math.max(0, project.sheet.widthMm - kb.maxX);
                      const fromBottom = Math.max(0, project.sheet.heightMm - kb.maxY);
                      const stepVal = displayUnit === "in" ? "0.1" : "1";
                      const isSel = selectedKeepOutId === ko.id;
                      return (
                        <div
                          key={ko.id}
                          style={{
                            border: isSel ? "1px solid #FB6107" : "1px solid #e5e7eb",
                            background: isSel ? "#fff1e8" : "#FFFFFF",
                            borderRadius: 8,
                            padding: 10,
                            marginBottom: 8,
                            cursor: "pointer",
                          }}
                          onClick={() => setSelectedKeepOutId(ko.id)}
                        >
                          <div className="phase2-check-row" style={{ marginBottom: 6 }}>
                            <strong>{ko.name}</strong>
                            <button
                              type="button"
                              className="phase2-button phase2-quiet"
                              style={{ height: 24, padding: "0 8px" }}
                              onClick={(e) => {
                                e.stopPropagation();
                                commitProject((cur) => ({
                                  ...cur,
                                  sheet: {
                                    ...cur.sheet,
                                    keepOuts: cur.sheet.keepOuts.filter((k) => k.id !== ko.id),
                                  },
                                }));
                                if (selectedKeepOutId === ko.id) setSelectedKeepOutId("");
                                setResult(null);
                              }}
                            >
                              Remove
                            </button>
                          </div>
                          <div className="phase2-keepout-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                            <label>
                              Width ({displayUnit})
                              <NumericField
                                min={0.1}
                                step={stepVal}
                                value={toDisplay(kw)}
                                onCommit={(num) => updateKeepOutRect(ko.id, kx, ky, Math.max(5, fromDisplay(num)), kh, true)}
                              />
                            </label>
                            <label>
                              Height ({displayUnit})
                              <NumericField
                                min={0.1}
                                step={stepVal}
                                value={toDisplay(kh)}
                                onCommit={(num) => updateKeepOutRect(ko.id, kx, ky, kw, Math.max(5, fromDisplay(num)), true)}
                              />
                            </label>
                            <label>
                              From Left ({displayUnit})
                              <NumericField
                                min={0}
                                step={stepVal}
                                value={toDisplay(kx)}
                                onCommit={(num) => updateKeepOutRect(ko.id, Math.max(0, fromDisplay(num)), ky, kw, kh, true)}
                              />
                            </label>
                            <label>
                              From Right ({displayUnit})
                              <NumericField
                                min={0}
                                step={stepVal}
                                value={toDisplay(fromRight)}
                                onCommit={(num) =>
                                  updateKeepOutRect(
                                    ko.id,
                                    Math.max(0, project.sheet.widthMm - kw - fromDisplay(num)),
                                    ky,
                                    kw,
                                    kh,
                                    true,
                                  )
                                }
                              />
                            </label>
                            <label>
                              From Top ({displayUnit})
                              <NumericField
                                min={0}
                                step={stepVal}
                                value={toDisplay(ky)}
                                onCommit={(num) => updateKeepOutRect(ko.id, kx, Math.max(0, fromDisplay(num)), kw, kh, true)}
                              />
                            </label>
                            <label>
                              From Bottom ({displayUnit})
                              <NumericField
                                min={0}
                                step={stepVal}
                                value={toDisplay(fromBottom)}
                                onCommit={(num) =>
                                  updateKeepOutRect(
                                    ko.id,
                                    kx,
                                    Math.max(0, project.sheet.heightMm - kh - fromDisplay(num)),
                                    kw,
                                    kh,
                                    true,
                                  )
                                }
                              />
                            </label>
                          </div>
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
                            {[
                              ["TL", 0, 0],
                              ["TR", Math.max(0, project.sheet.widthMm - kw), 0],
                              ["BL", 0, Math.max(0, project.sheet.heightMm - kh)],
                              ["BR", Math.max(0, project.sheet.widthMm - kw), Math.max(0, project.sheet.heightMm - kh)],
                              ["Center", Math.max(0, (project.sheet.widthMm - kw) / 2), Math.max(0, (project.sheet.heightMm - kh) / 2)],
                            ].map(([lbl, sx, sy]) => (
                              <button
                                key={lbl}
                                type="button"
                                className="phase2-button phase2-quiet"
                                style={{ height: 22, padding: "0 6px", fontSize: 10 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateKeepOutRect(ko.id, sx, sy, kw, kh, true);
                                }}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="phase2-nest-action">
                <button
                  type="button"
                  className="phase2-button phase2-quiet phase2-nest-button"
                  onClick={() => setActivePanel("settings")}
                >
                  <ArrowLeft size={14} /> Back to Settings
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="phase2-panel-heading">
                <div>
                  <span className="phase2-kicker">YOUR WORKSPACE</span>
                  <h2>Sheet, Solver & Export</h2>
                </div>
              </div>
              <div className="phase2-inspector-scroll phase2-settings-scroll">
                <section className="phase2-settings-card">
                <div className="phase2-inspector-section" style={{ borderTop: 0, marginTop: 0 }}>
                  <span className="phase2-settings-group-title"><Layers size={15} aria-hidden="true" /> Material &amp; dimensions</span>
                  <div className="phase2-check-row">
                    <span>Display units</span>
                    <span className="phase2-unit-switch">
                      <label>
                        <input
                          type="radio"
                          name="sidebarDisplayUnit"
                          checked={displayUnit === "in"}
                          onChange={() =>
                            commitProject((cur) => ({
                              ...cur,
                              settings: { ...cur.settings, displayUnit: "in" },
                            }))
                          }
                        />
                        in
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="sidebarDisplayUnit"
                          checked={displayUnit === "mm"}
                          onChange={() =>
                            commitProject((cur) => ({
                              ...cur,
                              settings: { ...cur.settings, displayUnit: "mm" },
                            }))
                          }
                        />
                        mm
                      </label>
                    </span>
                  </div>
                  <div className="phase2-sheet-presets">
                    {[
                      ["4×8 ft (Max)", MAX_SHEET_SHORT_MM, MAX_SHEET_LONG_MM],
                      ["4×4 ft", MAX_SHEET_SHORT_MM, MAX_SHEET_SHORT_MM],
                      ["2×4 ft", 609.6, MAX_SHEET_SHORT_MM],
                      ["600×400 mm", 600, 400],
                    ].map(([label, pw, ph]) => (
                      <button
                        key={label}
                        type="button"
                        className={`phase2-button phase2-quiet phase2-preset-button ${project.sheet.widthMm === pw && project.sheet.heightMm === ph ? "is-active" : ""}`}
                        aria-pressed={project.sheet.widthMm === pw && project.sheet.heightMm === ph}
                        onClick={() => {
                          commitProject((cur) => ({
                            ...cur,
                            sheet: { ...cur.sheet, widthMm: pw, heightMm: ph },
                          }));
                          setResult(null);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="phase2-fields">
                  {[
                    {
                      key: "widthMm",
                      label: "Sheet width",
                      tip: { title: "Sheet Width", diagram: "sheetSize", description: "Physical width of your material sheet." },
                    },
                    {
                      key: "heightMm",
                      label: "Sheet height",
                      tip: { title: "Sheet Height", diagram: "sheetSize", description: "Physical height of your material sheet." },
                    },
                    {
                      key: "gapMm",
                      label: "Part gap",
                      tip: { title: "Part Gap", diagram: "gap", description: "Minimum edge-to-edge clearance between neighboring cut parts." },
                    },
                  ].map(({ key, label, tip }) => (
                    <div className="phase2-field" key={key}>
                      <span style={{ display: "inline-flex", alignItems: "center" }}>
                        {label}
                        <SettingTooltip {...tip} />
                      </span>
                      <span
                        className="phase2-input-wrap"
                        style={
                          (key === "widthMm" && sheetFit.widthError) || (key === "heightMm" && sheetFit.heightError)
                            ? { borderColor: "#dc2626", background: "#fef2f2" }
                            : undefined
                        }
                      >
                        <NumericField
                          min={0}
                          step={displayUnit === "in" ? "0.05" : "0.5"}
                          value={toDisplay(project.sheet[key])}
                          onCommit={(num) => {
                            let val = Math.max(0, fromDisplay(num));
                            if (key === "widthMm" && val > MAX_SHEET_SHORT_MM) {
                              val = MAX_SHEET_SHORT_MM;
                              showMessage("Maximum sheet width is 4 ft (48 in / 1219.2 mm).", "warning");
                            } else if (key === "heightMm" && val > MAX_SHEET_LONG_MM) {
                              val = MAX_SHEET_LONG_MM;
                              showMessage("Maximum sheet height is 8 ft (96 in / 2438.4 mm).", "warning");
                            }
                            const nextSheet = { ...project.sheet, [key]: val };
                            if (key === "widthMm" || key === "heightMm" || key === "marginMm") {
                              const fit = evaluateSheetFit(nextSheet, includedParts, project.settings?.rotationPolicy);
                              if (fit.offendingPart && ((key === "widthMm" && fit.widthError) || (key === "heightMm" && fit.heightError) || (key === "marginMm" && (fit.widthError || fit.heightError)))) {
                                const p = fit.offendingPart;
                                const needW = fit.minSheetW > nextSheet.widthMm ? fit.minSheetW : nextSheet.widthMm;
                                const needH = fit.minSheetH > nextSheet.heightMm ? fit.minSheetH : nextSheet.heightMm;
                                showMessage(
                                  `${p.name} (${toDisplay(p.widthMm)} × ${toDisplay(p.heightMm)} ${displayUnit}) won't fit. Minimum sheet size needed: ${toDisplay(needW)} × ${toDisplay(needH)} ${displayUnit}.`,
                                  "warning",
                                );
                              }
                            }
                            commitProject((cur) => ({
                              ...cur,
                              sheet: { ...cur.sheet, [key]: val },
                              settings: key === "gapMm" ? { ...cur.settings, gapMm: val } : cur.settings,
                            }));
                            setResult(null);
                          }}
                        />
                        <small>{displayUnit}</small>
                      </span>
                      {key === "widthMm" && sheetFit.widthError && sheetFit.offendingPart ? (
                        <small style={{ color: "#b91c1c", fontSize: "11px", lineHeight: 1.3 }}>
                          Min {toDisplay(sheetFit.minSheetW)} {displayUnit} for {sheetFit.offendingPart.name}
                        </small>
                      ) : null}
                      {key === "heightMm" && sheetFit.heightError && sheetFit.offendingPart ? (
                        <small style={{ color: "#b91c1c", fontSize: "11px", lineHeight: 1.3 }}>
                          Min {toDisplay(sheetFit.minSheetH)} {displayUnit} for {sheetFit.offendingPart.name}
                        </small>
                      ) : null}
                    </div>
                  ))}
                </div>

                </section>
                <div className="phase2-inspector-section phase2-settings-card">
                  <span className="phase2-settings-group-title"><SlidersHorizontal size={15} aria-hidden="true" /> Solver &amp; clearance</span>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Rotation
                      <SettingTooltip
                        title="Part Rotations"
                        diagram="rotation"
                        description="Auto picks the rotation taking the least space plus random angles to interlock shapes tighter."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.rotationPolicy || "auto"}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, rotationPolicy: e.target.value },
                        }));
                        setResult(null);
                      }}
                    >
                      <option value="auto">Auto (Min space + random)</option>
                      <option value="orthogonal">0° / 90° / 180° / 270°</option>
                      <option value="45deg">45° steps</option>
                      <option value="15deg">15° steps</option>
                      <option value="none">0° only</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Budget
                      <SettingTooltip
                        title="Optimization Budget"
                        diagram="budget"
                        description={`How long the genetic NFP search explores tighter layouts before stopping. (${includedCount > 80 ? "Thorough recommended for 80+ parts" : includedCount > 30 ? "Balanced recommended for 30+ parts" : "Fast recommended for ≤30 parts"})`}
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.budgetMode || "fast"}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, budgetMode: e.target.value },
                        }))
                      }
                    >
                      <option value="fast">Fast (5s)</option>
                      <option value="balanced">Balanced (30s)</option>
                      <option value="thorough">Thorough (120s)</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Objective
                      <SettingTooltip
                        title="Packing Objective"
                        diagram="objective"
                        description="Top to bottom packs parts from the top edge downward so remaining sheet space stays free; Compact corner packs into the top-left."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.objective || "strip"}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, objective: e.target.value },
                        }))
                      }
                    >
                      <option value="strip">Top to bottom (Minimize length)</option>
                      <option value="compact">Compact corner (Top-left)</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Kerf ({displayUnit})
                      <SettingTooltip
                        title="Conservative Kerf Clearance"
                        diagram="kerf"
                        description="Adds laser beam width to nesting spacing without modifying exported vector outlines."
                      />
                    </span>
                    <NumericField
                      min={0}
                      step={displayUnit === "in" ? "0.002" : "0.05"}
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={toDisplay(project.settings?.kerfMm ?? 0, displayUnit === "in" ? 4 : 2)}
                      onCommit={(num) => {
                        const kerfMm = Math.max(0, fromDisplay(num));
                        commitProject((cur) => ({
                          ...cur,
                          settings: {
                            ...cur.settings,
                            kerfMm,
                            clearanceMode: kerfMm > 0 ? "conservative" : "gap",
                          },
                        }));
                        setResult(null);
                      }}
                    />
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Allow hole packing
                      <SettingTooltip
                        title="Hole Packing"
                        diagram="holePacking"
                        description="Allows smaller parts to nest inside large enclosed cutouts (cut inner parts first)."
                      />
                    </span>
                    <input
                      type="checkbox"
                      checked={project.settings?.holePacking ?? true}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, holePacking: e.target.checked },
                        }));
                        setResult(null);
                      }}
                    />
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Allow mirroring
                      <SettingTooltip
                        title="Horizontal Mirroring"
                        diagram="mirror"
                        description="Allows flipping parts horizontally when asymmetric shapes pack tighter mirrored."
                      />
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(project.settings?.allowMirror)}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, allowMirror: e.target.checked },
                        }));
                        setResult(null);
                      }}
                    />
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Grain direction
                      <SettingTooltip
                        title="Material Grain & Packing Axis"
                        diagram="grain"
                        description="Horizontal aligns 0°/180° and packs across width; Vertical aligns 90°/270° and packs vertically."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.grainDirection || "none"}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, grainDirection: e.target.value },
                        }));
                        setResult(null);
                      }}
                    >
                      <option value="none">None (Any)</option>
                      <option value="x">Horizontal (0° / 180°)</option>
                      <option value="y">Vertical (90° / 270°)</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Sheet count
                      <SettingTooltip
                        title="Sheet Allocation (Auto vs Fixed)"
                        diagram="maxSheets"
                        description="Auto adds as many sheets as needed to place every part. Fixed limits nesting to an exact sheet count."
                      />
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <select
                        className="phase2-select"
                        value={project.settings?.sheetMode || "auto"}
                        onChange={(e) => {
                          commitProject((cur) => ({
                            ...cur,
                            settings: { ...cur.settings, sheetMode: e.target.value },
                          }));
                          setResult(null);
                        }}
                      >
                        <option value="auto">Auto (N sheets)</option>
                        <option value="manual">Fixed limit</option>
                      </select>
                      {(project.settings?.sheetMode || "auto") === "manual" && (
                        <NumericField
                          min={1}
                          max={100}
                          style={{ width: 58 }}
                          className="phase2-select"
                          value={project.settings?.maxSheets ?? 1}
                          onCommit={(num) => {
                            commitProject((cur) => ({
                              ...cur,
                              settings: {
                                ...cur.settings,
                                maxSheets: Math.max(1, Math.min(100, Math.round(num) || 1)),
                              },
                            }));
                            setResult(null);
                          }}
                        />
                      )}
                    </span>
                  </div>
                </div>

                <div className="phase2-inspector-section phase2-settings-card">
                  <span className="phase2-settings-group-title"><FileCode2 size={15} aria-hidden="true" /> Import, curves &amp; tuning</span>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Curve tolerance ({displayUnit})
                      <SettingTooltip
                        title="Curve Flattening Tolerance"
                        diagram="tolerance"
                        description="Maximum chord deviation for nesting; exact curves are always preserved for export."
                      />
                    </span>
                    <NumericField
                      min={displayUnit === "in" ? 0.001 : 0.01}
                      max={displayUnit === "in" ? 0.1 : 2}
                      step={displayUnit === "in" ? "0.001" : "0.01"}
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={toDisplay(project.settings?.toleranceMm ?? 0.05, displayUnit === "in" ? 4 : 2)}
                      onCommit={(num) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, toleranceMm: Math.max(0.01, Math.min(2, fromDisplay(num) || 0.05)) },
                        }))
                      }
                    />
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      SVG default PPI
                      <SettingTooltip
                        title="SVG Default PPI"
                        diagram="svgPpi"
                        description="Pixel-to-inch scale used when importing unitless px-based SVG files (96 CSS, 72 Illustrator, 90 Legacy)."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.defaultSvgPpi ?? 96}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, defaultSvgPpi: Number(e.target.value) || 96 },
                        }))
                      }
                    >
                      <option value={96}>96 px/in (CSS)</option>
                      <option value={72}>72 pt/in (AI)</option>
                      <option value={90}>90 px/in (Legacy)</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      DXF export units
                      <SettingTooltip
                        title="DXF Export Units"
                        diagram="dxfUnits"
                        description="Physical unit written into exported ASCII DXF files ($INSUNITS)."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.dxfExportUnit || "mm"}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, dxfExportUnit: e.target.value },
                        }))
                      }
                    >
                      <option value="mm">mm</option>
                      <option value="in">inches</option>
                      <option value="cm">cm</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      GA population
                      <SettingTooltip
                        title="GA Population Size"
                        diagram="gaTuning"
                        description="Number of candidate layouts evaluated per generation during genetic optimization."
                      />
                    </span>
                    <NumericField
                      min={4}
                      max={40}
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={project.settings?.gaPopulation ?? 10}
                      onCommit={(num) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, gaPopulation: Math.max(4, Math.min(40, Math.round(num) || 10)) },
                        }))
                      }
                    />
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      GA mutation (%)
                      <SettingTooltip
                        title="GA Mutation Rate"
                        diagram="gaTuning"
                        description="Percentage chance of mutating part order and rotation angles to escape local optima."
                      />
                    </span>
                    <NumericField
                      min={0}
                      max={100}
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={project.settings?.gaMutationRate ?? 60}
                      onCommit={(num) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, gaMutationRate: Math.max(0, Math.min(100, Math.round(num) || 60)) },
                        }))
                      }
                    />
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Random seed
                      <SettingTooltip
                        title="Deterministic Random Seed"
                        diagram="gaTuning"
                        description="Controls random angle and order sampling; use the same seed for repeatable nesting results."
                      />
                    </span>
                    <NumericField
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={project.settings?.seed ?? 42}
                      onCommit={(num) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, seed: Math.round(num) || 42 },
                        }))
                      }
                    />
                  </div>
                </div>

                {selectedPart && (
                  <section className="phase2-selected-part">
                    <span className="phase2-kicker">SELECTED PART</span>
                    <h3>{selectedPart.name}</h3>
                    <p>
                      {toDisplay(selectedPart.widthMm, 3)} × {toDisplay(selectedPart.heightMm, 3)} {displayUnit}
                    </p>
                    <p>
                      {(selectedPart.areaMm2 / (unitFactor * unitFactor)).toFixed(2)} {displayUnit}² net area
                    </p>
                    <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                      <button
                        className="phase2-button phase2-quiet"
                        onClick={() =>
                          updatePart(selectedPart.id, {
                            operation: selectedPart.operation === "cut" ? "engrave" : "cut",
                          })
                        }
                      >
                        <SquarePen size={13} /> {selectedPart.operation}
                      </button>
                      <button className="phase2-button phase2-quiet" onClick={() => duplicatePart(selectedPart)}>
                        <Copy size={13} /> Duplicate
                      </button>
                      <button className="phase2-button phase2-quiet" onClick={() => deletePart(selectedPart.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </section>
                )}

                <SettingsSyncControls sync={settingsSync} />

              </div>

              <div className="phase2-nest-action">
                <span>
                  {includedCount} selected · {(project.settings?.sheetMode || "auto") === "auto" ? "Auto sheets" : `Max ${project.settings?.maxSheets ?? 1} sheet(s)`}
                </span>
                {nestingJob ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
                    <div className="phase2-progress-bar">
                      <div
                        className="phase2-progress-fill"
                        style={{
                          width: `${Math.min(100, Math.max(6, Math.round((nestingJob.evaluations / (nestingJob.maxTrials || 8)) * 100)))}%`,
                        }}
                      />
                    </div>
                    <small>
                      Pass {nestingJob.evaluations}/{nestingJob.maxTrials || 8} · {nestingJob.placedCount}/{includedCount} placed · {(nestingJob.elapsedMs / 1000).toFixed(1)}s
                    </small>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="phase2-button phase2-primary" style={{ flex: 1 }} onClick={stopKeepBest}>
                        Stop (keep best)
                      </button>
                      <button className="phase2-button phase2-quiet" onClick={cancelNesting}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="phase2-button phase2-primary phase2-nest-button"
                    onClick={runNesting}
                    disabled={busy || !includedParts.length}
                  >
                    <WandSparkles size={16} />
                    Start nesting
                  </button>
                )}
              </div>
            </>
          )}
        </aside>

        <div
          className={`phase2-resizer ${resizingSide === "left" ? "is-active" : ""}`}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize workspace sidebar"
          aria-controls="workspace-sidebar"
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={MAX_SIDEBAR_WIDTH}
          aria-valuenow={leftSidebarW}
          tabIndex={0}
          title="Drag to resize · Double-click to reset"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            startResize(e.clientX);
          }}
          onDoubleClick={() => setLeftSidebarW(DEFAULT_SIDEBAR_WIDTH)}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
            e.preventDefault();
            setLeftSidebarW((width) => clampSidebarWidth(
              e.key === "Home" ? MIN_SIDEBAR_WIDTH : e.key === "End" ? MAX_SIDEBAR_WIDTH : width + (e.key === "ArrowRight" ? 16 : -16),
            ));
          }}
        />

        <section className="phase2-canvas-area" aria-label="Sheet preview">
          <div className="phase2-canvas-header">
            <div className="phase2-canvas-header-left">
              <strong>
                {sheetCount > 1 ? `Sheets (${sheetCount})` : "Sheet 01"}{" "}
                <small>
                  {toDisplay(project.sheet.widthMm, 2)} × {toDisplay(project.sheet.heightMm, 2)} {displayUnit}
                </small>
              </strong>
            </div>
            <span className={`phase2-validation ${isValidationCurrent ? "is-valid" : ""}`}>
              {isValidationCurrent ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
              {isValidationCurrent ? "Validated layout" : result ? "Validation required / stale" : "Not yet nested"}
            </span>
          </div>

          <div
            ref={stageRef}
            className="phase2-canvas-stage"
            onPointerDown={(e) => {
              if (e.button !== 0 && e.button !== 1) return;
              if (
                e.target.closest(".phase2-placement") ||
                e.target.closest(".phase2-keepout") ||
                e.target.closest(".phase2-zoom-tools") ||
                e.target.closest(".phase2-canvas-hud") ||
                e.target.closest(".phase2-canvas-empty")
              ) return;
              stagePanRef.current = { startX: e.clientX - pan.x, startY: e.clientY - pan.y };
              const release = () => {
                stagePanRef.current = null;
                window.removeEventListener("pointerup", release);
                window.removeEventListener("pointercancel", release);
                window.removeEventListener("blur", release);
              };
              window.addEventListener("pointerup", release);
              window.addEventListener("pointercancel", release);
              window.addEventListener("blur", release);
            }}
            onPointerMove={(e) => {
              if (!stagePanRef.current) return;
              if (e.buttons === 0) {
                stagePanRef.current = null;
                return;
              }
              setPan({ x: e.clientX - stagePanRef.current.startX, y: e.clientY - stagePanRef.current.startY });
            }}
            onPointerUp={() => {
              stagePanRef.current = null;
            }}
            onPointerCancel={() => {
              stagePanRef.current = null;
            }}
            onDoubleClick={() => {
              stagePanRef.current = null;
            }}
          >
            {nestingJob && (
              <div className="phase2-nesting-banner" role="status" aria-live="polite">
                <span className="phase2-nesting-banner-icon">
                  <Loader2 size={16} className="phase2-spin" />
                </span>
                <div className="phase2-nesting-banner-body">
                  <div className="phase2-nesting-banner-top">
                    <span>Optimizing layout…</span>
                    <small>
                      {nestingJob.placedCount}/{includedCount} placed · {(nestingJob.elapsedMs / 1000).toFixed(1)}s
                    </small>
                  </div>
                  <div className="phase2-progress-bar">
                    <div
                      className="phase2-progress-fill"
                      style={{
                        width: `${Math.min(100, Math.max(6, Math.round((nestingJob.evaluations / (nestingJob.maxTrials || 8)) * 100)))}%`,
                      }}
                    />
                  </div>
                </div>
                <button className="phase2-button phase2-primary" style={{ height: 28, padding: "0 10px" }} onClick={stopKeepBest}>
                  Use best
                </button>
                <button className="phase2-button phase2-quiet" style={{ height: 28, padding: "0 10px" }} onClick={cancelNesting}>
                  Cancel
                </button>
              </div>
            )}
            {collisionItems.length > 0 && !collisionDismissed && !nestingJob && (
              <aside className="phase2-collision-panel" role="alert" aria-label="Collision and validation alerts">
                <div className="phase2-collision-head" style={{ justifyContent: "space-between" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <ShieldAlert size={15} />
                    <span>Collision Alert ({collisionItems.length})</span>
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <button
                      type="button"
                      className="phase2-button phase2-quiet"
                      style={{ height: 22, padding: "0 7px", fontSize: 10.5 }}
                      title="Re-check layout validation"
                      onClick={() => {
                        if (!result?.placements) return;
                        const fresh = revalidatePlacements(result.placements, result.unplaced || [], project);
                        setResult((prev) => (prev ? { ...prev, validation: fresh } : prev));
                        if (fresh.passed) {
                          setCollisionDismissed(true);
                          showMessage("Layout validation passed.", "success");
                        }
                      }}
                    >
                      Re-check
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollisionDismissed(true)}
                      aria-label="Dismiss collision alert"
                      title="Dismiss"
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "inherit",
                        cursor: "pointer",
                        fontSize: 16,
                        lineHeight: 1,
                        padding: "0 2px",
                      }}
                    >
                      ×
                    </button>
                  </span>
                </div>
                <div className="phase2-collision-list">
                  {collisionItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="phase2-collision-item"
                      onClick={() => {
                        if (!item.instanceId) return;
                        setSelectedInstanceId(item.instanceId);
                        const p = result?.placements?.find((pl) => pl.instanceId === item.instanceId);
                        if (p) {
                          setSelectedId(p.partId);
                          setActiveSheetIndex(p.sheetIndex ?? 0);
                        }
                      }}
                    >
                      {item.message}
                    </button>
                  ))}
                </div>
              </aside>
            )}
            {selectedPlacement && !nestingJob && (
              <div className="phase2-canvas-hud">
                <strong>{selectedPlacementPart?.name || selectedPlacement.instanceId}</strong>
                <span>
                  X {toDisplay(selectedPlacement.xMm, 2)} · Y {toDisplay(selectedPlacement.yMm, 2)} {displayUnit} · {selectedPlacement.rotationDeg}°
                </span>
                <button onClick={() => transformSelectedPlacement(-90)} title="Rotate -90° (Shift+R)">−90°</button>
                <button onClick={() => transformSelectedPlacement(90)} title="Rotate +90° (R)">+90°</button>
                <button onClick={() => transformSelectedPlacement(0, true)} title="Mirror (M)">Mirror</button>
                <button onClick={() => transformSelectedPlacement(0, false, true)} title="Toggle Lock (L)">
                  {selectedPlacement.locked ? "Unlock" : "Lock"}
                </button>
              </div>
            )}
            <div
              className={`phase2-sheet-wrap ${sheetCount > 1 ? "is-multi" : ""}`}
              style={{
                "--sheet-ratio": project.sheet.widthMm / project.sheet.heightMm,
                "--zoom": zoom / 100,
                "--pan-x": `${pan.x}px`,
                "--pan-y": `${pan.y}px`,
              }}
            >
              {sheetCount > 1 ? (
                Array.from({ length: sheetCount }, (_, sheetIdx) => {
                  const shMetric = metrics.sheets[sheetIdx];
                  const usedPct = shMetric ? shMetric.occupiedUtilizationPct.toFixed(1) : "0.0";
                  const wastePct = shMetric ? shMetric.remainingSheetPct.toFixed(1) : "100.0";
                  return (
                    <div key={sheetIdx} className="phase2-sheet-item">
                      <div className="phase2-sheet-item-label">
                        <span>Sheet {String(sheetIdx + 1).padStart(2, "0")}</span>
                        <span className="phase2-sheet-item-stats">
                          <strong className="is-used">{usedPct}% used</strong>
                          <span aria-hidden="true">·</span>
                          <span className="is-waste">{wastePct}% free</span>
                        </span>
                      </div>
                      <SheetPreview
                      project={project}
                      placements={result?.placements || []}
                      activeSheetIndex={sheetIdx}
                      grid={grid}
                      displayUnit={displayUnit}
                      unitFactor={unitFactor}
                      partColorMap={partColorMap}
                      selectedInstanceId={selectedInstanceId}
                      selectedKeepOutId={selectedKeepOutId}
                      invalidInstanceIds={invalidInstanceIds}
                      onSelectPlacement={(instId) => {
                        setActiveSheetIndex(sheetIdx);
                        setSelectedInstanceId(instId);
                        if (instId) {
                          const p = result?.placements?.find((item) => item.instanceId === instId);
                          if (p) setSelectedId(p.partId);
                        }
                      }}
                      onMovePlacement={handleMovePlacement}
                      onSelectKeepOut={(id) => {
                        setActiveSheetIndex(sheetIdx);
                        setSelectedKeepOutId(id);
                        if (id) setActivePanel("keepout");
                      }}
                      onMoveKeepOut={updateKeepOutRect}
                    />
                  </div>
                  );
                })
              ) : (
                <SheetPreview
                  project={project}
                  placements={result?.placements || []}
                  activeSheetIndex={activeSheetIndex}
                  grid={grid}
                  displayUnit={displayUnit}
                  unitFactor={unitFactor}
                  partColorMap={partColorMap}
                  selectedInstanceId={selectedInstanceId}
                  selectedKeepOutId={selectedKeepOutId}
                  invalidInstanceIds={invalidInstanceIds}
                  onSelectPlacement={(instId) => {
                    setSelectedInstanceId(instId);
                    if (instId) {
                      const p = result?.placements?.find((item) => item.instanceId === instId);
                      if (p) setSelectedId(p.partId);
                    }
                  }}
                  onMovePlacement={handleMovePlacement}
                  onSelectKeepOut={(id) => {
                    setSelectedKeepOutId(id);
                    if (id) setActivePanel("keepout");
                  }}
                  onMoveKeepOut={updateKeepOutRect}
                />
              )}
            </div>
            <div className="phase2-zoom-tools" aria-label="Canvas zoom">
              <button onClick={() => setZoom((v) => Math.max(50, Math.round(v / 1.25)))} aria-label="Zoom out" disabled={zoom <= 50}>
                −
              </button>
              <span>{zoom}%</span>
              <button onClick={() => setZoom((v) => Math.min(1600, Math.round(v * 1.25)))} aria-label="Zoom in" disabled={zoom >= 1600}>
                +
              </button>
              <button
                onClick={() => {
                  setZoom(100);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="Fit sheet"
              >
                Fit
              </button>
            </div>
            {!project.parts.length && (
              <div className="phase2-canvas-empty">
                <span className="phase2-empty-icon">
                  <WandSparkles size={18} />
                </span>
                <div className="phase2-canvas-empty-copy">
                  <strong>Workspace ready</strong>
                  <p>Import a design file to inspect contours and start nesting.</p>
                </div>
              </div>
            )}
          </div>

          <footer className="phase2-bottombar">
            <div className="phase2-bottom-metrics">
              <span className="phase2-metric-item">
                <b>{result?.placements?.length || 0}</b> placed
              </span>
              <span className="phase2-metric-item">
                <b>{result?.unplaced?.length || 0}</b> unplaced
              </span>
              <span className="phase2-metric-item">
                <b>{(currentSheetMetrics?.occupiedUtilizationPct || 0).toFixed(1)}%</b> sheet used
              </span>
              <span className="phase2-metric-item">
                Used:{" "}
                <b>
                  {((currentSheetMetrics?.occupiedAreaMm2 || 0) / (unitFactor * unitFactor)).toFixed(
                    displayUnit === "in" ? 2 : 0,
                  )}
                </b>{" "}
                {displayUnit}² (
                <b>{(currentSheetMetrics?.occupiedUtilizationPct || 0).toFixed(1)}%</b>)
              </span>
              <span className="phase2-metric-item">
                Wastage:{" "}
                <b>
                  {((currentSheetMetrics?.remainingSheetAreaMm2 || 0) / (unitFactor * unitFactor)).toFixed(
                    displayUnit === "in" ? 2 : 0,
                  )}
                </b>{" "}
                {displayUnit}² (
                <b>{(currentSheetMetrics?.remainingSheetPct ?? 100).toFixed(1)}%</b>)
              </span>
              <span className="phase2-metric-item">
                <b>{toDisplay(currentSheetMetrics?.occupiedLengthMm || 0, 2)}</b> {displayUnit} feed
              </span>
            </div>
            {result && (
              <button
                className="phase2-button phase2-quiet"
                style={{ height: 28, padding: "0 10px", fontSize: 11, flex: "none" }}
                onClick={() => setResult(null)}
              >
                <RotateCcw size={12} /> Clear
              </button>
            )}
          </footer>

        </section>

      </section>

      {/* Unit Confirmation Modal */}
      {unitPrompt && (
        <div className="phase2-modal-backdrop">
          <div className="phase2-modal" role="dialog" aria-modal="true" aria-label="Confirm file units">
            <div className="phase2-modal-head">
              <h2>Confirm import units — {unitPrompt.file.name}</h2>
              <button className="phase2-icon-button" onClick={() => setUnitPrompt(null)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: 0, color: "#6b7280" }}>
              This {unitPrompt.format.toUpperCase()} file does not specify physical units. Choose the unit system used by your design tool:
            </p>
            <label className="phase2-check-row">
              <span>Source units</span>
              <select
                className="phase2-select"
                value={unitPrompt.unit}
                onChange={(e) => setUnitPrompt({ ...unitPrompt, unit: e.target.value })}
              >
                <option value="mm">Millimetres (mm)</option>
                <option value="in">Inches (in)</option>
                <option value="cm">Centimetres (cm)</option>
                <option value="px">CSS Pixels (96 px/in)</option>
                <option value="pt">Points (72 pt/in)</option>
              </select>
            </label>
            <div className="phase2-modal-actions">
              <button className="phase2-button phase2-quiet" onClick={() => setUnitPrompt(null)}>
                Cancel
              </button>
              <button className="phase2-button phase2-primary" onClick={confirmUnitPrompt}>
                Import with {unitPrompt.unit}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      <SettingsSyncModals sync={settingsSync} />
      {exportModalOpen && (
        <div className="phase2-modal-backdrop" onClick={() => setExportModalOpen(false)}>
          <div
            className="phase2-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Export layout"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(410px, 100%)", padding: 18, gap: 12 }}
          >
            <div className="phase2-modal-head" style={{ paddingBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "#fff4ec",
                    color: "#fb6107",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Download size={15} />
                </span>
                <h2 style={{ margin: 0, fontSize: 16 }}>Export layout</h2>
              </div>
              <button className="phase2-icon-button" onClick={() => setExportModalOpen(false)} aria-label="Close export modal">
                <X size={15} />
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 9, background: "#fff", overflow: "hidden" }}>
              <input
                id="export-file-name"
                type="text"
                aria-label="File name"
                value={exportFileName}
                placeholder="dott-nest-layout"
                onChange={(e) => setExportFileName(e.target.value)}
                style={{ flex: 1, height: 36, border: 0, padding: "0 11px", fontSize: 13, color: "#101217", outline: "none" }}
              />
              <span style={{ padding: "0 10px", fontSize: 11, fontWeight: 700, color: "#6b7280", background: "#fafaf8", height: 36, display: "inline-flex", alignItems: "center", borderLeft: "1px solid #e5e7eb" }}>
                .{sheetCount > 1 && exportScope === "all" ? "zip" : exportFormat}
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                ["svg", "SVG", "Exact curves"],
                ["dxf", "DXF", "ASCII R2000"],
              ].map(([val, title, sub]) => {
                const active = exportFormat === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setExportFormat(val)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      textAlign: "left",
                      padding: "8px 10px",
                      borderRadius: 9,
                      border: active ? "1.5px solid #fb6107" : "1px solid #e5e7eb",
                      background: active ? "#fff4ec" : "#ffffff",
                      cursor: "pointer",
                    }}
                  >
                    <FileCode2 size={16} color={active ? "#fb6107" : "#6b7280"} />
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: "#101217", lineHeight: 1.2 }}>{title}</div>
                      <div style={{ fontSize: 10.5, color: "#6b7280" }}>{sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {sheetCount > 1 && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[
                    ["all", `All ${sheetCount} sheets`, "ZIP archive", Archive],
                    ["selected", "Selected sheets", `Individual .${exportFormat} files`, Layers],
                  ].map(([val, title, sub, Icon]) => {
                    const active = exportScope === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setExportScope(val)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          textAlign: "left",
                          padding: "8px 10px",
                          borderRadius: 9,
                          border: active ? "1.5px solid #101217" : "1px solid #e5e7eb",
                          background: active ? "#101217" : "#ffffff",
                          color: active ? "#fafaf8" : "#101217",
                          cursor: "pointer",
                        }}
                      >
                        <Icon size={15} />
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
                          <div style={{ fontSize: 10.5, opacity: 0.78 }}>{sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {exportScope === "selected" && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "8px 10px", background: "#fafaf8", borderRadius: 8, border: "1px solid #e5e7eb" }}>
                    {Array.from({ length: sheetCount }, (_, i) => {
                      const checked = exportSelectedSheets.includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setExportSelectedSheets((prev) =>
                              prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
                            )
                          }
                          style={{
                            height: 28,
                            padding: "0 10px",
                            borderRadius: 7,
                            border: checked ? "1px solid #fb6107" : "1px solid #e5e7eb",
                            background: checked ? "#fff4ec" : "#ffffff",
                            color: checked ? "#a63a00" : "#20242c",
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Sheet {String(i + 1).padStart(2, "0")}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {exportFormat === "svg" && (
              <label className="phase2-check-row" style={{ padding: "7px 10px", background: "#fafaf8", borderRadius: 8, border: "1px solid #e5e7eb" }}>
                <span style={{ fontSize: 12 }}>Include sheet border reference</span>
                <input
                  type="checkbox"
                  checked={exportIncludeRef}
                  onChange={(e) => setExportIncludeRef(e.target.checked)}
                />
              </label>
            )}

            <div className="phase2-modal-actions" style={{ marginTop: 2 }}>
              <button className="phase2-button phase2-quiet" onClick={() => setExportModalOpen(false)}>
                Cancel
              </button>
              <button
                className="phase2-button phase2-primary"
                onClick={executeExport}
                disabled={sheetCount > 1 && exportScope === "selected" && exportSelectedSheets.length === 0}
              >
                <Download size={14} />
                {sheetCount > 1 && exportScope === "all"
                  ? `Download ZIP (${sheetCount})`
                  : sheetCount > 1 && exportScope === "selected"
                    ? `Download ${exportSelectedSheets.length} ${exportFormat.toUpperCase()}`
                    : `Download ${exportFormat.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shortcuts Help Modal */}
      {shortcutsOpen && (
        <div className="phase2-modal-backdrop" onClick={() => setShortcutsOpen(false)}>
          <div className="phase2-modal" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onClick={(e) => e.stopPropagation()}>
            <div className="phase2-modal-head">
              <h2>Keyboard shortcuts</h2>
              <button className="phase2-icon-button" onClick={() => setShortcutsOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="phase2-shortcut-grid">
              <span>Import SVG, DXF, or project</span><span className="phase2-kbd">Ctrl + I (Cmd on Mac)</span>
              <span>Undo</span><span className="phase2-kbd">Ctrl + Z (Cmd on Mac)</span>
              <span>Redo</span><span className="phase2-kbd">Ctrl/Cmd + Y or Ctrl/Cmd + Shift + Z</span>
              <span>Save .dottnest project</span><span className="phase2-kbd">Ctrl + S (Cmd on Mac)</span>
              <span>Open export options</span><span className="phase2-kbd">Ctrl + E (Cmd on Mac)</span>
              <span>Start nesting</span><span className="phase2-kbd">Ctrl + Enter (Cmd on Mac)</span>
              <span>Toggle grid</span><span className="phase2-kbd">G</span>
              <span>Rotate selected placement ±90°</span><span className="phase2-kbd">R / Shift + R</span>
              <span>Mirror selected (if allowed)</span><span className="phase2-kbd">M</span>
              <span>Lock / unlock placement</span><span className="phase2-kbd">L</span>
              <span>Nudge selected 1 mm / 10 mm</span><span className="phase2-kbd">Arrows / Shift + Arrows</span>
              <span>Toggle this help</span><span className="phase2-kbd">?</span>
            </div>
          </div>
        </div>
      )}
      {/* Tutorial Video Modal */}
      <TutorialModal open={tutorialOpen} onClose={closeTutorial} />

      {/* Feedback Modal */}
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} pagePath="/workspace" />

      {/* Post-First-Nesting Feedback Prompt */}
      {firstNestPromptOpen && (
        <div
          className="fixed bottom-5 right-5 z-[1300] w-[min(360px,calc(100vw-32px))] rounded-3xl border border-[#101217] bg-[#101217] p-5 text-white shadow-[0_24px_60px_-15px_rgba(16,18,23,0.45)]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C6F36B]" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F36B]">
                First Nest Complete
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFirstNestPromptOpen(false)}
              aria-label="Dismiss"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20"
            >
              <X size={13} />
            </button>
          </div>
          <p className="mt-2 text-sm font-bold text-white">How did your first nesting go?</p>
          <p className="mt-1 text-xs leading-relaxed text-white/75">
            Share quick feedback or report any SVG/DXF issue so we can keep improving DottNest.
          </p>
          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setFirstNestPromptOpen(false);
                setFeedbackOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#FB6107] px-4 text-xs font-bold !text-white transition hover:bg-[#e55604]"
            >
              <MessageSquarePlus size={14} /> Give feedback
            </button>
            <button
              type="button"
              onClick={() => setFirstNestPromptOpen(false)}
              className="inline-flex h-9 cursor-pointer items-center rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-white/85 transition hover:bg-white/15"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
    </main>
    </>
  );
}
