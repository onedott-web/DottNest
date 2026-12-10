import {
  boundsOverlap,
  isSimplePolygon,
  pointInPolygon,
  polygonBoundaryDistance,
  polygonBounds,
  polygonDistance,
  polygonsIntersect,
} from "../core/polygon.js";

function fitsUsableSheet(polygon, sheet) {
  const margin = sheet.marginMm ?? 0;
  return polygon.every(
    (point) =>
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      point.x >= margin - 1e-7 &&
      point.y >= margin - 1e-7 &&
      point.x <= sheet.widthMm - margin + 1e-7 &&
      point.y <= sheet.heightMm - margin + 1e-7,
  );
}

/** Independent result pass. It does not reuse candidate-selection decisions. */
export function validatePlacements(
  placements,
  sheet,
  gap,
  {
    expectedIds = [],
    unplaced = [],
    kerfMm = 0,
    clearanceMode = "gap",
    holePacking = false,
    lockedInstances = {},
    revision = null,
    settingsHash = null,
  } = {},
) {
  const errors = [];
  const warnings = [];
  const info = [];
  const effectiveGap = gap + (clearanceMode === "conservative" ? kerfMm : 0);

  if (gap === 0) {
    warnings.push("Part gap is 0 mm; touching boundaries may occur. Verify material kerf in CAM.");
  }

  const accountedIds = [...placements.map((item) => item.instanceId), ...unplaced.map((item) => item.instanceId)];
  const counts = new Map();
  for (const id of accountedIds) counts.set(id, (counts.get(id) || 0) + 1);

  for (const id of expectedIds) {
    if (counts.get(id) !== 1) {
      errors.push(`${id} appears ${counts.get(id) || 0} times in the placement report.`);
    }
  }
  for (const id of counts.keys()) {
    if (!expectedIds.includes(id)) {
      errors.push(`${id} was not requested by the current layout job.`);
    }
  }
  if (unplaced.length) {
    warnings.push(`${unplaced.length} requested instance(s) remain unplaced.`);
  }

  const keepOuts = (sheet.keepOuts || []).map((ko) => ({
    ...ko,
    bounds: polygonBounds(ko.points),
  }));

  const bySheet = new Map();
  for (const p of placements) {
    const sIdx = p.sheetIndex ?? 0;
    if (!bySheet.has(sIdx)) bySheet.set(sIdx, []);
    bySheet.get(sIdx).push(p);

    if (!p.polygon || p.polygon.length < 3 || !isSimplePolygon(p.polygon)) {
      errors.push(`${p.instanceId} has invalid or self-intersecting geometry.`);
      continue;
    }

    if (!fitsUsableSheet(p.polygon, sheet)) {
      errors.push(`${p.instanceId} exceeds the usable sheet boundary or has non-finite coordinates.`);
    }

    const lock = lockedInstances[p.instanceId];
    if (lock) {
      if (
        Math.abs((p.xMm ?? 0) - (lock.xMm ?? 0)) > 1e-4 ||
        Math.abs((p.yMm ?? 0) - (lock.yMm ?? 0)) > 1e-4 ||
        Math.abs((p.rotationDeg ?? 0) - (lock.rotationDeg ?? 0)) > 1e-4 ||
        (p.sheetIndex ?? 0) !== (lock.sheetIndex ?? 0)
      ) {
        errors.push(`${p.instanceId} moved from its locked placement.`);
      }
    }

    const pBounds = polygonBounds(p.polygon);
    for (const ko of keepOuts) {
      if (!boundsOverlap(pBounds, ko.bounds, effectiveGap)) continue;
      if (polygonsIntersect(p.polygon, ko.points) || polygonDistance(p.polygon, ko.points) + 1e-7 < effectiveGap) {
        errors.push(`${p.instanceId} violates keep-out zone "${ko.name || ko.id}".`);
      }
    }
  }

  for (const [, sheetPlacements] of bySheet.entries()) {
    for (let index = 0; index < sheetPlacements.length; index += 1) {
      const current = sheetPlacements[index];
      const cBounds = polygonBounds(current.polygon);
      for (let previous = 0; previous < index; previous += 1) {
        const other = sheetPlacements[previous];
        const oBounds = polygonBounds(other.polygon);
        if (!boundsOverlap(cBounds, oBounds, effectiveGap)) continue;

        // Check hole-hosted exemption
        if (holePacking) {
          const isCurrentInOtherHole =
            other.holes?.some(
              (hole) =>
                current.polygon.every((pt) => pointInPolygon(pt, hole)) &&
                polygonBoundaryDistance(current.polygon, hole) + 1e-7 >= effectiveGap,
            ) ?? false;
          const isOtherInCurrentHole =
            current.holes?.some(
              (hole) =>
                other.polygon.every((pt) => pointInPolygon(pt, hole)) &&
                polygonBoundaryDistance(other.polygon, hole) + 1e-7 >= effectiveGap,
            ) ?? false;
          if (isCurrentInOtherHole || isOtherInCurrentHole) {
            warnings.push(
              `${isCurrentInOtherHole ? current.instanceId : other.instanceId} is nested inside a hole; cut inner part before enclosing contour.`,
            );
            continue;
          }
        }

        const distance = polygonDistance(current.polygon, other.polygon);
        if (!Number.isFinite(distance) || distance + 1e-7 < effectiveGap) {
          errors.push(`${current.instanceId} is less than ${effectiveGap} mm from ${other.instanceId}.`);
        }
      }
    }
  }

  info.push(`Validated ${placements.length} placement(s) across ${bySheet.size} sheet(s) with ${effectiveGap} mm effective clearance.`);

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    info,
    placedCount: placements.length,
    unplacedCount: unplaced.length,
    gapMm: gap,
    effectiveGapMm: effectiveGap,
    revision,
    settingsHash,
    checkedAt: new Date().toISOString(),
  };
}
