import {
  arcSegmentToCubics,
  curvePathToSvgD,
  flattenCurvePath,
  polygonToCurvePath,
  transformCurvePath,
  transformPoint,
} from "../core/curves.js";
import { mirrorPolygonX, polygonBounds, rotatePolygon } from "../core/polygon.js";
import { MM_PER_INCH } from "../core/units.js";

const PT_PER_MM = 72 / MM_PER_INCH;

function placementMatrix(part, placement) {
  const mirrored = Boolean(placement.mirrored);
  const deg = placement.rotationDeg ?? 0;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Compute the exact local-origin shift used by the nesting engine
  const baseOuter = mirrored ? mirrorPolygonX(part.points) : part.points;
  const rotated = rotatePolygon(baseOuter, deg);
  const b = polygonBounds(rotated);
  const shiftX = -b.minX + placement.xMm;
  const shiftY = -b.minY + placement.yMm;
  const mx = mirrored ? -1 : 1;

  return [cos * mx, sin * mx, -sin, cos, shiftX, shiftY];
}

/**
 * Build ordered vector contours for a single sheet:
 * 1. Engrave paths first
 * 2. Hole-hosted parts' inner holes & outer contours before enclosing parts
 * 3. Inner holes before their enclosing outer contour
 */
export function buildSheetExportContours(project, placements, sheetIndex = 0) {
  const onSheet = placements.filter((p) => (p.sheetIndex ?? 0) === sheetIndex);
  // Sort hole-hosted parts before non-hole-hosted parts
  const ordered = [...onSheet].sort((a, b) => {
    const aHosted = a.holeHostedBy ? 0 : 1;
    const bHosted = b.holeHostedBy ? 0 : 1;
    return aHosted - bHosted;
  });

  const engraveItems = [];
  const cutItems = [];

  const usedIds = new Map();
  const makeReadableId = (rawName, suffix = "") => {
    const clean = String(rawName || "Part")
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "Part";
    const base = suffix ? `${clean}-${suffix}` : clean;
    const count = (usedIds.get(base) || 0) + 1;
    usedIds.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };

  for (const placement of ordered) {
    const part = project.parts.find((item) => item.id === placement.partId);
    const partName = part?.name || "Part";
    const copyNum = String(placement.instanceId || "").split(":").at(1) || "";
    const baseName = copyNum ? `${partName}-${copyNum}` : partName;
    const hasExactCurves = Boolean(part?.sourceCurves?.length);
    const matrix = part && hasExactCurves ? placementMatrix(part, placement) : null;

    // 1. Engraving paths
    if (part?.engraveCurves?.length && matrix) {
      for (const ec of part.engraveCurves) {
        engraveItems.push({
          id: makeReadableId(baseName, "engrave"),
          name: partName,
          curve: transformCurvePath(ec, matrix),
          points: flattenCurvePath(transformCurvePath(ec, matrix), 0.05),
        });
      }
    } else if (part?.engravePaths?.length && matrix) {
      for (const ep of part.engravePaths) {
        const pts = ep.map((pt) => transformPoint(pt, matrix));
        engraveItems.push({
          id: makeReadableId(baseName, "engrave"),
          name: partName,
          curve: polygonToCurvePath(pts, false, "engrave"),
          points: pts,
        });
      }
    }

    const isEngravePart = part?.operation === "engrave";
    const targetList = isEngravePart ? engraveItems : cutItems;

    // 2. Inner holes BEFORE outer contour
    if (hasExactCurves && part.holeCurves?.length) {
      for (let hi = 0; hi < part.holeCurves.length; hi += 1) {
        const hc = transformCurvePath(part.holeCurves[hi], matrix);
        targetList.push({
          id: makeReadableId(baseName, `hole-${hi + 1}`),
          name: partName,
          curve: hc,
          points: placement.holes?.[hi] || flattenCurvePath(hc, 0.05),
        });
      }
    } else if (placement.holes?.length) {
      for (let hi = 0; hi < placement.holes.length; hi += 1) {
        const hPts = placement.holes[hi];
        targetList.push({
          id: makeReadableId(baseName, `hole-${hi + 1}`),
          name: partName,
          curve: polygonToCurvePath(hPts, true, isEngravePart ? "engrave" : "cut"),
          points: hPts,
        });
      }
    }

    // 3. Outer contour
    if (hasExactCurves) {
      const oc = transformCurvePath(part.sourceCurves[0], matrix);
      targetList.push({
        id: makeReadableId(baseName),
        name: partName,
        curve: oc,
        points: placement.polygon,
      });
    } else {
      targetList.push({
        id: makeReadableId(baseName),
        name: partName,
        curve: polygonToCurvePath(placement.polygon, true, isEngravePart ? "engrave" : "cut"),
        points: placement.polygon,
      });
    }
  }

  return { engraveItems, cutItems };
}

export function exportSheetToSvg(project, placements, sheetIndex = 0, options = {}) {
  const { includeSheetReference = false } = options;
  const { widthMm, heightMm, marginMm } = project.sheet;
  const { engraveItems, cutItems } = buildSheetExportContours(project, placements, sheetIndex);

  const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const groups = [];
  if (engraveItems.length) {
    const paths = engraveItems
      .map((item) => `    <path id="${esc(item.id)}" data-name="${esc(item.name)}" d="${curvePathToSvgD(item.curve)}" fill="none" stroke="#0066cc" stroke-width="0.2" />`)
      .join("\n");
    groups.push(`  <g id="engrave" data-operation="engrave">\n${paths}\n  </g>`);
  }
  if (cutItems.length) {
    const paths = cutItems
      .map((item) => `    <path id="${esc(item.id)}" data-name="${esc(item.name)}" d="${curvePathToSvgD(item.curve)}" fill="none" stroke="#000000" stroke-width="0.2" />`)
      .join("\n");
    groups.push(`  <g id="cut" data-operation="cut">\n${paths}\n  </g>`);
  }
  if (includeSheetReference) {
    groups.push(
      `  <g id="sheet-reference" data-operation="reference">\n    <rect x="0" y="0" width="${widthMm}" height="${heightMm}" fill="none" stroke="#999999" stroke-width="0.2" stroke-dasharray="4 4" />\n    <rect x="${marginMm}" y="${marginMm}" width="${widthMm - 2 * marginMm}" height="${heightMm - 2 * marginMm}" fill="none" stroke="#cccccc" stroke-width="0.15" stroke-dasharray="2 2" />\n  </g>`,
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">\n${groups.join("\n")}\n</svg>`;
}

export function exportSheetToDxf(project, placements, sheetIndex = 0) {
  const { heightMm } = project.sheet;
  const exportUnit = project.settings?.dxfExportUnit || "mm";
  const insunits = exportUnit === "in" ? "1" : exportUnit === "cm" ? "5" : "4";
  const scale = exportUnit === "in" ? 1 / MM_PER_INCH : exportUnit === "cm" ? 0.1 : 1;
  const { engraveItems, cutItems } = buildSheetExportContours(project, placements, sheetIndex);
  const lines = [
    "0", "SECTION",
    "2", "HEADER",
    "9", "$ACADVER", "1", "AC1015",
    "9", "$INSUNITS", "70", insunits,
    "0", "ENDSEC",
    "0", "SECTION",
    "2", "ENTITIES",
  ];

  const writePolyline = (points, closed, layer) => {
    lines.push("0", "LWPOLYLINE", "8", layer, "90", String(points.length), "70", closed ? "1" : "0");
    for (const p of points) {
      lines.push("10", (p.x * scale).toFixed(4), "20", ((heightMm - p.y) * scale).toFixed(4));
    }
  };

  for (const item of engraveItems) {
    writePolyline(item.points, item.curve.closed !== false, "ENGRAVE");
  }
  for (const item of cutItems) {
    writePolyline(item.points, true, "CUT");
  }

  lines.push("0", "ENDSEC", "0", "EOF");
  return lines.join("\n");
}

function curvePathToPdfOps(curvePath, pageHeightMm) {
  const px = (x) => (x * PT_PER_MM).toFixed(3);
  const py = (y) => ((pageHeightMm - y) * PT_PER_MM).toFixed(3);
  const ops = [];
  let cx = 0;
  let cy = 0;

  for (const seg of curvePath.segments) {
    if (seg.type === "M") {
      cx = seg.x;
      cy = seg.y;
      ops.push(`${px(cx)} ${py(cy)} m`);
    } else if (seg.type === "L") {
      cx = seg.x;
      cy = seg.y;
      ops.push(`${px(cx)} ${py(cy)} l`);
    } else if (seg.type === "Q") {
      const c1x = cx + (2 / 3) * (seg.cx - cx);
      const c1y = cy + (2 / 3) * (seg.cy - cy);
      const c2x = seg.x + (2 / 3) * (seg.cx - seg.x);
      const c2y = seg.y + (2 / 3) * (seg.cy - seg.y);
      ops.push(`${px(c1x)} ${py(c1y)} ${px(c2x)} ${py(c2y)} ${px(seg.x)} ${py(seg.y)} c`);
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "C") {
      ops.push(`${px(seg.c1x)} ${py(seg.c1y)} ${px(seg.c2x)} ${py(seg.c2y)} ${px(seg.x)} ${py(seg.y)} c`);
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "A") {
      const cubics = arcSegmentToCubics(cx, cy, seg.rx, seg.ry, seg.xAxisRotation, seg.largeArc, seg.sweep, seg.x, seg.y);
      for (const cub of cubics) {
        if (cub.type === "L") ops.push(`${px(cub.x)} ${py(cub.y)} l`);
        else ops.push(`${px(cub.c1x)} ${py(cub.c1y)} ${px(cub.c2x)} ${py(cub.c2y)} ${px(cub.x)} ${py(cub.y)} c`);
      }
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "Z") {
      ops.push("h");
    }
  }
  ops.push("S");
  return ops.join("\n");
}

export function exportSheetToPdf(project, placements, sheetIndex = 0) {
  const { widthMm, heightMm } = project.sheet;
  const wPt = (widthMm * PT_PER_MM).toFixed(3);
  const hPt = (heightMm * PT_PER_MM).toFixed(3);
  const { engraveItems, cutItems } = buildSheetExportContours(project, placements, sheetIndex);

  const streamLines = ["0.5 w"];
  if (engraveItems.length) {
    streamLines.push("0 0.4 0.8 RG");
    for (const item of engraveItems) {
      streamLines.push(curvePathToPdfOps(item.curve, heightMm));
    }
  }
  if (cutItems.length) {
    streamLines.push("0 0 0 RG");
    for (const item of cutItems) {
      streamLines.push(curvePathToPdfOps(item.curve, heightMm));
    }
  }
  const stream = streamLines.join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Contents 4 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}
