import {
  boundsOverlap,
  convexHull,
  offsetPolygon,
  pointInPolygon,
  polygonBoundaryDistance,
  polygonBounds,
  polygonsIntersect,
  polygonsWithinDistance,
  translatePolygon,
} from "../core/polygon.js";

/**
 * Compute candidate placement origins (x, y) for moving polygon `localPoly` (whose bounds start at 0,0)
 * against sheet usable bounds, keep-outs, already-placed polygons, and optional holes.
 */
export function generateCandidates({
  localPoly,
  localBounds,
  placedOnSheet,
  sheet,
  effectiveGap,
  holePacking = false,
  keepOuts = [],
}) {
  const margin = sheet.marginMm ?? 0;
  const w = localBounds.maxX - localBounds.minX;
  const h = localBounds.maxY - localBounds.minY;
  const minX = margin;
  const minY = margin;
  const maxX = sheet.widthMm - margin - w;
  const maxY = sheet.heightMm - margin - h;

  if (maxX < minX - 1e-8 || maxY < minY - 1e-8) {
    return [];
  }

  const candidates = [];
  const seen = new Set();
  const addCandidate = (x, y) => {
    if (x < minX - 1e-6 || y < minY - 1e-6 || x > maxX + 1e-6 || y > maxY + 1e-6) return;
    const cx = Math.max(minX, Math.min(maxX, x));
    const cy = Math.max(minY, Math.min(maxY, y));
    const key = `${Math.round(cx)},${Math.round(cy)}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ x: cx, y: cy });
  };

  // 1. IFP corners + shelf/column anchors beyond current occupied extent
  addCandidate(minX, minY);
  addCandidate(maxX, minY);
  addCandidate(minX, maxY);

  let maxPlacedX = minX;
  let maxPlacedY = minY;
  for (const placed of placedOnSheet) {
    if (placed.bounds.maxX > maxPlacedX) maxPlacedX = placed.bounds.maxX;
    if (placed.bounds.maxY > maxPlacedY) maxPlacedY = placed.bounds.maxY;
  }
  if (placedOnSheet.length > 0) {
    addCandidate(maxPlacedX + effectiveGap, minY);
    addCandidate(minX, maxPlacedY + effectiveGap);
    // 12x12 open-space grid so empty pockets on large sheets are never missed
    const cols = 12;
    const rows = 12;
    for (let r = 0; r <= rows; r += 1) {
      const gy = minY + ((maxY - minY) * r) / rows;
      for (let c = 0; c <= cols; c += 1) {
        const gx = minX + ((maxX - minX) * c) / cols;
        addCandidate(gx, gy);
      }
    }
  }

  // 2. Keep-out boundary candidates
  for (const ko of keepOuts) {
    const kb = ko.bounds || polygonBounds(ko.points);
    addCandidate(kb.maxX + effectiveGap, minY);
    addCandidate(minX, kb.maxY + effectiveGap);
    addCandidate(kb.minX - w - effectiveGap, minY);
    addCandidate(minX, kb.minY - h - effectiveGap);
  }

  // 3. NFP-inspired contact & interlocking candidates around each placed part
  // Always include the 4 bounding extremes + evenly sampled hull vertices so all sides are probed
  const hull = convexHull(localPoly);
  const movingKeyPts = [];
  if (localPoly.length <= 12) {
    movingKeyPts.push(...localPoly);
  } else {
    let ptMinX = localPoly[0];
    let ptMaxX = localPoly[0];
    let ptMinY = localPoly[0];
    let ptMaxY = localPoly[0];
    for (const p of localPoly) {
      if (p.x < ptMinX.x) ptMinX = p;
      if (p.x > ptMaxX.x) ptMaxX = p;
      if (p.y < ptMinY.y) ptMinY = p;
      if (p.y > ptMaxY.y) ptMaxY = p;
    }
    movingKeyPts.push(ptMinX, ptMaxX, ptMinY, ptMaxY);
    const hullStep = Math.max(1, Math.floor(hull.length / 6));
    for (let i = 0; i < hull.length && movingKeyPts.length < 10; i += hullStep) {
      movingKeyPts.push(hull[i]);
    }
  }

  for (const placed of placedOnSheet) {
    const pb = placed.bounds;
    // Bounding-box orbital positions (fast outer contacts)
    addCandidate(pb.maxX + effectiveGap, pb.minY);
    addCandidate(pb.minX, pb.maxY + effectiveGap);
    addCandidate(pb.maxX + effectiveGap, minY);
    addCandidate(minX, pb.maxY + effectiveGap);
    addCandidate(pb.minX - w - effectiveGap, pb.minY);
    addCandidate(pb.minX, pb.minY - h - effectiveGap);

    // Inner-pocket AABB quadrant probes for concave shapes (J, L, U, C, etc.)
    if (pb.maxX - pb.minX > w + effectiveGap && pb.maxY - pb.minY > h + effectiveGap) {
      addCandidate(pb.minX + effectiveGap, pb.minY + effectiveGap);
      addCandidate(pb.maxX - w - effectiveGap, pb.minY + effectiveGap);
      addCandidate(pb.minX + effectiveGap, pb.maxY - h - effectiveGap);
      addCandidate(pb.maxX - w - effectiveGap, pb.maxY - h - effectiveGap);
    }

    // True-shape vertex-to-vertex contacts (sampled for O(1) per-pair candidate count)
    const expandedPlaced = placed.expandedPolygon || offsetPolygon(placed.polygon, effectiveGap + 0.02);
    const maxSamplesA = placedOnSheet.length > 40 ? 3 : 5;
    const maxSamplesB = placedOnSheet.length > 40 ? 3 : 4;
    const stepA = Math.max(1, Math.floor(expandedPlaced.length / maxSamplesA));
    const stepB = Math.max(1, Math.floor(movingKeyPts.length / maxSamplesB));

    for (let i = 0; i < expandedPlaced.length; i += stepA) {
      const targetPt = expandedPlaced[i];
      for (let j = 0; j < movingKeyPts.length; j += stepB) {
        const movPt = movingKeyPts[j];
        addCandidate(targetPt.x - movPt.x, targetPt.y - movPt.y);
      }
    }

    // Concave pocket / inner-corner probing along placed bounds
    addCandidate(pb.minX + (pb.maxX - pb.minX) * 0.5, pb.maxY + effectiveGap);
    addCandidate(pb.maxX + effectiveGap, pb.minY + (pb.maxY - pb.minY) * 0.5);
  }

  // 4. Optional hole-packing candidates
  if (holePacking) {
    for (const placed of placedOnSheet) {
      if (!placed.holes?.length) continue;
      for (const hole of placed.holes) {
        const hb = polygonBounds(hole);
        if (hb.maxX - hb.minX < w + 2 * effectiveGap || hb.maxY - hb.minY < h + 2 * effectiveGap) continue;
        addCandidate(hb.minX + effectiveGap, hb.minY + effectiveGap);
        addCandidate((hb.minX + hb.maxX - w) / 2, (hb.minY + hb.maxY - h) / 2);
        addCandidate(hb.maxX - w - effectiveGap, hb.minY + effectiveGap);
        addCandidate(hb.minX + effectiveGap, hb.maxY - h - effectiveGap);
      }
    }
  }

  // Sort candidates bottom-left (x-primary or y-primary depending on objective, handled by caller or default y-then-x)
  return candidates;
}

export function isValidPlacementAt({
  localPoly,
  x,
  y,
  placedOnSheet,
  sheet,
  effectiveGap,
  holePacking = false,
  keepOuts = [],
}) {
  const margin = sheet.marginMm ?? 0;
  const poly = translatePolygon(localPoly, x, y);
  const bounds = polygonBounds(poly);

  if (
    bounds.minX < margin - 1e-7 ||
    bounds.minY < margin - 1e-7 ||
    bounds.maxX > sheet.widthMm - margin + 1e-7 ||
    bounds.maxY > sheet.heightMm - margin + 1e-7
  ) {
    return { valid: false, holeHostedBy: null };
  }

  for (const ko of keepOuts) {
    const kb = ko.bounds || polygonBounds(ko.points);
    if (!boundsOverlap(bounds, kb, effectiveGap)) continue;
    if (
      polygonsIntersect(poly, ko.points) ||
      (effectiveGap > 0 && polygonsWithinDistance(poly, ko.points, effectiveGap - 1e-7))
    ) {
      return { valid: false, holeHostedBy: null };
    }
  }

  let holeHostedBy = null;
  for (const item of placedOnSheet) {
    if (!boundsOverlap(bounds, item.bounds, effectiveGap)) continue;

    // Check if poly is strictly inside one of item's holes (when holePacking is enabled)
    if (holePacking && item.holes?.length) {
      let insideHole = false;
      for (const hole of item.holes) {
        const hb = polygonBounds(hole);
        if (
          bounds.minX >= hb.minX + effectiveGap - 1e-7 &&
          bounds.maxX <= hb.maxX - effectiveGap + 1e-7 &&
          bounds.minY >= hb.minY + effectiveGap - 1e-7 &&
          bounds.maxY <= hb.maxY - effectiveGap + 1e-7 &&
          poly.every((p) => pointInPolygon(p, hole)) &&
          polygonBoundaryDistance(poly, hole) + 1e-7 >= effectiveGap
        ) {
          insideHole = true;
          holeHostedBy = item.instanceId;
          break;
        }
      }
      if (insideHole) continue;
    }

    if (
      polygonsIntersect(poly, item.polygon) ||
      (effectiveGap > 0 && polygonsWithinDistance(poly, item.polygon, effectiveGap - 1e-7))
    ) {
      return { valid: false, holeHostedBy: null };
    }
  }

  return { valid: true, holeHostedBy };
}

/**
 * Compact a valid placement toward the sheet origin using multi-pass X -> Y -> X sliding.
 */
export function compactPlacement({
  localPoly,
  startX,
  startY,
  placedOnSheet,
  sheet,
  effectiveGap,
  holePacking,
  keepOuts,
}) {
  const margin = sheet.marginMm ?? 0;

  const slideAxis = (pos, axis, steps) => {
    let { x, y } = pos;
    for (const step of steps) {
      while ((axis === "x" ? x : y) - step >= margin - 1e-7) {
        const nx = axis === "x" ? x - step : x;
        const ny = axis === "y" ? y - step : y;
        const check = isValidPlacementAt({
          localPoly,
          x: nx,
          y: ny,
          placedOnSheet,
          sheet,
          effectiveGap,
          holePacking,
          keepOuts,
        });
        if (!check.valid) break;
        x = nx;
        y = ny;
      }
    }
    return { x, y };
  };

  // Path A: slide X then Y (then fine pass)
  let a = slideAxis({ x: startX, y: startY }, "x", [16, 4, 1, 0.25]);
  a = slideAxis(a, "y", [16, 4, 1, 0.25]);
  a = slideAxis(a, "x", [2, 0.5, 0.1]);
  a = slideAxis(a, "y", [2, 0.5, 0.1]);

  // Path B: slide Y then X (tucks deeper into L/J-shaped pockets)
  let b = slideAxis({ x: startX, y: startY }, "y", [16, 4, 1, 0.25]);
  b = slideAxis(b, "x", [16, 4, 1, 0.25]);
  b = slideAxis(b, "y", [2, 0.5, 0.1]);
  b = slideAxis(b, "x", [2, 0.5, 0.1]);

  const sumA = a.x + a.y;
  const sumB = b.x + b.y;
  if (Math.abs(sumB - sumA) > 1e-4 ? sumB < sumA : b.x < a.x) {
    return b;
  }
  return a;
}
