import {
  buildContainmentTree,
  ensureCCW,
  ensureCW,
  isSimplePolygon,
  polygonArea,
  polygonBounds,
} from "../core/polygon.js";
import { polygonToCurvePath } from "../core/curves.js";
import { MM_PER_INCH } from "../core/units.js";

function douglasPeucker(points, epsilon) {
  if (points.length <= 3) return points;
  let maxDist = 0;
  let index = 0;
  const first = points[0];
  const last = points[points.length - 1];
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const len = Math.hypot(dx, dy);

  for (let i = 1; i < points.length - 1; i += 1) {
    const p = points[i];
    const dist = len === 0
      ? Math.hypot(p.x - first.x, p.y - first.y)
      : Math.abs((p.x - first.x) * dy - (p.y - first.y) * dx) / len;
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(points.slice(0, index + 1), epsilon);
    const right = douglasPeucker(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

function simplifyClosedContour(contour, epsilon) {
  if (contour.length <= 4) return contour;
  let farIdx = 0;
  let farDist = -1;
  const p0 = contour[0];
  for (let i = 1; i < contour.length; i += 1) {
    const d = Math.hypot(contour[i].x - p0.x, contour[i].y - p0.y);
    if (d > farDist) {
      farDist = d;
      farIdx = i;
    }
  }
  if (farIdx === 0) return contour;
  const half1 = douglasPeucker(contour.slice(0, farIdx + 1), epsilon);
  const half2 = douglasPeucker([...contour.slice(farIdx), p0], epsilon);
  const merged = half1.slice(0, -1).concat(half2.slice(0, -1));
  return merged;
}

/**
 * Trace binary mask `mask[y * width + x]` (0 or 1) using Moore-Neighbor contour tracing
 * and build PartDefinitions scaled to physical millimetres.
 */
export function traceBinaryMaskToParts(mask, width, height, options = {}) {
  const {
    dpi = 96,
    targetWidthMm = null,
    simplifyMm = 0.25,
    minAreaMm2 = 4,
  } = options;

  const scaleMmPerPx = targetWidthMm && targetWidthMm > 0 ? targetWidthMm / width : MM_PER_INCH / dpi;
  const simplifyPx = Math.max(0.5, simplifyMm / scaleMmPerPx);

  // Pad mask with 1px border of 0s
  const pw = width + 2;
  const ph = height + 2;
  const grid = new Uint8Array(pw * ph);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      grid[(y + 1) * pw + (x + 1)] = mask[y * width + x] ? 1 : 0;
    }
  }

  const visitedOuter = new Uint8Array(pw * ph);
  const visitedHole = new Uint8Array(pw * ph);
  // CCW 8-connected directions so scanning CCW from backtrack keeps background on the left
  const dirs = [
    [0, -1], [-1, -1], [-1, 0], [-1, 1],
    [0, 1], [1, 1], [1, 0], [1, -1],
  ];

  const rawContours = [];

  const traceLoop = (startX, startY, targetVal, visitedMap, initialDir) => {
    const contour = [];
    let cx = startX;
    let cy = startY;
    let dir = initialDir;
    const maxSteps = pw * ph * 2;
    let steps = 0;
    let touchedBorder = false;
    do {
      if (cx === 0 || cy === 0 || cx === pw - 1 || cy === ph - 1) touchedBorder = true;
      visitedMap[cy * pw + cx] = 1;
      contour.push({ x: (cx - 1) * scaleMmPerPx, y: (cy - 1) * scaleMmPerPx });
      let found = false;
      const backtrack = (dir + 4) % 8;
      const startDir = (backtrack + 1) % 8;
      for (let k = 0; k < 8; k += 1) {
        const d = (startDir + k) % 8;
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx >= 0 && nx < pw && ny >= 0 && ny < ph && grid[ny * pw + nx] === targetVal) {
          cx = nx;
          cy = ny;
          dir = d;
          found = true;
          break;
        }
      }
      if (!found) break;
      steps += 1;
    } while ((cx !== startX || cy !== startY) && steps < maxSteps);

    if (targetVal === 0 && touchedBorder) return;

    if (contour.length >= 6) {
      const simplified = simplifyClosedContour(contour, simplifyPx * scaleMmPerPx);
      if (simplified.length >= 3 && isSimplePolygon(simplified)) {
        const areaMm2 = polygonArea(simplified);
        if (areaMm2 >= minAreaMm2) {
          rawContours.push({ points: simplified, areaMm2 });
        }
      }
    }
  };

  for (let y = 1; y < ph - 1; y += 1) {
    for (let x = 1; x < pw - 1; x += 1) {
      const idx = y * pw + x;
      if (grid[idx] === 1 && grid[idx - 1] === 0 && !visitedOuter[idx]) {
        traceLoop(x, y, 1, visitedOuter, 6);
      }
    }
  }

  if (!rawContours.length) {
    throw new Error("No contours met the minimum area threshold. Adjust threshold or invert the image.");
  }

  const { parents, depths } = buildContainmentTree(rawContours);
  const items = [];
  let partNum = 1;
  for (let i = 0; i < rawContours.length; i += 1) {
    if (depths[i] % 2 === 1) continue;
    const outer = rawContours[i];
    const holeIndices = [];
    for (let j = 0; j < rawContours.length; j += 1) {
      if (parents[j] === i) holeIndices.push(j);
    }
    const holes = holeIndices.map((idx) => ensureCW(rawContours[idx].points));
    const holeArea = holeIndices.reduce((sum, idx) => sum + rawContours[idx].areaMm2, 0);
    const bounds = polygonBounds(outer.points);
    const ccw = ensureCCW(outer.points);
    items.push({
      id: crypto.randomUUID(),
      name: `Traced ${String(partNum).padStart(2, "0")}`,
      points: ccw,
      holes,
      engravePaths: [],
      sourceCurves: [polygonToCurvePath(ccw, true, "cut")],
      holeCurves: holes.map((h) => polygonToCurvePath(h, true, "cut")),
      engraveCurves: [],
      x: bounds.minX,
      y: bounds.minY,
      widthMm: bounds.maxX - bounds.minX,
      heightMm: bounds.maxY - bounds.minY,
      areaMm2: Math.max(0, outer.areaMm2 - holeArea),
      operation: "cut",
      quantity: 1,
      included: true,
      allowMirror: false,
      rotationPolicy: null,
      groupId: null,
      geometryRevision: 1,
      diagnostics: ["Raster trace approximation — verify physical scale before cutting."],
    });
    partNum += 1;
  }
  return items;
}

export async function inspectRasterFile(file, options = {}) {
  const {
    threshold = 128,
    invert = false,
    channel = "luma", // "luma" | "alpha"
    dpi = 96,
    targetWidthMm = null,
    simplifyMm = 0.25,
  } = options;

  if (typeof document === "undefined") {
    throw new Error("Raster image decoding requires a browser canvas environment.");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not decode raster image."));
      image.src = url;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i += 1) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const a = data[i * 4 + 3];
      const val = channel === "alpha" ? a : 0.299 * r + 0.587 * g + 0.114 * b;
      const isSolid = channel === "alpha" ? val >= threshold : val < threshold;
      mask[i] = invert ? (isSolid ? 0 : 1) : (isSolid ? 1 : 0);
    }
    const items = traceBinaryMaskToParts(mask, w, h, {
      dpi: dpi * scale,
      targetWidthMm,
      simplifyMm,
    });
    return {
      source: {
        name: file.name,
        sizeBytes: file.size,
        format: file.name.split(".").at(-1)?.toLowerCase() || "raster",
        originalUnits: targetWidthMm ? `${targetWidthMm} mm width` : `${dpi} DPI`,
      },
      items,
      warnings: [
        "Raster trace produces approximated vector contours from pixels. Confirm physical dimensions before cutting.",
      ],
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
