"use client";

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  FileUp,
  Grid2X2,
  HelpCircle,
  Info,
  Loader2,
  Lock,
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
import SettingTooltip from "./SettingTooltip.js";
import {
  computeSettingsHash,
  createProject,
  MAX_SHEET_LONG_MM,
  MAX_SHEET_SHORT_MM,
  parseProject,
  serializeProject,
} from "../../features/contracts.js";
import { inspectSvgFile } from "../../features/import/svg.js";
import { inspectDxfFile } from "../../features/import/dxf.js";
import { inspectPdfFile } from "../../features/import/pdf.js";
import { inspectRasterFile } from "../../features/import/raster.js";
import { nestPolygons } from "../../features/nesting/engine.js";
import { validatePlacements } from "../../features/nesting/validate.js";
import {
  mirrorPolygonX,
  polygonArea,
  polygonBounds,
  rotatePolygon,
  translatePolygon,
} from "../../features/core/polygon.js";
import {
  buildCsvReport,
  buildJsonReport,
  computeSheetMetrics,
} from "../../features/export/metrics.js";
import { MM_PER_INCH } from "../../features/core/units.js";
import {
  exportSheetToDxf,
  exportSheetToPdf,
  exportSheetToSvg,
} from "../../features/export/vectors.js";
import { buildZipArchive } from "../../features/export/zip.js";
import { loadLatestProject, saveAutosave } from "../../features/project/storage.js";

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
                  ? { fill: "#FFECDF", stroke: "#FB6107", strokeWidth: 2 }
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

export default function Workspace() {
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
  const [leftSidebarW, setLeftSidebarW] = useState(310);
  const [rightSidebarW, setRightSidebarW] = useState(340);
  const [resizingSide, setResizingSide] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [nestingJob, setNestingJob] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  // Modals
  const [unitPrompt, setUnitPrompt] = useState(null); // { file, format, unit: "mm" }
  const [rasterPrompt, setRasterPrompt] = useState(null); // { file, threshold, invert, channel, targetWidthMm }
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFileName, setExportFileName] = useState("dott-nest-layout");
  const [exportFormat, setExportFormat] = useState("svg");
  const [exportIncludeRef, setExportIncludeRef] = useState(false);
  const [exportDpi, setExportDpi] = useState(150);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [activePanel, setActivePanel] = useState("parts"); // "parts" | "settings" | "keepout"
  const [collisionDismissed, setCollisionDismissed] = useState(false);
  const [bulkQty, setBulkQty] = useState(1);

  const fileInputRef = useRef(null);
  const workerRef = useRef(null);
  const preNestSnapshotRef = useRef(null);
  const toastTimersRef = useRef(new Map());
  const projectRef = useRef(project);
  const resultRef = useRef(result);
  const historyRef = useRef(history);

  useEffect(() => {
    projectRef.current = project;
    resultRef.current = result;
    historyRef.current = history;
  }, [project, result, history]);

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
    (imported, fileName) => {
      const sourceRecord = { ...imported.source, id: crypto.randomUUID() };
      const stagedItems = imported.items.map((item) => ({ ...item, included: false }));
      commitProject((cur) => ({
        ...cur,
        sources: [...cur.sources, sourceRecord],
        parts: [...cur.parts, ...stagedItems],
      }));
      if (stagedItems.length) setSelectedId(stagedItems[0].id);
      setActivePanel("parts");
      setResult(null);
      const warnText = imported.warnings?.slice(1).join("\n") || "";
      showMessage(
        `Imported ${stagedItems.length} part(s) from ${fileName}. Select parts or click "Include all", then configure Settings to nest.${warnText ? `\n${warnText}` : ""}`,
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

      for (const file of selectedFiles) {
        const ext = file.name.split(".").at(-1)?.toLowerCase();
        if (ext === "svg") {
          const imported = await inspectSvgFile(file, { toleranceMm: project.settings?.toleranceMm ?? 0.05 });
          if (imported.needsUnitReview) {
            setUnitPrompt({ file, format: "svg", unit: "px" });
          } else {
            appendImportedItems(imported, file.name);
          }
        } else if (ext === "dxf") {
          try {
            const imported = await inspectDxfFile(file, {
              toleranceMm: project.settings?.toleranceMm ?? 0.05,
              stitchLines: true,
            });
            appendImportedItems(imported, file.name);
          } catch (err) {
            if (/units are missing/i.test(err.message)) {
              setUnitPrompt({ file, format: "dxf", unit: "mm" });
            } else {
              throw err;
            }
          }
        } else if (ext === "pdf") {
          const imported = await inspectPdfFile(file, { toleranceMm: project.settings?.toleranceMm ?? 0.05 });
          appendImportedItems(imported, file.name);
        } else if (ext === "png" || ext === "jpg" || ext === "jpeg") {
          setRasterPrompt({
            file,
            threshold: 128,
            invert: false,
            channel: "luma",
            targetWidthMm: 200,
          });
        } else {
          showMessage(
            `${file.name}: Unsupported format "${ext}". Export as SVG, ASCII DXF, or vector PDF from Illustrator/CorelDRAW.`,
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

  async function confirmRasterPrompt() {
    if (!rasterPrompt) return;
    setBusy(true);
    try {
      const imported = await inspectRasterFile(rasterPrompt.file, {
        threshold: rasterPrompt.threshold,
        invert: rasterPrompt.invert,
        channel: rasterPrompt.channel,
        targetWidthMm: Number(rasterPrompt.targetWidthMm) || 200,
      });
      const name = rasterPrompt.file.name;
      setRasterPrompt(null);
      appendImportedItems(imported, name);
    } catch (err) {
      showMessage(err instanceof Error ? err.message : "Raster trace failed.", "error");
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
    if (workerRef.current && nestingJob) {
      workerRef.current.postMessage({ type: "stopKeepBest", jobId: nestingJob.jobId });
    }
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
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        downloadText(`${project.name || "dott-nest"}.dottnest`, serializeProject(project), "application/json");
      } else if (mod && e.key.toLowerCase() === "e") {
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
  }, [undo, redo, project, runNesting, selectedInstanceId, transformSelectedPlacement]);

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
    const sheetCount = Math.max(1, metrics.sheetCount || 1);

    if (exportFormat === "svg") {
      const svg = exportSheetToSvg(project, result.placements, activeSheetIndex, {
        includeSheetReference: exportIncludeRef,
      });
      downloadText(`${baseName}-sheet-${activeSheetIndex + 1}.svg`, svg, "image/svg+xml");
      showMessage(`Exported Sheet ${activeSheetIndex + 1} as SVG in millimetres.`, "success");
    } else if (exportFormat === "dxf") {
      const dxf = exportSheetToDxf(project, result.placements, activeSheetIndex);
      downloadText(`${baseName}-sheet-${activeSheetIndex + 1}.dxf`, dxf, "application/dxf");
      showMessage(`Exported Sheet ${activeSheetIndex + 1} as ASCII R2000 DXF (mm, y-up).`, "success");
    } else if (exportFormat === "pdf") {
      const pdf = exportSheetToPdf(project, result.placements, activeSheetIndex);
      downloadText(`${baseName}-sheet-${activeSheetIndex + 1}.pdf`, pdf, "application/pdf");
      showMessage(`Exported Sheet ${activeSheetIndex + 1} as Vector PDF (72 pt/in).`, "success");
    } else if (exportFormat === "json") {
      downloadText(`${baseName}-report.json`, buildJsonReport(project, result, metrics), "application/json");
      showMessage("Exported JSON layout report (not a cut file).", "success");
    } else if (exportFormat === "csv") {
      downloadText(`${baseName}-report.csv`, buildCsvReport(project, result, metrics), "text/csv");
      showMessage("Exported CSV layout report (not a cut file).", "success");
    } else if (exportFormat === "zip") {
      const entries = [];
      for (let i = 0; i < sheetCount; i += 1) {
        entries.push({
          name: `${baseName}-sheet-${String(i + 1).padStart(2, "0")}.svg`,
          data: exportSheetToSvg(project, result.placements, i, { includeSheetReference: exportIncludeRef }),
        });
        entries.push({
          name: `${baseName}-sheet-${String(i + 1).padStart(2, "0")}.dxf`,
          data: exportSheetToDxf(project, result.placements, i),
        });
      }
      entries.push({ name: `${baseName}-report.json`, data: buildJsonReport(project, result, metrics) });
      entries.push({ name: `${baseName}-report.csv`, data: buildCsvReport(project, result, metrics) });
      const zipBytes = buildZipArchive(entries);
      downloadBlob(`${baseName}-bundle.zip`, new Blob([zipBytes], { type: "application/zip" }));
      showMessage(`Exported ${sheetCount} sheet(s) + reports as ZIP bundle.`, "success");
    } else if (exportFormat === "png" || exportFormat === "jpg") {
      const pxPerMm = exportDpi / 25.4;
      const w = Math.max(100, Math.round(project.sheet.widthMm * pxPerMm));
      const h = Math.max(100, Math.round(project.sheet.heightMm * pxPerMm));
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(4096, w);
      canvas.height = Math.min(4096, h);
      const scale = canvas.width / project.sheet.widthMm;
      const ctx = canvas.getContext("2d");
      if (exportFormat === "jpg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.strokeStyle = "#18734f";
      ctx.fillStyle = "rgba(24, 115, 79, 0.16)";
      ctx.lineWidth = Math.max(1, scale * 0.4);
      for (const p of result.placements.filter((item) => (item.sheetIndex ?? 0) === activeSheetIndex)) {
        ctx.beginPath();
        for (const contour of [p.polygon, ...(p.holes || [])]) {
          contour.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x * scale, pt.y * scale);
            else ctx.lineTo(pt.x * scale, pt.y * scale);
          });
          ctx.closePath();
        }
        ctx.fill("evenodd");
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.font = `bold ${Math.max(14, Math.round(canvas.width * 0.018))}px sans-serif`;
      ctx.fillText("PREVIEW ONLY — NOT A PRODUCTION CUT FILE", 20, canvas.height - 20);
      canvas.toBlob(
        (blob) => {
          if (blob) downloadBlob(`${baseName}-preview.${exportFormat}`, blob);
        },
        exportFormat === "png" ? "image/png" : "image/jpeg",
        0.92,
      );
      showMessage(`Exported ${exportFormat.toUpperCase()} preview image.`, "success");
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

  function applyBulkQuantity(mode = "set") {
    const qty = Math.max(1, Math.min(500, Math.round(Number(bulkQty) || 1)));
    setBulkQty(qty);
    const applyToSelectedOnly = includedCount > 0;
    const targetCount = applyToSelectedOnly ? includedCount : project.parts.length;
    if (!targetCount) return;
    commitProject((cur) => ({
      ...cur,
      parts: cur.parts.map((part) => {
        if (applyToSelectedOnly && part.included === false) return part;
        const nextQty =
          mode === "multiply" ? Math.min(500, Math.max(1, (part.quantity || 1) * qty)) : qty;
        return { ...part, quantity: nextQty };
      }),
    }));
    setResult(null);
    const scopeLabel = applyToSelectedOnly ? `${targetCount} selected part(s)` : `all ${targetCount} part(s)`;
    showMessage(
      mode === "multiply"
        ? `Multiplied quantity by ${qty}× for ${scopeLabel}.`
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

  const startResize = useCallback((side, startClientX) => {
    setResizingSide(side);
    const startW = side === "left" ? leftSidebarW : rightSidebarW;
    const onMove = (e) => {
      const delta = e.clientX - startClientX;
      const next = side === "left" ? startW + delta : startW - delta;
      const clamped = Math.max(240, Math.min(540, next));
      if (side === "left") setLeftSidebarW(clamped);
      else setRightSidebarW(clamped);
    };
    const onUp = () => {
      setResizingSide(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, [leftSidebarW, rightSidebarW]);

  return (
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
        <button className="phase2-button phase2-import" onClick={() => fileInputRef.current?.click()} disabled={busy}>
          <FileUp size={16} /> {busy ? "Working…" : "Import SVG / DXF / PDF / Image"}
        </button>
        <input
          ref={fileInputRef}
          className="phase2-hidden-input"
          type="file"
          accept=".svg,.dxf,.pdf,.png,.jpg,.jpeg,.dottnest,image/svg+xml,application/pdf,image/png,image/jpeg,application/json"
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
            className="phase2-button phase2-quiet"
            onClick={resetProject}
            title="Start new project"
            aria-label="Start new project"
          >
            <FilePlus2 size={15} /> New
          </button>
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

        <aside className="phase2-parts-panel">
          {activePanel === "parts" ? (
            <>
              <div className="phase2-panel-heading phase2-parts-heading">
                <div style={{ width: "100%", minWidth: 0 }}>
                  {project.sources.length > 0 ? (
                    <div className="phase2-sources-top">
                      {project.sources.map((source) => (
                        <div className="phase2-source" key={source.id}>
                          <span className="phase2-source-dot" />
                          <span className="phase2-source-name" title={source.name}>{source.name}</span>
                          <small>{source.format.toUpperCase()}</small>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="phase2-kicker">IMPORTED PARTS</span>
                  )}
                  <h1>
                    Parts <span>{project.parts.length}</span>
                  </h1>
                </div>
              </div>
              {project.parts.length > 0 && (
                <>
                  <div className="phase2-list-actions">
                    <span>{includedCount} selected to nest</span>
                    <button
                      onClick={() =>
                        commitProject((cur) => ({
                          ...cur,
                          parts: cur.parts.map((part) => ({ ...part, included: true })),
                        }))
                      }
                    >
                      Include all
                    </button>
                    <button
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
                    className="phase2-bulk-qty"
                    title={
                      includedCount > 0
                        ? `Applies to ${includedCount} selected part(s)`
                        : "Applies to all parts"
                    }
                  >
                    <span className="phase2-bulk-qty-label">
                      Sets ({includedCount > 0 ? `${includedCount} sel` : "all"})
                    </span>
                    <div className="phase2-bulk-qty-controls">
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={bulkQty}
                        aria-label="Bulk quantity or set count"
                        onChange={(e) => setBulkQty(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") applyBulkQuantity("set");
                        }}
                      />
                      <button
                        type="button"
                        className="phase2-bulk-btn"
                        onClick={() => applyBulkQuantity("set")}
                        title="Set quantity of all selected parts to this number"
                      >
                        Set all
                      </button>
                      <button
                        type="button"
                        className="phase2-bulk-btn phase2-bulk-btn-accent"
                        onClick={() => applyBulkQuantity("multiply")}
                        title="Multiply each selected part's current quantity by this number (e.g. 30 boxes)"
                      >
                        ×{Math.max(1, Math.min(500, Math.round(Number(bulkQty) || 1)))}
                      </button>
                    </div>
                  </div>
                </>
              )}
              <div className="phase2-parts-list">
            {project.parts.map((part) => (
              <div
                key={part.id}
                className={`phase2-part-row ${selectedId === part.id ? "is-selected" : ""}`}
                onClick={() => setSelectedId(part.id)}
              >
                <input
                  aria-label={`Include ${part.name}`}
                  type="checkbox"
                  checked={part.included}
                  onChange={(event) => updatePart(part.id, { included: event.target.checked })}
                  onClick={(event) => event.stopPropagation()}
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
                        aria-label={`Decrease ${part.name} quantity`}
                        disabled={(part.quantity || 1) <= 1}
                        onClick={(event) => {
                          event.stopPropagation();
                          updatePart(part.id, { quantity: Math.max(1, (part.quantity || 1) - 1) });
                        }}
                      >
                        −
                      </button>
                      <span>{part.quantity || 1}</span>
                      <button
                        aria-label={`Increase ${part.name} quantity`}
                        onClick={(event) => {
                          event.stopPropagation();
                          updatePart(part.id, { quantity: Math.min(500, (part.quantity || 1) + 1) });
                        }}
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
                <p>Import an SVG, DXF, PDF, or raster image to begin.</p>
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
                  <small>Select parts to enable nesting</small>
                ) : (
                  <button
                    className="phase2-button phase2-primary phase2-nest-button"
                    onClick={() => setActivePanel("settings")}
                  >
                    Next: Nesting Settings ({includedCount}) <ArrowRight size={15} />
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
                            border: isSel ? "1px solid #FB6107" : "1px solid #CCC5B9",
                            background: isSel ? "#FFECDF" : "#FFFFFF",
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
                              <input
                                type="number"
                                min="0.1"
                                step={stepVal}
                                value={toDisplay(kw)}
                                onChange={(e) => updateKeepOutRect(ko.id, kx, ky, Math.max(5, fromDisplay(e.target.value)), kh, true)}
                              />
                            </label>
                            <label>
                              Height ({displayUnit})
                              <input
                                type="number"
                                min="0.1"
                                step={stepVal}
                                value={toDisplay(kh)}
                                onChange={(e) => updateKeepOutRect(ko.id, kx, ky, kw, Math.max(5, fromDisplay(e.target.value)), true)}
                              />
                            </label>
                            <label>
                              From Left ({displayUnit})
                              <input
                                type="number"
                                min="0"
                                step={stepVal}
                                value={toDisplay(kx)}
                                onChange={(e) => updateKeepOutRect(ko.id, Math.max(0, fromDisplay(e.target.value)), ky, kw, kh, true)}
                              />
                            </label>
                            <label>
                              From Right ({displayUnit})
                              <input
                                type="number"
                                min="0"
                                step={stepVal}
                                value={toDisplay(fromRight)}
                                onChange={(e) =>
                                  updateKeepOutRect(
                                    ko.id,
                                    Math.max(0, project.sheet.widthMm - kw - fromDisplay(e.target.value)),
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
                              <input
                                type="number"
                                min="0"
                                step={stepVal}
                                value={toDisplay(ky)}
                                onChange={(e) => updateKeepOutRect(ko.id, kx, Math.max(0, fromDisplay(e.target.value)), kw, kh, true)}
                              />
                            </label>
                            <label>
                              From Bottom ({displayUnit})
                              <input
                                type="number"
                                min="0"
                                step={stepVal}
                                value={toDisplay(fromBottom)}
                                onChange={(e) =>
                                  updateKeepOutRect(
                                    ko.id,
                                    kx,
                                    Math.max(0, project.sheet.heightMm - kh - fromDisplay(e.target.value)),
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
                  <span className="phase2-kicker">ALL SETTINGS</span>
                  <h2>Sheet, Solver & Export</h2>
                </div>
              </div>
              <div className="phase2-inspector-scroll">
                <div className="phase2-inspector-section" style={{ borderTop: 0, marginTop: 0 }}>
                  <div className="phase2-check-row">
                    <span>Display units</span>
                    <span style={{ display: "inline-flex", gap: 10, fontSize: 12 }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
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
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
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
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                    {[
                      ["4×8 ft (Max)", MAX_SHEET_SHORT_MM, MAX_SHEET_LONG_MM],
                      ["4×4 ft", MAX_SHEET_SHORT_MM, MAX_SHEET_SHORT_MM],
                      ["2×4 ft", 609.6, MAX_SHEET_SHORT_MM],
                      ["600×400 mm", 600, 400],
                    ].map(([label, pw, ph]) => (
                      <button
                        key={label}
                        type="button"
                        className="phase2-button phase2-quiet"
                        style={{ height: 24, padding: "0 7px", fontSize: 10.5 }}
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
                      key: "marginMm",
                      label: "Edge margin",
                      tip: { title: "Edge Margin", diagram: "margin", description: "Safe border around the sheet edge where no parts are placed." },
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
                      <span className="phase2-input-wrap">
                        <input
                          type="number"
                          min="0"
                          step={displayUnit === "in" ? "0.05" : "0.5"}
                          value={toDisplay(project.sheet[key])}
                          onChange={(event) => {
                            let val = Math.max(0, fromDisplay(event.target.value));
                            if (key === "widthMm" && val > MAX_SHEET_SHORT_MM) {
                              val = MAX_SHEET_SHORT_MM;
                              showMessage("Maximum sheet width is 4 ft (48 in / 1219.2 mm).", "warning");
                            } else if (key === "heightMm" && val > MAX_SHEET_LONG_MM) {
                              val = MAX_SHEET_LONG_MM;
                              showMessage("Maximum sheet height is 8 ft (96 in / 2438.4 mm).", "warning");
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
                    </div>
                  ))}
                </div>

                <div className="phase2-inspector-section">
                  <span className="phase2-kicker">SOLVER & CLEARANCE</span>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Rotation
                      <SettingTooltip
                        title="Part Rotations"
                        diagram="rotation"
                        description="Allowed rotation angles tested for each part to find tighter interlocking fits."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.rotationPolicy || "orthogonal"}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, rotationPolicy: e.target.value },
                        }));
                        setResult(null);
                      }}
                    >
                      <option value="none">0° only</option>
                      <option value="orthogonal">0° / 90° / 180° / 270°</option>
                      <option value="45deg">45° steps</option>
                      <option value="15deg">15° steps</option>
                    </select>
                  </div>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Budget
                      <SettingTooltip
                        title="Optimization Budget"
                        diagram="budget"
                        description="How long the genetic NFP search explores tighter layouts before stopping."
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
                        description="Compact corner packs into the top-left; Strip minimizes occupied feed length."
                      />
                    </span>
                    <select
                      className="phase2-select"
                      value={project.settings?.objective || "compact"}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, objective: e.target.value },
                        }))
                      }
                    >
                      <option value="compact">Compact corner</option>
                      <option value="strip">Minimize feed length</option>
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
                    <input
                      type="number"
                      min="0"
                      step={displayUnit === "in" ? "0.002" : "0.05"}
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={toDisplay(project.settings?.kerfMm ?? 0, displayUnit === "in" ? 4 : 2)}
                      onChange={(e) => {
                        const kerfMm = Math.max(0, fromDisplay(e.target.value));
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
                      checked={Boolean(project.settings?.holePacking)}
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
                        title="Material Grain"
                        diagram="grain"
                        description="Restricts rotation to 0° / 180° for wood grain or brushed metal."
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
                      <option value="none">None</option>
                      <option value="x">Horizontal (0°/180°)</option>
                      <option value="y">Vertical (0°/180°)</option>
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
                        <input
                          type="number"
                          min="1"
                          max="100"
                          style={{ width: 58 }}
                          className="phase2-select"
                          value={project.settings?.maxSheets ?? 1}
                          onChange={(e) => {
                            commitProject((cur) => ({
                              ...cur,
                              settings: {
                                ...cur.settings,
                                maxSheets: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                              },
                            }));
                            setResult(null);
                          }}
                        />
                      )}
                    </span>
                  </div>
                </div>

                <div className="phase2-inspector-section">
                  <span className="phase2-kicker">IMPORT, CURVES & GA TUNING</span>
                  <div className="phase2-check-row">
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Curve tolerance ({displayUnit})
                      <SettingTooltip
                        title="Curve Flattening Tolerance"
                        diagram="tolerance"
                        description="Maximum chord deviation for nesting; exact curves are always preserved for export."
                      />
                    </span>
                    <input
                      type="number"
                      min={displayUnit === "in" ? "0.001" : "0.01"}
                      max={displayUnit === "in" ? "0.1" : "2"}
                      step={displayUnit === "in" ? "0.001" : "0.01"}
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={toDisplay(project.settings?.toleranceMm ?? 0.05, displayUnit === "in" ? 4 : 2)}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, toleranceMm: Math.max(0.01, Math.min(2, fromDisplay(e.target.value) || 0.05)) },
                        }))
                      }
                    />
                  </div>
                  <label className="phase2-check-row">
                    <span>SVG default PPI</span>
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
                  </label>
                  <label className="phase2-check-row">
                    <span>DXF export units</span>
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
                  </label>
                  <label className="phase2-check-row">
                    <span>GA population</span>
                    <input
                      type="number"
                      min="4"
                      max="40"
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={project.settings?.gaPopulation ?? 10}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, gaPopulation: Math.max(4, Math.min(40, Number(e.target.value) || 10)) },
                        }))
                      }
                    />
                  </label>
                  <label className="phase2-check-row">
                    <span>GA mutation (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={project.settings?.gaMutationRate ?? 60}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, gaMutationRate: Math.max(0, Math.min(100, Number(e.target.value) || 60)) },
                        }))
                      }
                    />
                  </label>
                  <label className="phase2-check-row">
                    <span>Random seed</span>
                    <input
                      type="number"
                      style={{ width: 76 }}
                      className="phase2-select"
                      value={project.settings?.seed ?? 42}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, seed: Number(e.target.value) || 42 },
                        }))
                      }
                    />
                  </label>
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
          aria-label="Resize parts sidebar"
          title="Drag to resize · Double-click to reset"
          onPointerDown={(e) => startResize("left", e.clientX)}
          onDoubleClick={() => setLeftSidebarW(310)}
        />

        <section className="phase2-canvas-area" aria-label="Sheet preview">
          <div className="phase2-canvas-header">
            <div>
              <span className="phase2-kicker">LAYOUT PREVIEW</span>
              <strong>
                Sheet {String(activeSheetIndex + 1).padStart(2, "0")}{" "}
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

          {sheetCount > 1 && (
            <div className="phase2-sheet-tabs" role="tablist" aria-label="Sheets">
              {Array.from({ length: sheetCount }, (_, i) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={activeSheetIndex === i}
                  className={`phase2-sheet-tab ${activeSheetIndex === i ? "is-active" : ""}`}
                  onClick={() => setActiveSheetIndex(i)}
                >
                  Sheet {String(i + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
          )}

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
              className="phase2-sheet-wrap"
              style={{
                "--sheet-ratio": project.sheet.widthMm / project.sheet.heightMm,
                "--zoom": zoom / 100,
                "--pan-x": `${pan.x}px`,
                "--pan-y": `${pan.y}px`,
              }}
            >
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
                <b>{(currentSheetMetrics?.usableUtilizationPct || 0).toFixed(1)}%</b> usable
              </span>
              <span className="phase2-metric-item">
                Used:{" "}
                <b>
                  {((currentSheetMetrics?.placedNetAreaMm2 || 0) / (unitFactor * unitFactor)).toFixed(
                    displayUnit === "in" ? 2 : 0,
                  )}
                </b>{" "}
                {displayUnit}² (
                <b>
                  {(currentSheetMetrics?.grossAreaMm2
                    ? (currentSheetMetrics.placedNetAreaMm2 / currentSheetMetrics.grossAreaMm2) * 100
                    : 0
                  ).toFixed(1)}
                  %
                </b>
                )
              </span>
              <span className="phase2-metric-item">
                Wastage:{" "}
                <b>
                  {((currentSheetMetrics?.unusedGrossAreaMm2 || 0) / (unitFactor * unitFactor)).toFixed(
                    displayUnit === "in" ? 2 : 0,
                  )}
                </b>{" "}
                {displayUnit}² (
                <b>
                  {(currentSheetMetrics?.grossAreaMm2
                    ? (currentSheetMetrics.unusedGrossAreaMm2 / currentSheetMetrics.grossAreaMm2) * 100
                    : 0
                  ).toFixed(1)}
                  %
                </b>
                )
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
            <p style={{ margin: 0, color: "#4a5d52" }}>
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

      {/* Raster Trace Modal */}
      {rasterPrompt && (
        <div className="phase2-modal-backdrop">
          <div className="phase2-modal" role="dialog" aria-modal="true" aria-label="Raster trace settings">
            <div className="phase2-modal-head">
              <h2>Trace raster image — {rasterPrompt.file.name}</h2>
              <button className="phase2-icon-button" onClick={() => setRasterPrompt(null)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: 0, color: "#4a5d52" }}>
              PNG/JPG images are pixel approximations. Specify the target physical width in millimetres and threshold.
            </p>
            <label className="phase2-check-row">
              <span>Physical width (mm)</span>
              <input
                type="number"
                min="1"
                className="phase2-select"
                value={rasterPrompt.targetWidthMm}
                onChange={(e) => setRasterPrompt({ ...rasterPrompt, targetWidthMm: e.target.value })}
              />
            </label>
            <label className="phase2-check-row">
              <span>Threshold ({rasterPrompt.threshold})</span>
              <input
                type="range"
                min="10"
                max="245"
                value={rasterPrompt.threshold}
                onChange={(e) => setRasterPrompt({ ...rasterPrompt, threshold: Number(e.target.value) })}
              />
            </label>
            <label className="phase2-check-row">
              <span>Channel</span>
              <select
                className="phase2-select"
                value={rasterPrompt.channel}
                onChange={(e) => setRasterPrompt({ ...rasterPrompt, channel: e.target.value })}
              >
                <option value="luma">Brightness (dark shapes)</option>
                <option value="alpha">Alpha transparency</option>
              </select>
            </label>
            <label className="phase2-check-row">
              <span>Invert mask</span>
              <input
                type="checkbox"
                checked={rasterPrompt.invert}
                onChange={(e) => setRasterPrompt({ ...rasterPrompt, invert: e.target.checked })}
              />
            </label>
            <div className="phase2-modal-actions">
              <button className="phase2-button phase2-quiet" onClick={() => setRasterPrompt(null)}>
                Cancel
              </button>
              <button className="phase2-button phase2-primary" onClick={confirmRasterPrompt}>
                Trace contours
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {exportModalOpen && (
        <div className="phase2-modal-backdrop">
          <div className="phase2-modal" role="dialog" aria-modal="true" aria-label="Export layout">
            <div className="phase2-modal-head">
              <h2>Export layout</h2>
              <button className="phase2-icon-button" onClick={() => setExportModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <label className="phase2-check-row">
              <span>File name</span>
              <input
                type="text"
                className="phase2-select"
                style={{ width: 230 }}
                value={exportFileName}
                placeholder="dott-nest-layout"
                onChange={(e) => setExportFileName(e.target.value)}
              />
            </label>
            <label className="phase2-check-row">
              <span>Format</span>
              <select className="phase2-select" value={exportFormat} onChange={(e) => setExportFormat(e.target.value)}>
                <option value="svg">SVG — Exact curves (mm)</option>
                <option value="dxf">DXF — ASCII R2000 (mm, y-up)</option>
                <option value="pdf">Vector PDF — 72 pt/in</option>
                <option value="zip">ZIP Bundle — All sheets + reports</option>
                <option value="png">PNG Preview (not cut file)</option>
                <option value="jpg">JPG Preview (not cut file)</option>
                <option value="json">JSON Job Report</option>
                <option value="csv">CSV Placement Table</option>
              </select>
            </label>
            {(exportFormat === "svg" || exportFormat === "zip") && (
              <label className="phase2-check-row">
                <span>Include non-cut sheet border reference</span>
                <input
                  type="checkbox"
                  checked={exportIncludeRef}
                  onChange={(e) => setExportIncludeRef(e.target.checked)}
                />
              </label>
            )}
            {(exportFormat === "png" || exportFormat === "jpg") && (
              <label className="phase2-check-row">
                <span>Preview DPI</span>
                <input
                  type="number"
                  min="72"
                  max="600"
                  className="phase2-select"
                  value={exportDpi}
                  onChange={(e) => setExportDpi(Number(e.target.value) || 150)}
                />
              </label>
            )}
            <p style={{ margin: 0, fontSize: 12, color: "#4a5d52" }}>
              Cut path ordering: engraving first, inner holes before outer contours, hole-hosted parts before enclosing parts.
            </p>
            <div className="phase2-modal-actions">
              <button className="phase2-button phase2-quiet" onClick={() => setExportModalOpen(false)}>
                Cancel
              </button>
              <button className="phase2-button phase2-primary" onClick={executeExport}>
                Download {exportFormat.toUpperCase()}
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
              <span>Start nesting</span><span className="phase2-kbd">Ctrl/Cmd + Enter</span>
              <span>Save .dottnest project</span><span className="phase2-kbd">Ctrl/Cmd + S</span>
              <span>Export modal</span><span className="phase2-kbd">Ctrl/Cmd + E</span>
              <span>Undo / Redo</span><span className="phase2-kbd">Ctrl/Cmd + Z / Y</span>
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
    </main>
  );
}
