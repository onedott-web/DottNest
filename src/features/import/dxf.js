import {
  buildContainmentTree,
  ensureCCW,
  ensureCW,
  isSimplePolygon,
  polygonArea,
  polygonBounds,
} from "../core/polygon.js";
import { curvePathBounds, flattenCurvePath, polygonToCurvePath, transformCurvePath } from "../core/curves.js";
import { toMillimetres } from "../core/units.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_ENTITIES = 20_000;
const MAX_BLOCK_DEPTH = 16;
const DXF_UNITS = Object.freeze({ 1: "in", 2: "ft", 4: "mm", 5: "cm", 6: "m" });

function readPairs(source) {
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (lines.length < 4 || /AutoCAD Binary DXF/i.test(source.slice(0, 32))) {
    throw new Error("Only ASCII DXF files are supported.");
  }
  if (lines.length % 2 !== 0) lines.pop();
  return Array.from({ length: lines.length / 2 }, (_, index) => ({
    code: Number(lines[index * 2].trim()),
    value: lines[index * 2 + 1].trim(),
  })).filter((pair) => Number.isInteger(pair.code));
}

function findUnitCode(pairs) {
  for (let index = 0; index < pairs.length - 1; index += 1) {
    if (pairs[index].code === 9 && pairs[index].value === "$INSUNITS") {
      const unitPair = pairs.slice(index + 1).find((pair) => pair.code === 70);
      return unitPair ? Number(unitPair.value) : 0;
    }
  }
  return 0;
}

function readBlocks(pairs) {
  const blocks = new Map();
  const sectionStart = pairs.findIndex(
    (pair, index) => pair.code === 2 && pair.value === "BLOCKS" && pairs[index - 1]?.code === 0 && pairs[index - 1]?.value === "SECTION",
  );
  if (sectionStart < 0) return blocks;

  let currentBlock = null;
  let currentEntity = null;
  for (let i = sectionStart + 1; i < pairs.length && pairs[i].value !== "ENDSEC"; i += 1) {
    const pair = pairs[i];
    if (pair.code === 0) {
      if (pair.value === "BLOCK") {
        currentBlock = { name: "", baseX: 0, baseY: 0, entities: [] };
        currentEntity = null;
      } else if (pair.value === "ENDBLK") {
        if (currentBlock && currentBlock.name) blocks.set(currentBlock.name, currentBlock);
        currentBlock = null;
        currentEntity = null;
      } else if (currentBlock) {
        currentEntity = { type: pair.value, values: [] };
        currentBlock.entities.push(currentEntity);
      }
      continue;
    }
    if (currentEntity) {
      currentEntity.values.push(pair);
    } else if (currentBlock) {
      if (pair.code === 2) currentBlock.name = pair.value;
      else if (pair.code === 10) currentBlock.baseX = Number(pair.value) || 0;
      else if (pair.code === 20) currentBlock.baseY = Number(pair.value) || 0;
    }
  }
  return blocks;
}

function readEntities(pairs) {
  const sectionStart = pairs.findIndex(
    (pair, index) => pair.code === 2 && pair.value === "ENTITIES" && pairs[index - 1]?.code === 0 && pairs[index - 1]?.value === "SECTION",
  );
  if (sectionStart < 0) throw new Error("DXF has no ENTITIES section.");
  const entities = [];
  for (let index = sectionStart + 1; index < pairs.length && pairs[index].value !== "ENDSEC"; index += 1) {
    if (pairs[index].code !== 0) continue;
    if (pairs[index].value === "POLYLINE") {
      const poly = { type: "POLYLINE", values: [], vertices: [] };
      for (index += 1; index < pairs.length && !(pairs[index].code === 0 && pairs[index].value === "SEQEND"); index += 1) {
        if (pairs[index].code === 0 && pairs[index].value === "VERTEX") {
          const v = [];
          for (index += 1; index < pairs.length && pairs[index].code !== 0; index += 1) v.push(pairs[index]);
          index -= 1;
          poly.vertices.push(v);
        } else if (pairs[index].code !== 0) {
          poly.values.push(pairs[index]);
        }
      }
      entities.push(poly);
      continue;
    }
    const entity = { type: pairs[index].value, values: [] };
    for (index += 1; index < pairs.length && pairs[index].code !== 0; index += 1) entity.values.push(pairs[index]);
    index -= 1;
    entities.push(entity);
    if (entities.length > MAX_ENTITIES) throw new Error("DXF exceeds the 20,000 entity safety limit.");
  }
  return entities;
}

function numberValue(entity, code, required = true, fallback = 0) {
  const pair = entity.values.find((value) => value.code === code);
  if (!pair && !required) return fallback;
  const number = Number(pair?.value);
  if (!Number.isFinite(number)) throw new Error(`DXF ${entity.type} has an invalid coordinate or measurement.`);
  return number;
}

function bulgeSegmentToCurve(p1, p2, bulge) {
  if (Math.abs(bulge) < 1e-10) {
    return { type: "L", x: p2.x, y: p2.y };
  }
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-10) return { type: "L", x: p2.x, y: p2.y };
  const theta = 4 * Math.atan(Math.abs(bulge));
  const radius = chord / (2 * Math.sin(theta / 2));
  const largeArc = Math.abs(bulge) > 1;
  // In DXF y-up, positive bulge is CCW. After y -> -y flip (y-down), CCW becomes CW (sweep = true).
  const sweep = bulge > 0;
  return {
    type: "A",
    rx: radius,
    ry: radius,
    xAxisRotation: 0,
    largeArc,
    sweep,
    x: p2.x,
    y: p2.y,
  };
}

function verticesToCurvePath(vertices, closed, operation = "cut") {
  const segments = [{ type: "M", x: vertices[0].x, y: -vertices[0].y }];
  const count = closed ? vertices.length : vertices.length - 1;
  for (let i = 0; i < count; i += 1) {
    const curr = vertices[i];
    const next = vertices[(i + 1) % vertices.length];
    const p1 = { x: curr.x, y: -curr.y };
    const p2 = { x: next.x, y: -next.y };
    segments.push(bulgeSegmentToCurve(p1, p2, curr.bulge || 0));
  }
  if (closed) segments.push({ type: "Z" });
  return { segments, closed, operation };
}

function entityToCurvePath(entity, scale, operation = "cut") {
  if (entity.type === "LWPOLYLINE") {
    const flags = numberValue(entity, 70, false, 0);
    const closed = Boolean(flags & 1);
    const vertices = [];
    for (const pair of entity.values) {
      if (pair.code === 10) vertices.push({ x: Number(pair.value) * scale, y: NaN, bulge: 0 });
      else if (pair.code === 20 && vertices.length) vertices[vertices.length - 1].y = Number(pair.value) * scale;
      else if (pair.code === 42 && vertices.length) vertices[vertices.length - 1].bulge = Number(pair.value);
    }
    if (vertices.length < (closed ? 3 : 2) || vertices.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
      throw new Error("DXF LWPOLYLINE has incomplete vertex coordinates.");
    }
    return verticesToCurvePath(vertices, closed, operation);
  }

  if (entity.type === "POLYLINE") {
    const flags = numberValue(entity, 70, false, 0);
    const closed = Boolean(flags & 1);
    const vertices = entity.vertices.map((v) => {
      const get = (c, req = true) => {
        const p = v.find((x) => x.code === c);
        if (!p && !req) return 0;
        return Number(p?.value);
      };
      return { x: get(10) * scale, y: get(20) * scale, bulge: get(42, false) };
    });
    if (vertices.length < (closed ? 3 : 2) || vertices.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
      throw new Error("DXF POLYLINE has incomplete vertex coordinates.");
    }
    return verticesToCurvePath(vertices, closed, operation);
  }

  if (entity.type === "CIRCLE") {
    const cx = numberValue(entity, 10) * scale;
    const cy = -numberValue(entity, 20) * scale;
    const r = numberValue(entity, 40) * scale;
    if (r <= 0) throw new Error("DXF circles require a positive radius.");
    return {
      segments: [
        { type: "M", x: cx + r, y: cy },
        { type: "A", rx: r, ry: r, xAxisRotation: 0, largeArc: false, sweep: true, x: cx, y: cy + r },
        { type: "A", rx: r, ry: r, xAxisRotation: 0, largeArc: false, sweep: true, x: cx - r, y: cy },
        { type: "A", rx: r, ry: r, xAxisRotation: 0, largeArc: false, sweep: true, x: cx, y: cy - r },
        { type: "A", rx: r, ry: r, xAxisRotation: 0, largeArc: false, sweep: true, x: cx + r, y: cy },
        { type: "Z" },
      ],
      closed: true,
      operation,
    };
  }

  if (entity.type === "ARC") {
    const cx = numberValue(entity, 10) * scale;
    const cy = -numberValue(entity, 20) * scale;
    const r = numberValue(entity, 40) * scale;
    const startDeg = numberValue(entity, 50);
    const endDeg = numberValue(entity, 51);
    if (r <= 0) throw new Error("DXF arcs require a positive radius.");
    let sweepDeg = endDeg - startDeg;
    if (sweepDeg <= 0) sweepDeg += 360;
    const sRad = (startDeg * Math.PI) / 180;
    const eRad = (endDeg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(sRad);
    const y1 = cy - r * Math.sin(sRad);
    const x2 = cx + r * Math.cos(eRad);
    const y2 = cy - r * Math.sin(eRad);
    return {
      segments: [
        { type: "M", x: x1, y: y1 },
        { type: "A", rx: r, ry: r, xAxisRotation: 0, largeArc: sweepDeg > 180, sweep: false, x: x2, y: y2 },
      ],
      closed: false,
      operation,
    };
  }

  if (entity.type === "ELLIPSE") {
    const cx = numberValue(entity, 10) * scale;
    const cy = -numberValue(entity, 20) * scale;
    const mx = numberValue(entity, 11) * scale;
    const my = -numberValue(entity, 21) * scale;
    const ratio = numberValue(entity, 40);
    const rx = Math.hypot(mx, my);
    const ry = rx * ratio;
    const rotDeg = (Math.atan2(my, mx) * 180) / Math.PI;
    if (rx <= 0 || ry <= 0) throw new Error("DXF ellipse requires positive axes.");
    const cos = Math.cos((rotDeg * Math.PI) / 180);
    const sin = Math.sin((rotDeg * Math.PI) / 180);
    const pt = (lx, ly) => ({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
    const p0 = pt(rx, 0);
    const p1 = pt(0, ry);
    const p2 = pt(-rx, 0);
    const p3 = pt(0, -ry);
    return {
      segments: [
        { type: "M", x: p0.x, y: p0.y },
        { type: "A", rx, ry, xAxisRotation: rotDeg, largeArc: false, sweep: true, x: p1.x, y: p1.y },
        { type: "A", rx, ry, xAxisRotation: rotDeg, largeArc: false, sweep: true, x: p2.x, y: p2.y },
        { type: "A", rx, ry, xAxisRotation: rotDeg, largeArc: false, sweep: true, x: p3.x, y: p3.y },
        { type: "A", rx, ry, xAxisRotation: rotDeg, largeArc: false, sweep: true, x: p0.x, y: p0.y },
        { type: "Z" },
      ],
      closed: true,
      operation,
    };
  }

  if (entity.type === "SPLINE") {
    const flags = Math.round(numberValue(entity, 70, 0));
    const degree = Math.max(1, Math.round(numberValue(entity, 71, 3)));
    const knots = entity.values.filter((v) => v.code === 40).map((v) => Number(v.value)).filter(Number.isFinite);
    const weights = entity.values.filter((v) => v.code === 41).map((v) => Number(v.value)).filter(Number.isFinite);

    const ctrlPts = [];
    for (let i = 0; i < entity.values.length; i += 1) {
      if (entity.values[i].code === 10) {
        const x = Number(entity.values[i].value) * scale;
        const yEntry = entity.values[i + 1]?.code === 20 ? entity.values[i + 1] : null;
        const y = -(yEntry ? Number(yEntry.value) : 0) * scale;
        if (Number.isFinite(x) && Number.isFinite(y)) ctrlPts.push({ x, y });
      }
    }

    const fitPts = [];
    for (let i = 0; i < entity.values.length; i += 1) {
      if (entity.values[i].code === 11) {
        const x = Number(entity.values[i].value) * scale;
        const yEntry = entity.values[i + 1]?.code === 21 ? entity.values[i + 1] : null;
        const y = -(yEntry ? Number(yEntry.value) : 0) * scale;
        if (Number.isFinite(x) && Number.isFinite(y)) fitPts.push({ x, y });
      }
    }

    let sampled = [];
    if (ctrlPts.length >= 2) {
      const p = Math.min(degree, ctrlPts.length - 1);
      const n = ctrlPts.length - 1;
      let U = knots;
      if (U.length < n + p + 2) {
        // Synthesize clamped uniform knot vector
        const m = n + p + 1;
        U = [];
        for (let k = 0; k <= m; k += 1) {
          if (k <= p) U.push(0);
          else if (k >= m - p) U.push(1);
          else U.push((k - p) / (m - 2 * p));
        }
      }

      const evalNurbs = (u) => {
        const clampedU = Math.min(u, uMax - 1e-10);
        const N = new Array(n + 1).fill(0);
        for (let i = 0; i <= n; i += 1) {
          if (clampedU >= U[i] && clampedU < U[i + 1]) {
            N[i] = 1;
          }
        }
        for (let d = 1; d <= p; d += 1) {
          for (let i = 0; i <= n - d; i += 1) {
            const denom1 = U[i + d] - U[i];
            const denom2 = U[i + d + 1] - U[i + 1];
            const term1 = denom1 > 1e-12 ? ((clampedU - U[i]) / denom1) * N[i] : 0;
            const term2 = denom2 > 1e-12 ? ((U[i + d + 1] - clampedU) / denom2) * (N[i + 1] || 0) : 0;
            N[i] = term1 + term2;
          }
        }
        let sx = 0;
        let sy = 0;
        let sw = 0;
        for (let i = 0; i <= n; i += 1) {
          const w = weights[i] ?? 1;
          const basis = N[i] * w;
          sx += ctrlPts[i].x * basis;
          sy += ctrlPts[i].y * basis;
          sw += basis;
        }
        return sw > 1e-12 ? { x: sx / sw, y: sy / sw } : ctrlPts[0];
      };

      let polyLen = 0;
      for (let i = 1; i < ctrlPts.length; i += 1) {
        polyLen += Math.hypot(ctrlPts[i].x - ctrlPts[i - 1].x, ctrlPts[i].y - ctrlPts[i - 1].y);
      }
      const steps = Math.max(16, Math.min(256, Math.ceil(polyLen / 0.5)));
      const uMin = U[p];
      const uMax = U[n + 1];
      for (let s = 0; s <= steps; s += 1) {
        const u = uMin + (s / steps) * (uMax - uMin);
        sampled.push(evalNurbs(u));
      }
    } else if (fitPts.length >= 2) {
      sampled = fitPts;
    }

    if (sampled.length < 2) {
      throw new Error("DXF SPLINE entity has insufficient points.");
    }

    const first = sampled[0];
    const last = sampled[sampled.length - 1];
    const isClosed = (flags & 1) !== 0 || Math.hypot(first.x - last.x, first.y - last.y) <= 0.05;
    if (isClosed && Math.hypot(first.x - last.x, first.y - last.y) <= 0.05) {
      sampled.pop();
    }

    const segments = [
      { type: "M", x: sampled[0].x, y: sampled[0].y },
      ...sampled.slice(1).map((pt) => ({ type: "L", x: pt.x, y: pt.y })),
      ...(isClosed ? [{ type: "Z" }] : []),
    ];

    return {
      segments,
      closed: isClosed,
      operation,
    };
  }

  if (entity.type === "LINE") {
    const x1 = numberValue(entity, 10) * scale;
    const y1 = -numberValue(entity, 20) * scale;
    const x2 = numberValue(entity, 11) * scale;
    const y2 = -numberValue(entity, 21) * scale;
    return {
      segments: [
        { type: "M", x: x1, y: y1 },
        { type: "L", x: x2, y: y2 },
      ],
      closed: false,
      operation,
    };
  }

  throw new Error(`DXF entity ${entity.type} is not supported; no geometry was skipped.`);
}

function stitchOpenCurves(openCurves, toleranceMm = 0.05) {
  const remaining = openCurves.map((c) => {
    const first = c.curve.segments[0];
    const lastSeg = c.curve.segments[c.curve.segments.length - 1];
    return {
      ...c,
      start: { x: first.x, y: first.y },
      end: { x: lastSeg.x, y: lastSeg.y },
    };
  });
  const closed = [];
  const stillOpen = [];

  while (remaining.length > 0) {
    const chain = remaining.shift();
    let changed = true;
    while (changed) {
      changed = false;
      if (Math.hypot(chain.end.x - chain.start.x, chain.end.y - chain.start.y) <= toleranceMm && chain.curve.segments.length >= 3) {
        chain.curve.segments.push({ type: "Z" });
        chain.curve.closed = true;
        closed.push(chain);
        changed = false;
        break;
      }
      for (let i = 0; i < remaining.length; i += 1) {
        const cand = remaining[i];
        if (cand.layer !== chain.layer) continue;
        if (Math.hypot(chain.end.x - cand.start.x, chain.end.y - cand.start.y) <= toleranceMm) {
          chain.curve.segments.push(...cand.curve.segments.slice(1));
          chain.end = cand.end;
          remaining.splice(i, 1);
          changed = true;
          break;
        }
        if (Math.hypot(chain.end.x - cand.end.x, chain.end.y - cand.end.y) <= toleranceMm) {
          // Reverse simple line/arc chain if 2-point segment
          if (cand.curve.segments.length === 2 && cand.curve.segments[1].type === "L") {
            chain.curve.segments.push({ type: "L", x: cand.start.x, y: cand.start.y });
            chain.end = cand.start;
            remaining.splice(i, 1);
            changed = true;
            break;
          }
        }
      }
    }
    if (!chain.curve.closed) {
      if (Math.hypot(chain.end.x - chain.start.x, chain.end.y - chain.start.y) <= toleranceMm && chain.curve.segments.length >= 3) {
        chain.curve.segments.push({ type: "Z" });
        chain.curve.closed = true;
        closed.push(chain);
      } else {
        stillOpen.push(chain);
      }
    }
  }
  return { closed, stillOpen };
}

function expandInserts(entities, blocks, scale, depth = 0) {
  if (depth > MAX_BLOCK_DEPTH) throw new Error("DXF INSERT block recursion exceeds safety limit.");
  const expanded = [];
  for (const entity of entities) {
    if (entity.type !== "INSERT") {
      expanded.push({ entity, matrix: [1, 0, 0, 1, 0, 0] });
      continue;
    }
    const blockName = entity.values.find((v) => v.code === 2)?.value;
    const block = blockName ? blocks.get(blockName) : null;
    if (!block) throw new Error(`DXF INSERT references unknown block "${blockName || ""}".`);
    const ix = numberValue(entity, 10, false, 0) * scale;
    const iy = -numberValue(entity, 20, false, 0) * scale;
    const sx = numberValue(entity, 41, false, 1);
    const sy = numberValue(entity, 42, false, 1);
    const rotDeg = -numberValue(entity, 50, false, 0);
    const rad = (rotDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const matrix = [cos * sx, sin * sx, -sin * sy, cos * sy, ix - block.baseX * scale, iy + block.baseY * scale];
    const sub = expandInserts(block.entities, blocks, scale, depth + 1);
    for (const item of sub) {
      expanded.push({ entity: item.entity, matrix });
    }
  }
  return expanded;
}

export async function inspectDxfFile(file, options = {}) {
  const { overrideUnit = null, toleranceMm = 0.05, stitchLines = false } = options;
  if (file.size > MAX_FILE_BYTES) throw new Error("DXF is larger than the 10 MB import limit.");
  const sourceText = await file.text();
  const pairs = readPairs(sourceText);
  const unitCode = findUnitCode(pairs);
  const detectedUnit = DXF_UNITS[unitCode] || overrideUnit;
  if (!detectedUnit) {
    throw new Error("DXF units are missing or unsupported. Set INSUNITS to inches, feet, millimetres, centimetres or metres, then export again.");
  }
  const scale = toMillimetres(1, detectedUnit);
  const blocks = readBlocks(pairs);
  const rawEntities = readEntities(pairs);
  const expanded = expandInserts(rawEntities, blocks, scale);

  const allowedTypes = stitchLines
    ? new Set(["LWPOLYLINE", "POLYLINE", "CIRCLE", "ARC", "ELLIPSE", "SPLINE", "LINE"])
    : new Set(["LWPOLYLINE", "POLYLINE", "CIRCLE", "ARC", "ELLIPSE", "SPLINE"]);

  const unsupported = expanded.find(({ entity }) => !allowedTypes.has(entity.type));
  if (unsupported) {
    throw new Error(`DXF entity ${unsupported.entity.type} is not supported; no geometry was skipped.`);
  }
  if (!expanded.length) {
    throw new Error("DXF contains no supported closed LWPOLYLINE or CIRCLE entities.");
  }

  const closedContours = [];
  const openCandidates = [];
  const diagnostics = [];

function cleanPolygonPoints(points, eps = 1e-4) {
  let cleaned = [];
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    const prev = cleaned[cleaned.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > eps) {
      cleaned.push(pt);
    }
  }
  while (cleaned.length > 2) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= eps) {
      cleaned.pop();
    } else {
      break;
    }
  }
  // Remove immediate 180-degree backtrack spikes (A -> B -> A)
  let changed = true;
  while (changed && cleaned.length >= 4) {
    changed = false;
    for (let i = 0; i < cleaned.length; i += 1) {
      const prev = cleaned[(i - 1 + cleaned.length) % cleaned.length];
      const cur = cleaned[i];
      const next = cleaned[(i + 1) % cleaned.length];
      if (Math.hypot(prev.x - next.x, prev.y - next.y) <= eps) {
        cleaned.splice(i, 1);
        changed = true;
        break;
      }
      const dx1 = cur.x - prev.x;
      const dy1 = cur.y - prev.y;
      const dx2 = next.x - cur.x;
      const dy2 = next.y - cur.y;
      const len1 = Math.hypot(dx1, dy1);
      const len2 = Math.hypot(dx2, dy2);
      if (len1 > eps && len2 > eps) {
        const dot = (dx1 * dx2 + dy1 * dy2) / (len1 * len2);
        if (dot < -0.999999) {
          cleaned.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
  }
  return cleaned;
}

  for (const { entity, matrix } of expanded) {
    const layer = entity.values.find((v) => v.code === 8)?.value || "0";
    const operation = /engrave|score|etch/i.test(layer) ? "engrave" : "cut";
    const rawCurve = entityToCurvePath(entity, scale, operation);
    const curve = transformCurvePath(rawCurve, matrix);
    if (curve.closed) {
      const points = cleanPolygonPoints(flattenCurvePath(curve, toleranceMm));
      const areaMm2 = points.length >= 3 ? polygonArea(points) : 0;
      if (points.length >= 3 && areaMm2 > 1e-4) {
        if (!isSimplePolygon(points)) {
          diagnostics.push(`Contour on layer "${layer}" has touching or self-intersecting edges; imported for review.`);
        }
        closedContours.push({ points, curve, layer, operation, areaMm2 });
      } else {
        diagnostics.push(`Skipped degenerate zero-area contour on layer "${layer}".`);
      }
    } else {
      openCandidates.push({ curve, layer, operation });
    }
  }

  if (openCandidates.length > 0) {
    if (!stitchLines) {
      throw new Error("Open DXF geometry needs conversion or stitching before nesting.");
    }
    const { closed, stillOpen } = stitchOpenCurves(openCandidates, toleranceMm);
    if (closed.length > 0) {
      diagnostics.push(`Stitched ${closed.length} closed contour(s) from open DXF segments within ${toleranceMm} mm.`);
    }
    for (const c of closed) {
      const points = cleanPolygonPoints(flattenCurvePath(c.curve, toleranceMm));
      const areaMm2 = points.length >= 3 ? polygonArea(points) : 0;
      if (points.length >= 3 && areaMm2 > 1e-4) {
        if (!isSimplePolygon(points)) {
          diagnostics.push(`Stitched contour on layer "${c.layer}" has touching or self-intersecting edges; imported for review.`);
        }
        closedContours.push({ points, curve: c.curve, layer: c.layer, operation: c.operation, areaMm2 });
      }
    }
    if (stillOpen.length > 0) {
      diagnostics.push(`${stillOpen.length} open DXF segment(s) could not be closed and were skipped.`);
    }
  }

  if (!closedContours.length) {
    throw new Error("DXF contains no supported closed contours.");
  }

  const { parents, depths } = buildContainmentTree(closedContours);
  const items = [];
  let count = 1;
  for (let i = 0; i < closedContours.length; i += 1) {
    if (depths[i] % 2 === 1) continue;
    const outer = closedContours[i];
    const holeIndices = [];
    for (let j = 0; j < closedContours.length; j += 1) {
      if (parents[j] === i) holeIndices.push(j);
    }
    const holes = holeIndices.map((idx) => ensureCW(closedContours[idx].points));
    const holeCurves = holeIndices.map((idx) => closedContours[idx].curve);
    const holeArea = holeIndices.reduce((sum, idx) => sum + closedContours[idx].areaMm2, 0);
    const bounds = curvePathBounds(outer.curve);
    const pBounds = polygonBounds(outer.points);
    const minX = Math.min(bounds.minX, pBounds.minX);
    const minY = Math.min(bounds.minY, pBounds.minY);
    const maxX = Math.max(bounds.maxX, pBounds.maxX);
    const maxY = Math.max(bounds.maxY, pBounds.maxY);

    items.push({
      id: crypto.randomUUID(),
      name: outer.layer && outer.layer !== "0" ? outer.layer : `Part ${String(count).padStart(2, "0")}`,
      points: ensureCCW(outer.points),
      holes,
      engravePaths: [],
      sourceCurves: [outer.curve],
      holeCurves,
      engraveCurves: [],
      x: minX,
      y: minY,
      widthMm: maxX - minX,
      heightMm: maxY - minY,
      areaMm2: Math.max(0, outer.areaMm2 - holeArea),
      operation: outer.operation,
      quantity: 1,
      included: true,
      allowMirror: false,
      rotationPolicy: null,
      groupId: null,
      geometryRevision: 1,
      diagnostics: [],
    });
    count += 1;
  }

  return {
    source: {
      name: file.name,
      sizeBytes: file.size,
      format: "dxf",
      originalUnits: detectedUnit,
    },
    items,
    warnings: [
      `DXF curves flattened at ${toleranceMm} mm for nesting; exact curves preserved for export.`,
      ...diagnostics,
    ],
  };
}
