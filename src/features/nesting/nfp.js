import {
  boundsOverlap,
  convexHull,
  offsetPolygon,
  pointInPolygon,
  polygonArea,
  polygonBoundaryDistance,
  polygonBounds,
  polygonDistance,
  polygonsIntersect,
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
    const key = `${Math.round(cx * 20)},${Math.round(cy * 20)}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ x: cx, y: cy });
  };

  // 1. IFP corners
  addCandidate(minX, minY);
  addCandidate(maxX, minY);
  addCandidate(minX, maxY);

  // 2. Keep-out boundary candidates
  for (const ko of keepOuts) {
    const kb = ko.bounds || polygonBounds(ko.points);
    addCandidate(kb.maxX + effectiveGap, minY);
    addCandidate(minX, kb.maxY + effectiveGap);
    addCandidate(kb.minX - w - effectiveGap, minY);
    addCandidate(minX, kb.minY - h - effectiveGap);
  }

  // 3. NFP-inspired contact & interlocking candidates around each placed part
  // Sample vertices of localPoly (at most 16 key vertices including extremes & convex hull)
  const hull = convexHull(localPoly);
  const movingKeyPts = localPoly.length <= 16 ? localPoly : hull.slice(0, 16);

  for (const placed of placedOnSheet) {
    const pb = placed.bounds;
    // Bounding-box orbital positions (fast outer contacts)
    addCandidate(pb.maxX + effectiveGap, pb.minY);
    addCandidate(pb.minX, pb.maxY + effectiveGap);
    addCandidate(pb.maxX + effectiveGap, minY);
    addCandidate(minX, pb.maxY + effectiveGap);
    addCandidate(pb.minX - w - effectiveGap, pb.minY);
    addCandidate(pb.minX, pb.minY - h - effectiveGap);

    // True-shape vertex-to-vertex & edge-normal contacts (captures concave pockets & interlocking!)
    const expandedPlaced = placed.expandedPolygon || offsetPolygon(placed.polygon, effectiveGap + 0.02);
    const stepA = Math.max(1, Math.floor(expandedPlaced.length / 18));
    const stepB = Math.max(1, Math.floor(movingKeyPts.length / 8));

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
    if (polygonsIntersect(poly, ko.points) || polygonDistance(poly, ko.points) + 1e-7 < effectiveGap) {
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

    if (polygonDistance(poly, item.polygon) + 1e-7 < effectiveGap) {
      return { valid: false, holeHostedBy: null };
    }
  }

  return { valid: true, holeHostedBy };
}

/**
 * Compact a valid placement toward the sheet origin (x then y) using binary-step sliding.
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
  let x = startX;
  let y = startY;
  const margin = sheet.marginMm ?? 0;

  // Slide left (X)
  for (const step of [32, 8, 2, 0.5, 0.1]) {
    while (x - step >= margin - 1e-7) {
      const check = isValidPlacementAt({
        localPoly,
        x: x - step,
        y,
        placedOnSheet,
        sheet,
        effectiveGap,
        holePacking,
        keepOuts,
      });
      if (!check.valid) break;
      x -= step;
    }
  }

  // Slide up/top-left (Y)
  for (const step of [32, 8, 2, 0.5, 0.1]) {
    while (y - step >= margin - 1e-7) {
      const check = isValidPlacementAt({
        localPoly,
        x,
        y: y - step,
        placedOnSheet,
        sheet,
        effectiveGap,
        holePacking,
        keepOuts,
      });
      if (!check.valid) break;
      y -= step;
    }
  }

  return { x, y };
}
