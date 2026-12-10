"use client";

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Copy,
  Download,
  FilePlus2,
  FileUp,
  Grid2X2,
  HardDrive,
  HelpCircle,
  Loader2,
  Lock,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SquareDashedBottom,
  SquarePen,
  Trash2,
  Undo2,
  Unlock,
  WandSparkles,
  X,
} from "lucide-react";
import {
  computeSettingsHash,
  createProject,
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
  { fill: "rgba(24, 155, 108, 0.24)", stroke: "#147a55" }, // Mint
  { fill: "rgba(14, 165, 233, 0.22)", stroke: "#0284c7" }, // Sky
  { fill: "rgba(139, 92, 246, 0.22)", stroke: "#7c3aed" }, // Violet
  { fill: "rgba(245, 158, 11, 0.22)", stroke: "#d97706" }, // Amber
  { fill: "rgba(244, 63, 94, 0.20)", stroke: "#e11d48" },  // Rose
  { fill: "rgba(20, 184, 166, 0.22)", stroke: "#0f766e" }, // Teal
  { fill: "rgba(99, 102, 241, 0.22)", stroke: "#4f46e5" }, // Indigo
  { fill: "rgba(234, 88, 12, 0.20)", stroke: "#c2410c" },  // Coral
  { fill: "rgba(132, 204, 22, 0.22)", stroke: "#4d7c0f" }, // Lime
  { fill: "rgba(217, 70, 239, 0.20)", stroke: "#a21caf" }, // Magenta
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
  const viewBox = `${minX} ${minY} ${width} ${height}`;
  const pathData = contours
    .map((contour) => contour.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ") + " Z")
    .join(" ");
  const engraveD = engravePaths
    .map((ep) => ep.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" "))
    .join(" ");
  return (
    <svg className={className} viewBox={viewBox} role="img" aria-label="Imported vector contour">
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
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleKeepOutPointerDown = (e, ko) => {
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
      {keepOuts.map((ko) => (
        <polygon
          key={ko.id}
          points={ko.points.map((p) => `${p.x},${p.y}`).join(" ")}
          className={`phase2-keepout ${selectedKeepOutId === ko.id ? "is-selected" : ""}`}
          onPointerDown={(e) => handleKeepOutPointerDown(e, ko)}
        />
      ))}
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
            style={!isInvalid && color ? { fill: color.fill, stroke: isSel ? "#111827" : color.stroke } : undefined}
            onPointerDown={(e) => handlePointerDown(e, placement)}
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
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState("info");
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
  const [settingsOpen, setSettingsOpen] = useState(false);

  const fileInputRef = useRef(null);
  const workerRef = useRef(null);
  const preNestSnapshotRef = useRef(null);

  const showMessage = useCallback((text, kind = "info") => {
    setMessage(text);
    setMessageKind(kind);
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
    setHistory((h) => ({
      past: [...h.past.slice(-24), { project: snapProject, result: snapResult }],
      future: [],
    }));
  }, []);

  const commitProject = useCallback(
    (updater, recordHistory = true) => {
      setProject((current) => {
        const nextBase = typeof updater === "function" ? updater(current) : { ...current, ...updater };
        const next = {
          ...nextBase,
          revision: (current.revision ?? 0) + 1,
          updatedAt: new Date().toISOString(),
        };
        if (recordHistory) {
          pushHistory(current, result);
        }
        return next;
      });
    },
    [pushHistory, result],
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.past.length) return h;
      const previous = h.past[h.past.length - 1];
      setProject(previous.project);
      setResult(previous.result);
      showMessage("Undid last change.", "info");
      return { past: h.past.slice(0, -1), future: [{ project, result }, ...h.future] };
    });
  }, [project, result, showMessage]);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (!h.future.length) return h;
      const next = h.future[0];
      setProject(next.project);
      setResult(next.result);
      showMessage("Redid change.", "info");
      return { past: [...h.past, { project, result }], future: h.future.slice(1) };
    });
  }, [project, result, showMessage]);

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

  const appendImportedItems = useCallback(
    (imported, fileName) => {
      const sourceRecord = { ...imported.source, id: crypto.randomUUID() };
      commitProject((cur) => ({
        ...cur,
        sources: [...cur.sources, sourceRecord],
        parts: [...cur.parts, ...imported.items],
      }));
      if (imported.items.length) setSelectedId(imported.items[0].id);
      setResult(null);
      const warnText = imported.warnings?.slice(1).join("\n") || "";
      showMessage(
        `Imported ${imported.items.length} part(s) from ${fileName}.${warnText ? `\n${warnText}` : ""}`,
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
          lockedInstances: project.lockedInstances || {},
        },
      });
    } catch {
      const next = nestPolygons(includedParts, project.sheet, {
        ...(project.settings || {}),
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
      setResult((prev) => {
        if (!prev?.placements) return prev;
        if (!commit && !dragStartResultRef.current) {
          dragStartResultRef.current = prev;
        }
        if (commit) {
          const snapshot = dragStartResultRef.current || prev;
          dragStartResultRef.current = null;
          pushHistory(project, snapshot);
        }
        const placements = prev.placements.map((p) => {
          if (p.instanceId !== instanceId) return p;
          if (nextX == null || nextY == null) return p;
          const part = project.parts.find((item) => item.id === p.partId);
          if (!part) return p;
          const geom = transformPartPolygon(part, nextX, nextY, p.rotationDeg, p.mirrored);
          return { ...p, xMm: nextX, yMm: nextY, ...geom };
        });
        if (!commit) return { ...prev, placements };
        const validation = revalidatePlacements(placements, prev.unplaced || [], project);
        return { ...prev, placements, validation };
      });
    },
    [project, pushHistory, revalidatePlacements],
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
      if (!commit && !keepOutDragStartRef.current) {
        keepOutDragStartRef.current = project;
      }
      const updater = (cur) => ({
        ...cur,
        sheet: {
          ...cur.sheet,
          keepOuts: (cur.sheet.keepOuts || []).map((ko) => {
            if (ko.id !== keepOutId) return ko;
            if (x == null || y == null || w == null || h == null) return ko;
            const safeW = Math.max(5, w);
            const safeH = Math.max(5, h);
            return {
              ...ko,
              points: [
                { x, y },
                { x: x + safeW, y },
                { x: x + safeW, y: y + safeH },
                { x, y: y + safeH },
              ],
            };
          }),
        },
      });
      if (commit) {
        const snap = keepOutDragStartRef.current || project;
        keepOutDragStartRef.current = null;
        pushHistory(snap, result);
        setProject((cur) => ({
          ...updater(cur),
          revision: (cur.revision ?? 0) + 1,
          updatedAt: new Date().toISOString(),
        }));
        setResult((prev) =>
          prev?.placements
            ? { ...prev, validation: revalidatePlacements(prev.placements, prev.unplaced || [], project) }
            : prev,
        );
      } else {
        setProject(updater);
      }
    },
    [project, pushHistory, result, revalidatePlacements],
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

      pushHistory(project, result);
      setResult((prev) => {
        const placements = prev.placements.map((p) =>
          p.instanceId === target.instanceId
            ? { ...p, xMm: nextX, yMm: nextY, rotationDeg: nextRot, mirrored: nextMirror, ...geom }
            : p,
        );
        const validation = revalidatePlacements(placements, prev.unplaced || [], project);
        return { ...prev, placements, validation };
      });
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
      <header className="phase2-topbar">
        <Link className="phase2-brand" href="/" aria-label="DottNest home">
          <span className="phase2-brand-mark">D</span>
          <span>DottNest</span>
        </Link>
        <span className="phase2-divider" />
        <label className="phase2-project-name">
          {project.name}
          <span className="phase2-local">
            <HardDrive size={13} /> IndexedDB Local
          </span>
        </label>
        <div className="phase2-top-actions">
          <button
            className={`phase2-button phase2-quiet ${settingsOpen ? "phase2-selected" : ""}`}
            onClick={() => setSettingsOpen((v) => !v)}
            title="Nesting configuration"
          >
            <Settings size={15} /> Settings
          </button>
          <button
            className="phase2-button phase2-quiet"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
          >
            <HelpCircle size={15} /> Shortcuts
          </button>
          <button
            className="phase2-button phase2-quiet"
            onClick={() =>
              downloadText(`${project.name || "dott-nest"}.dottnest`, serializeProject(project), "application/json")
            }
          >
            <Save size={15} /> Save .dottnest
          </button>
          <button className="phase2-button phase2-quiet" onClick={resetProject}>
            <FilePlus2 size={15} /> New
          </button>
          <button
            className="phase2-button phase2-primary"
            onClick={() => setExportModalOpen(true)}
            disabled={!result?.placements?.length}
          >
            <Download size={15} /> Export
          </button>
        </div>
      </header>

      <nav className="phase2-toolbar" aria-label="Workspace tools">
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
        <button className="phase2-button phase2-quiet" onClick={addKeepOutRect} title="Add keep-out rectangle">
          <SquareDashedBottom size={15} /> + Keep-out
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
        {selectedInstanceId && (
          <>
            <span className="phase2-divider" />
            <button
              className="phase2-button phase2-quiet"
              onClick={() => transformSelectedPlacement(90)}
              title="Rotate 90° (R)"
            >
              <RotateCw size={14} /> 90°
            </button>
            <button
              className="phase2-button phase2-quiet"
              onClick={() => transformSelectedPlacement(0, false, true)}
              title="Toggle Lock (L)"
            >
              {result?.placements?.find((p) => p.instanceId === selectedInstanceId)?.locked ? (
                <Unlock size={14} />
              ) : (
                <Lock size={14} />
              )}
              Lock
            </button>
          </>
        )}
        <span className="phase2-toolbar-note">
          <ShieldCheck size={14} /> True-shape NFP engine · Worker ready
        </span>
      </nav>

      {message && (
        <div className={`phase2-feedback phase2-feedback-${messageKind}`} role={messageKind === "error" ? "alert" : "status"}>
          <span className="phase2-feedback-copy">{message}</span>
          <button className="phase2-feedback-dismiss" onClick={() => showMessage("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      {settingsOpen ? (
        <section className="phase2-settings-page" aria-label="Nesting configuration">
          <div className="phase2-settings-container">
            <div className="phase2-settings-head">
              <h1>Nesting configuration</h1>
              <button className="phase2-button phase2-quiet" onClick={() => setSettingsOpen(false)}>
                <ArrowLeft size={14} /> Back to workspace
              </button>
            </div>

            <div className="phase2-settings-group">
              <h2>Nesting configuration</h2>
              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Display units</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                      <input
                        type="radio"
                        name="displayUnit"
                        checked={(project.settings?.displayUnit || "mm") === "in"}
                        onChange={() =>
                          commitProject((cur) => ({
                            ...cur,
                            settings: { ...cur.settings, displayUnit: "in" },
                          }))
                        }
                      />
                      inches
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                      <input
                        type="radio"
                        name="displayUnit"
                        checked={(project.settings?.displayUnit || "mm") === "mm"}
                        onChange={() =>
                          commitProject((cur) => ({
                            ...cur,
                            settings: { ...cur.settings, displayUnit: "mm" },
                          }))
                        }
                      />
                      mm
                    </label>
                  </div>
                  <p className="phase2-settings-hint">Internal geometry always stays in exact millimetres.</p>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Space between parts</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min="0"
                      step={displayUnit === "in" ? "0.02" : "0.5"}
                      value={toDisplay(project.sheet.gapMm)}
                      onChange={(e) => {
                        const val = Math.max(0, fromDisplay(e.target.value));
                        commitProject((cur) => ({
                          ...cur,
                          sheet: { ...cur.sheet, gapMm: val },
                          settings: { ...cur.settings, gapMm: val },
                        }));
                        setResult(null);
                      }}
                    />
                    <span>{displayUnit}</span>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Curve tolerance</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min={displayUnit === "in" ? "0.001" : "0.01"}
                      max={displayUnit === "in" ? "0.1" : "2"}
                      step={displayUnit === "in" ? "0.001" : "0.01"}
                      value={toDisplay(project.settings?.toleranceMm ?? 0.05, displayUnit === "in" ? 4 : 2)}
                      onChange={(e) => {
                        const val = Math.max(0.01, Math.min(2, fromDisplay(e.target.value) || 0.05));
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, toleranceMm: val },
                        }));
                      }}
                    />
                    <span>{displayUnit}</span>
                  </div>
                  <p className="phase2-settings-hint">Applies to newly imported curve flattening; exact curves are preserved for export.</p>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Part rotations</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <select
                      value={project.settings?.rotationPolicy || "orthogonal"}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, rotationPolicy: e.target.value },
                        }));
                        setResult(null);
                      }}
                    >
                      <option value="none">1 orientation (0°)</option>
                      <option value="orthogonal">4 orientations (90°)</option>
                      <option value="45deg">8 orientations (45°)</option>
                      <option value="15deg">24 orientations (15°)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Optimization type</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <select
                      value={project.settings?.objective || "compact"}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, objective: e.target.value },
                        }));
                      }}
                    >
                      <option value="compact">Compact corner (2D)</option>
                      <option value="strip">Gravity / Minimize feed length</option>
                    </select>
                  </div>
                  <p className="phase2-settings-hint">True-shape NFP candidate placement running in a background Web Worker.</p>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Grain direction</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <select
                      value={project.settings?.grainDirection || "none"}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, grainDirection: e.target.value },
                        }));
                        setResult(null);
                      }}
                    >
                      <option value="none">None (free within policy)</option>
                      <option value="x">Horizontal (0° / 180° only)</option>
                      <option value="y">Vertical (0° / 180° only)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="phase2-settings-group">
              <h2>Material / sheet</h2>
              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Sheet width</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min={displayUnit === "in" ? "0.5" : "10"}
                      step={displayUnit === "in" ? "0.1" : "1"}
                      value={toDisplay(project.sheet.widthMm)}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          sheet: { ...cur.sheet, widthMm: Math.max(10, fromDisplay(e.target.value) || 10) },
                        }));
                        setResult(null);
                      }}
                    />
                    <span>{displayUnit}</span>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Sheet height</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min={displayUnit === "in" ? "0.5" : "10"}
                      step={displayUnit === "in" ? "0.1" : "1"}
                      value={toDisplay(project.sheet.heightMm)}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          sheet: { ...cur.sheet, heightMm: Math.max(10, fromDisplay(e.target.value) || 10) },
                        }));
                        setResult(null);
                      }}
                    />
                    <span>{displayUnit}</span>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Edge margin</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min="0"
                      step={displayUnit === "in" ? "0.02" : "0.5"}
                      value={toDisplay(project.sheet.marginMm)}
                      onChange={(e) => {
                        commitProject((cur) => ({
                          ...cur,
                          sheet: { ...cur.sheet, marginMm: Math.max(0, fromDisplay(e.target.value)) },
                        }));
                        setResult(null);
                      }}
                    />
                    <span>{displayUnit}</span>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Number of sheets</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={project.settings?.maxSheets ?? 10}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, maxSheets: val },
                        }));
                      }}
                    />
                  </div>
                  <p className="phase2-settings-hint">Pieces that do not fit on one sheet continue onto the next sheet.</p>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Show canvas grid</span>
                <div className="phase2-settings-control">
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, paddingTop: 6, fontSize: 12 }}>
                    <input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} />
                    50 mm sheet reference grid
                  </label>
                </div>
              </div>
            </div>

            <div className="phase2-settings-group">
              <h2>Import / Export</h2>
              <div className="phase2-settings-row">
                <span className="phase2-settings-label">SVG default scale</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <select
                      value={project.settings?.defaultSvgPpi ?? 96}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, defaultSvgPpi: Number(e.target.value) || 96 },
                        }))
                      }
                    >
                      <option value={96}>96 px/in (CSS / Inkscape)</option>
                      <option value={72}>72 pt/in (Illustrator)</option>
                      <option value={90}>90 px/in (Legacy Inkscape)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Endpoint stitch tolerance</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min={displayUnit === "in" ? "0.001" : "0.01"}
                      max={displayUnit === "in" ? "0.1" : "2"}
                      step={displayUnit === "in" ? "0.001" : "0.01"}
                      value={toDisplay(project.settings?.stitchToleranceMm ?? 0.05, displayUnit === "in" ? 4 : 2)}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, stitchToleranceMm: Math.max(0.01, fromDisplay(e.target.value) || 0.05) },
                        }))
                      }
                    />
                    <span>{displayUnit}</span>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">DXF export units</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <select
                      value={project.settings?.dxfExportUnit || "mm"}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, dxfExportUnit: e.target.value },
                        }))
                      }
                    >
                      <option value="mm">Millimetres (mm)</option>
                      <option value="in">Inches (in)</option>
                      <option value="cm">Centimetres (cm)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="phase2-settings-group">
              <h2>Laser & clearance options</h2>
              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Kerf width (conservative)</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min="0"
                      step={displayUnit === "in" ? "0.002" : "0.05"}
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
                    <span>{displayUnit}</span>
                  </div>
                  <p className="phase2-settings-hint">Adds conservative clearance during nesting without modifying original export outlines.</p>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Hole & mirror options</span>
                <div className="phase2-settings-control" style={{ gap: 6, paddingTop: 4 }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12 }}>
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
                    Allow nesting smaller parts inside enclosed holes
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12 }}>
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
                    Allow horizontal mirroring
                  </label>
                </div>
              </div>
            </div>

            <div className="phase2-settings-group">
              <h2>Meta-heuristic fine tuning</h2>
              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Time budget</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <select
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
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">GA population</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min="4"
                      max="40"
                      value={project.settings?.gaPopulation ?? 10}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, gaPopulation: Math.max(4, Math.min(40, Number(e.target.value) || 10)) },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">GA mutation rate</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={project.settings?.gaMutationRate ?? 60}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, gaMutationRate: Math.max(0, Math.min(100, Number(e.target.value) || 60)) },
                        }))
                      }
                    />
                    <span>%</span>
                  </div>
                </div>
              </div>

              <div className="phase2-settings-row">
                <span className="phase2-settings-label">Random seed</span>
                <div className="phase2-settings-control">
                  <div className="phase2-settings-input-line">
                    <input
                      type="number"
                      value={project.settings?.seed ?? 42}
                      onChange={(e) =>
                        commitProject((cur) => ({
                          ...cur,
                          settings: { ...cur.settings, seed: Number(e.target.value) || 42 },
                        }))
                      }
                    />
                  </div>
                  <p className="phase2-settings-hint">Fixed seed produces reproducible placement orderings.</p>
                </div>
              </div>
            </div>

            <div className="phase2-settings-foot">
              <span>✓ Settings save automatically on this device (IndexedDB)</span>
              <button className="phase2-button phase2-primary" onClick={() => setSettingsOpen(false)}>
                Done
              </button>
            </div>
          </div>
        </section>
      ) : (
      <section
        className="phase2-workspace"
        style={{
          "--left-sidebar-w": `${leftSidebarW}px`,
          "--right-sidebar-w": `${rightSidebarW}px`,
        }}
      >
        <aside className="phase2-parts-panel">
          <div className="phase2-panel-heading">
            <div>
              <span className="phase2-kicker">PROJECT CONTENTS</span>
              <h1>
                Parts <span>{project.parts.length}</span>
              </h1>
            </div>
            <button className="phase2-icon-button" onClick={() => fileInputRef.current?.click()} aria-label="Import design">
              <FileUp size={16} />
            </button>
          </div>
          {project.sources.map((source) => (
            <div className="phase2-source" key={source.id}>
              <span className="phase2-source-dot" />
              {source.name}
              <small>{source.format.toUpperCase()}</small>
            </div>
          ))}
          {project.parts.length > 0 && (
            <div className="phase2-list-actions">
              <span>{includedCount} included</span>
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
                <PolygonPreview
                  points={part.points}
                  holes={part.holes}
                  engravePaths={part.engravePaths}
                  color={partColorMap.get(part.id)}
                />
                <span className="phase2-part-detail">
                  <strong>{part.name}</strong>
                  <small>
                    {toDisplay(part.widthMm, 2)} × {toDisplay(part.heightMm, 2)} {displayUnit}
                    {part.holes?.length ? ` · ${part.holes.length} hole${part.holes.length > 1 ? "s" : ""}` : ""}
                  </small>
                </span>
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
                <span className="phase2-operation">{part.operation}</span>
              </div>
            ))}
            {!project.parts.length && (
              <div className="phase2-empty-parts">
                <span className="phase2-empty-icon">
                  <FileUp size={19} />
                </span>
                <strong>Your parts will appear here</strong>
                <p>Import an SVG, DXF, Vector PDF, or PNG/JPG image to extract individual parts and holes.</p>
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
          <footer className="phase2-panel-footer">Exact source curves are preserved for export.</footer>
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
                    <span>Nesting shapes…</span>
                    <small>
                      {nestingJob.placedCount}/{includedCount} placed · trial {nestingJob.evaluations}/{nestingJob.maxTrials || 8} · {(nestingJob.elapsedMs / 1000).toFixed(1)}s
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
                onSelectKeepOut={setSelectedKeepOutId}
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
                  <strong>No parts imported yet</strong>
                  <p>Import an SVG, DXF, PDF, or image to inspect its contours.</p>
                </div>
              </div>
            )}
          </div>

          <div className="phase2-results-strip">
            <span>
              <b>{result?.placements?.length || 0}</b> placed
            </span>
            <span>
              <b>{result?.unplaced?.length || 0}</b> unplaced
            </span>
            <span>
              <b>{(currentSheetMetrics?.usableUtilizationPct || 0).toFixed(1)}%</b> usable
            </span>
            <span>
              <b>{toDisplay(currentSheetMetrics?.occupiedLengthMm || 0, 2)}</b> {displayUnit} feed length
            </span>
            {result && (
              <button onClick={() => setResult(null)}>
                <RotateCcw size={13} /> Clear
              </button>
            )}
          </div>
        </section>

        <div
          className={`phase2-resizer ${resizingSide === "right" ? "is-active" : ""}`}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize settings sidebar"
          title="Drag to resize · Double-click to reset"
          onPointerDown={(e) => startResize("right", e.clientX)}
          onDoubleClick={() => setRightSidebarW(340)}
        />

        <aside className="phase2-inspector">
          <div className="phase2-panel-heading">
            <div>
              <span className="phase2-kicker">DOCUMENT SETTINGS</span>
              <h2>Sheet & nesting</h2>
            </div>
          </div>
          <div className="phase2-inspector-scroll">
          <div className="phase2-fields">
            {[
              { key: "widthMm", label: "Sheet width" },
              { key: "heightMm", label: "Sheet height" },
              { key: "marginMm", label: "Edge margin" },
              { key: "gapMm", label: "Part gap" },
            ].map(({ key, label }) => (
              <label className="phase2-field" key={key}>
                <span>{label}</span>
                <span className="phase2-input-wrap">
                  <input
                    type="number"
                    min="0"
                    step={displayUnit === "in" ? "0.05" : "0.5"}
                    value={toDisplay(project.sheet[key])}
                    onChange={(event) => {
                      const val = Math.max(0, fromDisplay(event.target.value));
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
              </label>
            ))}
          </div>

          <div className="phase2-inspector-section">
            <span className="phase2-kicker">SOLVER & CLEARANCE</span>
            <label className="phase2-check-row">
              <span>Rotation</span>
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
            </label>
            <label className="phase2-check-row">
              <span>Budget</span>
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
            </label>
            <label className="phase2-check-row">
              <span>Objective</span>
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
            </label>
            <label className="phase2-check-row">
              <span>Kerf ({displayUnit})</span>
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
            </label>
            <label className="phase2-check-row">
              <span>Allow hole packing</span>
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
            </label>
            <label className="phase2-check-row">
              <span>Allow mirroring</span>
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

          {project.sheet.keepOuts?.length > 0 && (
            <div className="phase2-inspector-section">
              <span className="phase2-kicker">KEEP-OUT ZONES ({project.sheet.keepOuts.length})</span>
              {project.sheet.keepOuts.map((ko) => {
                const kb = polygonBounds(ko.points);
                const kx = Math.round(kb.minX * 10) / 10;
                const ky = Math.round(kb.minY * 10) / 10;
                const kw = Math.round((kb.maxX - kb.minX) * 10) / 10;
                const kh = Math.round((kb.maxY - kb.minY) * 10) / 10;
  return (
                  <div key={ko.id} style={{ borderBottom: "1px solid #edf2ef", paddingBottom: 8 }}>
                    <div className="phase2-check-row">
                      <strong>{ko.name}</strong>
                      <button
                        className="phase2-button phase2-quiet"
                        style={{ height: 24, padding: "0 8px" }}
                        onClick={() => {
                          commitProject((cur) => ({
                            ...cur,
                            sheet: {
                              ...cur.sheet,
                              keepOuts: cur.sheet.keepOuts.filter((k) => k.id !== ko.id),
                            },
                          }));
                          setResult(null);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="phase2-keepout-grid">
                      <label>
                        X
                        <input type="number" value={kx} onChange={(e) => updateKeepOutRect(ko.id, Number(e.target.value), ky, kw, kh, true)} />
                      </label>
                      <label>
                        Y
                        <input type="number" value={ky} onChange={(e) => updateKeepOutRect(ko.id, kx, Number(e.target.value), kw, kh, true)} />
                      </label>
                      <label>
                        W
                        <input type="number" min="5" value={kw} onChange={(e) => updateKeepOutRect(ko.id, kx, ky, Number(e.target.value), kh, true)} />
                      </label>
                      <label>
                        H
                        <input type="number" min="5" value={kh} onChange={(e) => updateKeepOutRect(ko.id, kx, ky, kw, Number(e.target.value), true)} />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          </div>

          <div className="phase2-nest-action">
            <span>
              {includedCount} requested · seed {project.settings?.seed ?? 42}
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
                  Trial {nestingJob.evaluations}/{nestingJob.maxTrials || 8} · {nestingJob.placedCount}/{includedCount} placed · {(nestingJob.elapsedMs / 1000).toFixed(1)}s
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
        </aside>
      </section>
      )}

      <footer className="phase2-statusbar">
        <span>
          <i /> Local-first IndexedDB storage
        </span>
        <span>mm · top-left origin · rev {project.revision}</span>
        <span className="phase2-status-message" role="status">
          {message}
        </span>
      </footer>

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
