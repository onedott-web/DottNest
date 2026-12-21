import {
  mirrorPolygonX,
  offsetPolygon,
  polygonArea,
  polygonBounds,
  rotatePolygon,
  translatePolygon,
} from "../core/polygon.js";
import { rotationsForPolicy } from "../contracts.js";
import { compactPlacement, generateCandidates, isValidPlacementAt } from "./nfp.js";
import { validatePlacements } from "./validate.js";

function createRng(seed = 42) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getEffectiveGap(sheet, settings) {
  const gap = settings.gapMm ?? sheet.gapMm ?? 2;
  const kerf = settings.clearanceMode === "conservative" ? (settings.kerfMm ?? 0) : 0;
  return gap + kerf;
}

function simplifyPolygon(points, epsilon = 0.25) {
  if (!points || points.length <= 32) return points;
  const sqEps = epsilon * epsilon;

  const sqDistToSeg = (p, a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    const px = a.x + t * dx;
    const py = a.y + t * dy;
    return (p.x - px) ** 2 + (p.y - py) ** 2;
  };

  const rdp = (pts) => {
    if (pts.length <= 2) return pts;
    let maxD = 0;
    let idx = 0;
    const last = pts.length - 1;
    for (let i = 1; i < last; i += 1) {
      const d = sqDistToSeg(pts[i], pts[0], pts[last]);
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (maxD <= sqEps) return [pts[0], pts[last]];
    const left = rdp(pts.slice(0, idx + 1));
    const right = rdp(pts.slice(idx));
    return [...left.slice(0, -1), ...right];
  };

  const closed = [...points, points[0]];
  const simplified = rdp(closed);
  simplified.pop();
  return simplified.length >= 3 ? simplified : points;
}

function buildVariants(part, allowedRotations, allowMirror, effectiveGap) {
  const variants = [];
  const mirrors = allowMirror ? [false, true] : [false];
  for (const mirrored of mirrors) {
    const baseOuter = mirrored ? mirrorPolygonX(part.points) : part.points;
    const baseHoles = (part.holes || []).map((h) => (mirrored ? mirrorPolygonX(h) : h));
    for (const deg of allowedRotations) {
      const rotated = rotatePolygon(baseOuter, deg);
      const b = polygonBounds(rotated);
      const localPoly = translatePolygon(rotated, -b.minX, -b.minY);
      const localBounds = { minX: 0, minY: 0, maxX: b.maxX - b.minX, maxY: b.maxY - b.minY };
      const localHoles = baseHoles.map((h) => translatePolygon(rotatePolygon(h, deg), -b.minX, -b.minY));
      const searchPoly = simplifyPolygon(localPoly, 0.25);
      const extraBuffer = searchPoly !== localPoly ? 0.25 : 0;
      variants.push({
        rotationDeg: deg,
        mirrored,
        localPoly,
        localBounds,
        localHoles,
        width: localBounds.maxX,
        height: localBounds.maxY,
        offsetX: -b.minX,
        offsetY: -b.minY,
        expandedLocal: offsetPolygon(searchPoly, effectiveGap + 0.02 + extraBuffer),
      });
    }
  }
  return variants;
}

function scoreLayout(placements, unplaced, sheetCount, objective, grainDirection = "none") {
  const unplacedCount = unplaced.length;
  let maxExtent = 0;
  let totalAreaExtent = 0;
  let compactnessSum = 0;
  const sheetBounds = new Map();
  for (const p of placements) {
    compactnessSum += p.bounds.maxX + p.bounds.maxY;
    const sb = sheetBounds.get(p.sheetIndex) || { maxX: 0, maxY: 0 };
    if (p.bounds.maxX > sb.maxX) sb.maxX = p.bounds.maxX;
    if (p.bounds.maxY > sb.maxY) sb.maxY = p.bounds.maxY;
    sheetBounds.set(p.sheetIndex, sb);
  }
  for (const sb of sheetBounds.values()) {
    maxExtent +=
      grainDirection === "y"
        ? objective === "strip"
          ? sb.maxX
          : sb.maxX + sb.maxY
        : objective === "strip"
          ? sb.maxY
          : sb.maxX + sb.maxY;
    totalAreaExtent += sb.maxX * sb.maxY;
  }
  return {
    unplacedCount,
    sheetCount,
    maxExtent,
    totalAreaExtent,
    compactnessSum,
  };
}

function isBetterScore(a, b) {
  if (!b) return true;
  if (a.unplacedCount !== b.unplacedCount) return a.unplacedCount < b.unplacedCount;
  if (a.sheetCount !== b.sheetCount) return a.sheetCount < b.sheetCount;
  if (Math.abs(a.maxExtent - b.maxExtent) > 1e-4) return a.maxExtent < b.maxExtent;
  if (Math.abs(a.totalAreaExtent - b.totalAreaExtent) > 1e-4) return a.totalAreaExtent < b.totalAreaExtent;
  return a.compactnessSum < b.compactnessSum - 1e-4;
}

function evaluateOrder({
  orderedInstances,
  variantsByPartId,
  sheet,
  effectiveGap,
  maxSheets,
  holePacking,
  objective,
  grainDirection = "none",
  lockedInstances = {},
  rotationBias = null,
  deadline = 0,
}) {
  const keepOuts = (sheet.keepOuts || []).map((ko) => ({ ...ko, bounds: polygonBounds(ko.points) }));
  const sheetsPlaced = Array.from({ length: maxSheets }, () => []);
  const usableAreaPerSheet = Math.max(
    0,
    (sheet.widthMm - 2 * (sheet.marginMm ?? 0)) * (sheet.heightMm - 2 * (sheet.marginMm ?? 0)),
  );
  const sheetUsedArea = new Float64Array(maxSheets);
  const placements = [];
  const unplaced = [];
  let checks = 0;

  // 1. Place locked instances first
  const remaining = [];
  for (const inst of orderedInstances) {
    const lock = lockedInstances[inst.instanceId];
    if (!lock) {
      remaining.push(inst);
      continue;
    }
    const sIdx = Math.max(0, Math.min(maxSheets - 1, lock.sheetIndex ?? 0));
    const variants = variantsByPartId.get(inst.id);
    const variant =
      variants.find((v) => v.rotationDeg === lock.rotationDeg && v.mirrored === Boolean(lock.mirrored)) ||
      variants[0];
    const poly = translatePolygon(variant.localPoly, lock.xMm, lock.yMm);
    const holes = variant.localHoles.map((h) => translatePolygon(h, lock.xMm, lock.yMm));
    const bounds = polygonBounds(poly);
    const item = {
      partId: inst.id,
      instanceId: inst.instanceId,
      sheetIndex: sIdx,
      xMm: lock.xMm,
      yMm: lock.yMm,
      rotationDeg: lock.rotationDeg ?? variant.rotationDeg,
      mirrored: Boolean(lock.mirrored),
      locked: true,
      polygon: poly,
      holes,
      bounds,
      expandedPolygon: translatePolygon(variant.expandedLocal, lock.xMm, lock.yMm),
      areaMm2: inst.areaMm2 ?? polygonArea(poly),
      holeHostedBy: null,
    };
    sheetsPlaced[sIdx].push(item);
    placements.push(item);
  }

  // 2. Place remaining instances using NFP/IFP candidates + compaction
  let highestSheetUsed = placements.reduce((m, p) => Math.max(m, p.sheetIndex), -1);

  for (let idx = 0; idx < remaining.length; idx += 1) {
    const inst = remaining[idx];
    const variants = variantsByPartId.get(inst.id);
    const preferredRotIdx = rotationBias ? rotationBias[idx] % variants.length : 0;
    const orderedVariants = [
      variants[preferredRotIdx],
      ...variants.filter((_, vi) => vi !== preferredRotIdx),
    ];

    let chosen = null;

    // Try existing sheets first, then open a new sheet up to maxSheets
    const trySheetLimit = Math.min(maxSheets, Math.max(1, highestSheetUsed + 2));
    const instArea = inst.areaMm2 ?? polygonArea(inst.points);
    for (let sIdx = 0; sIdx < trySheetLimit; sIdx += 1) {
      if (!holePacking && sheetUsedArea[sIdx] + instArea > usableAreaPerSheet + 1e-6) continue;
      const placedOnSheet = sheetsPlaced[sIdx];
      let bestOnSheet = null;

      for (const variant of orderedVariants) {
        if (deadline && bestOnSheet && Date.now() >= deadline) break;
        const w = variant.localBounds.maxX;
        const h = variant.localBounds.maxY;
        const candidates = generateCandidates({
          localPoly: variant.localPoly,
          localBounds: variant.localBounds,
          placedOnSheet,
          sheet,
          effectiveGap,
          holePacking,
          keepOuts,
        });

        // Sort candidates by objective (top-to-bottom row packing minimizing bottom extent y+h)
        candidates.sort((a, b) =>
          grainDirection === "y"
            ? objective === "strip"
              ? a.x + w !== b.x + w
                ? a.x + w - (b.x + w)
                : a.y - b.y
              : a.y + a.x !== b.y + b.x
                ? a.y + a.x - (b.y + b.x)
                : a.x - b.x
            : objective === "strip"
              ? a.y + h !== b.y + h
                ? a.y + h - (b.y + h)
                : a.x - b.x
              : a.x + a.y !== b.x + b.y
                ? a.x + a.y - (b.x + b.y)
                : a.x - b.x,
        );
        // Keep all AABB-non-overlapping candidates + capped NFP/concave candidates
        const maxNfp = orderedInstances.length >= 80 ? 60 : orderedInstances.length >= 40 ? 140 : 350;
        const prioritized = [];
        let nfpCount = 0;
        for (const c of candidates) {
          const cb = { minX: c.x, minY: c.y, maxX: c.x + w, maxY: c.y + h };
          const overlapsAnyBbox = placedOnSheet.some((p) =>
            !(cb.maxX + effectiveGap < p.bounds.minX || p.bounds.maxX + effectiveGap < cb.minX ||
              cb.maxY + effectiveGap < p.bounds.minY || p.bounds.maxY + effectiveGap < cb.minY),
          );
          if (!overlapsAnyBbox) {
            prioritized.push(c);
          } else if (nfpCount < maxNfp) {
            prioritized.push(c);
            nfpCount += 1;
          }
        }

        let validForVariant = 0;
        for (const cand of prioritized) {
          checks += 1;
          if (deadline && bestOnSheet && (checks & 31) === 0 && Date.now() >= deadline) break;
          const check = isValidPlacementAt({
            localPoly: variant.localPoly,
            x: cand.x,
            y: cand.y,
            placedOnSheet,
            sheet,
            effectiveGap,
            holePacking,
            keepOuts,
          });
          if (!check.valid) continue;

          const compacted = compactPlacement({
            localPoly: variant.localPoly,
            startX: cand.x,
            startY: cand.y,
            placedOnSheet,
            sheet,
            effectiveGap,
            holePacking,
            keepOuts,
          });

          const holeBonus = check.insideHost ? -500 : 0;
          const candScore =
            holeBonus +
            (grainDirection === "y"
              ? objective === "strip"
                ? compacted.x + variant.width + compacted.y * 0.002
                : compacted.y + variant.height + (compacted.x + variant.width) + (compacted.x + compacted.y) * 0.05
              : objective === "strip"
                ? compacted.y + variant.height + compacted.x * 0.002
                : compacted.x + variant.width + (compacted.y + variant.height) + (compacted.x + compacted.y) * 0.05);

          if (!bestOnSheet || candScore < bestOnSheet.score) {
            bestOnSheet = {
              score: candScore,
              variant,
              x: compacted.x,
              y: compacted.y,
              holeHostedBy: check.holeHostedBy,
            };
          }
          validForVariant += 1;
          if (validForVariant >= 4) break;
        }
      }

      if (bestOnSheet) {
        const { variant, x, y, holeHostedBy } = bestOnSheet;
        const poly = translatePolygon(variant.localPoly, x, y);
        const holes = variant.localHoles.map((h) => translatePolygon(h, x, y));
        const bounds = polygonBounds(poly);
        chosen = {
          partId: inst.id,
          instanceId: inst.instanceId,
          sheetIndex: sIdx,
          xMm: x,
          yMm: y,
          rotationDeg: variant.rotationDeg,
          mirrored: variant.mirrored,
          locked: false,
          polygon: poly,
          holes,
          bounds,
          expandedPolygon: translatePolygon(variant.expandedLocal, x, y),
          areaMm2: inst.areaMm2 ?? polygonArea(poly),
          holeHostedBy,
        };
        sheetsPlaced[sIdx].push(chosen);
        sheetUsedArea[sIdx] += instArea;
        placements.push(chosen);
        if (sIdx > highestSheetUsed) highestSheetUsed = sIdx;
        break;
      }
    }

    if (!chosen) {
      unplaced.push({
        instanceId: inst.instanceId,
        partId: inst.id,
        name: inst.name,
        reason: "No collision-free placement found within sheet bounds, margins, keep-outs, and sheet limit.",
      });
    }
  }

  const usedSheets = Math.max(placements.length ? 1 : 0, highestSheetUsed + 1);
  const score = scoreLayout(placements, unplaced, usedSheets, objective, grainDirection);
  return { placements, unplaced, usedSheets, score, checks };
}

function orderCrossover(parentA, parentB, rng) {
  const n = parentA.length;
  if (n <= 2) return [...parentA];
  const i = Math.floor(rng() * n);
  const j = Math.floor(rng() * n);
  const start = Math.min(i, j);
  const end = Math.max(i, j);
  const child = new Array(n).fill(-1);
  const used = new Set();
  for (let k = start; k <= end; k += 1) {
    child[k] = parentA[k];
    used.add(parentA[k]);
  }
  let bIdx = 0;
  for (let k = 0; k < n; k += 1) {
    if (child[k] !== -1) continue;
    while (used.has(parentB[bIdx])) bIdx += 1;
    child[k] = parentB[bIdx];
    used.add(parentB[bIdx]);
  }
  return child;
}

export function runNestingSearch(parts, sheet, settings = {}, callbacks = {}) {
  const { onProgress, onBest, shouldStop } = callbacks;
  const startTime = Date.now();
  const gap = settings.gapMm ?? sheet.gapMm ?? 2;
  const kerf = settings.kerfMm ?? 0;
  const effectiveGap = getEffectiveGap(sheet, settings);
  const maxSheets = settings.maxSheets ?? sheet.countLimit ?? 10;
  const holePacking = settings.holePacking ?? true;
  const objective = settings.objective || "strip";
  const grainDirection = settings.grainDirection || "none";
  const rotationPolicy = settings.rotationPolicy || "auto";
  const seed = settings.seed ?? 42;
  const budgetMs =
    settings.budgetMs ??
    (settings.budgetMode === "thorough" ? 120_000 : settings.budgetMode === "balanced" ? 30_000 : 5_000);
  const maxTrials = settings.maxTrials ?? (settings.budgetMode === "thorough" ? 48 : settings.budgetMode === "balanced" ? 24 : 8);

  if (
    ![sheet.widthMm, sheet.heightMm, sheet.marginMm ?? 0, gap, kerf].every(Number.isFinite) ||
    sheet.widthMm <= 0 ||
    sheet.heightMm <= 0 ||
    (sheet.marginMm ?? 0) < 0 ||
    gap < 0 ||
    kerf < 0
  ) {
    throw new RangeError("Sheet dimensions, margin, gap and kerf must be finite and valid.");
  }

  const normalizedSheet = { ...sheet, marginMm: sheet.marginMm ?? 0, keepOuts: sheet.keepOuts || [] };
  const includedParts = parts.filter((part) => part.included !== false && part.points?.length >= 3);

  const queue = includedParts.flatMap((part) =>
    Array.from({ length: Math.max(1, part.quantity || 1) }, (_, copy) => ({
      ...part,
      instanceId: `${part.id}:${copy + 1}`,
    })),
  );

  const rng = createRng(seed);
  const globalRotations = settings.rotations || rotationsForPolicy(rotationPolicy, grainDirection);
  const variantsByPartId = new Map();
  for (const part of includedParts) {
    const baseAngles = part.rotationPolicy
      ? rotationsForPolicy(part.rotationPolicy, grainDirection)
      : globalRotations;
    const partRotations = [...baseAngles];
    if ((part.rotationPolicy || rotationPolicy) === "auto" && grainDirection === "none" && !settings.rotations) {
      for (let r = 0; r < 3; r += 1) {
        const randDeg = Math.round(rng() * 359);
        if (!partRotations.includes(randDeg)) partRotations.push(randDeg);
      }
    }
    const allowMirror = Boolean(settings.allowMirror || part.allowMirror);
    const built = buildVariants(part, partRotations, allowMirror, effectiveGap);
    built.sort((a, b) => {
      const spaceA =
        grainDirection === "y"
          ? a.width * 10 + a.height
          : objective === "strip"
            ? a.height * 10 + a.width
            : a.width * a.height;
      const spaceB =
        grainDirection === "y"
          ? b.width * 10 + b.height
          : objective === "strip"
            ? b.height * 10 + b.width
            : b.width * b.height;
      return spaceA - spaceB;
    });
    variantsByPartId.set(part.id, built);
  }
  const n = queue.length;

  // Baseline orderings (indices into `queue`)
  const indices = Array.from({ length: n }, (_, i) => i);
  const byArea = [...indices].sort((a, b) => (queue[b].areaMm2 || polygonArea(queue[b].points)) - (queue[a].areaMm2 || polygonArea(queue[a].points)));
  const byMaxDim = [...indices].sort((a, b) => Math.max(queue[b].widthMm || 0, queue[b].heightMm || 0) - Math.max(queue[a].widthMm || 0, queue[a].heightMm || 0));
  const byBboxArea = [...indices].sort((a, b) => (queue[b].widthMm || 0) * (queue[b].heightMm || 0) - (queue[a].widthMm || 0) * (queue[a].heightMm || 0));

  const byHeight = [...indices].sort((a, b) => (queue[b].heightMm || 0) - (queue[a].heightMm || 0));
  const baselineOrders = [byArea, byMaxDim, byBboxArea, byHeight];
  const minTrials = settings.budgetMode === "fast" || n > 80 ? 1 : Math.min(maxTrials, baselineOrders.length);
  let best = null;
  let totalChecks = 0;
  let evaluations = 0;
  const population = [];

  const evaluateChromosome = (order, rotBias) => {
    const orderedInstances = order.map((idx) => queue[idx]);
    const res = evaluateOrder({
      orderedInstances,
      variantsByPartId,
      sheet: normalizedSheet,
      effectiveGap,
      maxSheets,
      holePacking,
      objective,
      grainDirection,
      lockedInstances: settings.lockedInstances || {},
      rotationBias: rotBias,
      deadline: startTime + budgetMs,
    });
    evaluations += 1;
    totalChecks += res.checks;
    if (isBetterScore(res.score, best?.score)) {
      best = res;
      if (onBest) onBest(res);
    }
    if (onProgress) {
      onProgress({
        elapsedMs: Date.now() - startTime,
        evaluations,
        placedCount: best?.placements.length || 0,
        unplacedCount: best?.unplaced.length || 0,
        sheetCount: best?.usedSheets || 0,
        score: best?.score,
      });
    }
    return { order, rotBias, score: res.score };
  };

  for (const order of baselineOrders) {
    if (shouldStop?.()) break;
    const rotBias = new Array(n).fill(0);
    population.push(evaluateChromosome(order, rotBias));
    if (evaluations >= minTrials && Date.now() - startTime > budgetMs) break;
  }

  const gaPopulation = Math.max(4, Math.min(40, settings.gaPopulation ?? 10));
  const gaMutationProb = Math.max(0, Math.min(1, (settings.gaMutationRate ?? 60) / 100));

  // Genetic / Evolutionary search over remaining budget
  while (evaluations < maxTrials && !shouldStop?.() && Date.now() - startTime < budgetMs && n > 1) {
    population.sort((a, b) => (isBetterScore(a.score, b.score) ? -1 : 1));
    const eliteCount = Math.min(3, population.length);
    const p1 = population[Math.floor(rng() * eliteCount)];
    const p2 = population[Math.floor(rng() * population.length)];
    const childOrder = orderCrossover(p1.order, p2.order, rng);
    const childRot = p1.rotBias.map((r, i) => (rng() < 0.2 ? Math.floor(rng() * 8) : rng() < 0.5 ? r : p2.rotBias[i]));

    // Swap mutation
    if (rng() < gaMutationProb) {
      const a = Math.floor(rng() * n);
      const b = Math.floor(rng() * n);
      [childOrder[a], childOrder[b]] = [childOrder[b], childOrder[a]];
    }

    const child = evaluateChromosome(childOrder, childRot);
    population.push(child);
    if (population.length > gaPopulation) {
      population.sort((a, b) => (isBetterScore(a.score, b.score) ? -1 : 1));
      population.length = gaPopulation;
    }
  }

  const finalPlacements = best?.placements || [];
  const finalUnplaced = best?.unplaced || [];

  const validation = validatePlacements(finalPlacements, normalizedSheet, gap, {
    expectedIds: queue.map((part) => part.instanceId),
    unplaced: finalUnplaced,
    kerfMm: kerf,
    clearanceMode: settings.clearanceMode || "gap",
    holePacking,
    lockedInstances: settings.lockedInstances || {},
  });

  return {
    placements: finalPlacements,
    unplaced: finalUnplaced,
    usedSheets: best?.usedSheets || 0,
    checks: totalChecks,
    evaluations,
    elapsedMs: Date.now() - startTime,
    seed,
    search: {
      kind: "true-shape-nfp-genetic",
      rotationsDeg: globalRotations,
      effectiveGapMm: effectiveGap,
      optimal: false,
    },
    validation,
  };
}

/**
 * Synchronous entry point (preserving Phase 1/2 API compatibility).
 */
export function nestPolygons(parts, sheet, settings = {}) {
  return runNestingSearch(parts, sheet, {
    ...settings,
    maxTrials: settings.maxTrials ?? 4,
    budgetMs: settings.budgetMs ?? 2_000,
  });
}
