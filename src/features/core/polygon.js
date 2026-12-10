const EPSILON = 1e-9;

export function polygonArea(points) {
  let twiceArea = 0;
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    twiceArea += current.x * next.y - next.x * current.y;
  }
  return Math.abs(twiceArea) / 2;
}

export function polygonBounds(points) {
  if (!points.length) throw new RangeError("A polygon needs at least one point.");
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(a, b, p) {
  return Math.abs(cross(a, b, p)) <= EPSILON &&
    p.x >= Math.min(a.x, b.x) - EPSILON && p.x <= Math.max(a.x, b.x) + EPSILON &&
    p.y >= Math.min(a.y, b.y) - EPSILON && p.y <= Math.max(a.y, b.y) + EPSILON;
}

function segmentsIntersect(a, b, c, d) {
  const abC = cross(a, b, c);
  const abD = cross(a, b, d);
  const cdA = cross(c, d, a);
  const cdB = cross(c, d, b);
  if (((abC > EPSILON && abD < -EPSILON) || (abC < -EPSILON && abD > EPSILON)) &&
      ((cdA > EPSILON && cdB < -EPSILON) || (cdA < -EPSILON && cdB > EPSILON))) return true;
  return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b);
}

function pointSegmentDistSq(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  const px = point.x - (start.x + t * dx);
  const py = point.y - (start.y + t * dy);
  return px * px + py * py;
}

/**
 * Fast conservative check: returns true if `first` and `second` intersect OR their
 * boundaries come closer than `minGap`. Uses squared distances, segment AABB culling,
 * and early exit on the first violation.
 */
export function polygonsWithinDistance(first, second, minGap) {
  const gapSq = Math.max(0, minGap) * Math.max(0, minGap);
  const n1 = first.length;
  const n2 = second.length;
  for (let i = 0; i < n1; i += 1) {
    const a = first[i];
    const b = first[(i + 1) % n1];
    const abMinX = (a.x < b.x ? a.x : b.x) - minGap;
    const abMaxX = (a.x > b.x ? a.x : b.x) + minGap;
    const abMinY = (a.y < b.y ? a.y : b.y) - minGap;
    const abMaxY = (a.y > b.y ? a.y : b.y) + minGap;
    for (let j = 0; j < n2; j += 1) {
      const c = second[j];
      const d = second[(j + 1) % n2];
      const cdMaxX = c.x > d.x ? c.x : d.x;
      if (cdMaxX < abMinX) continue;
      const cdMinX = c.x < d.x ? c.x : d.x;
      if (cdMinX > abMaxX) continue;
      const cdMaxY = c.y > d.y ? c.y : d.y;
      if (cdMaxY < abMinY) continue;
      const cdMinY = c.y < d.y ? c.y : d.y;
      if (cdMinY > abMaxY) continue;

      if (segmentsIntersect(a, b, c, d)) return true;
      if (minGap > 0) {
        if (
          pointSegmentDistSq(a, c, d) < gapSq ||
          pointSegmentDistSq(b, c, d) < gapSq ||
          pointSegmentDistSq(c, a, b) < gapSq ||
          pointSegmentDistSq(d, a, b) < gapSq
        ) {
          return true;
        }
      }
    }
  }
  return pointInPolygon(first[0], second) || pointInPolygon(second[0], first);
}

function pointSegmentDistance(point, start, end) {
  return Math.sqrt(pointSegmentDistSq(point, start, end));
}

export function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (onSegment(a, b, point)) return true;
    const crosses = (a.y > point.y) !== (b.y > point.y) &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function polygonsIntersect(first, second) {
  for (let i = 0; i < first.length; i += 1) {
    const a = first[i];
    const b = first[(i + 1) % first.length];
    for (let j = 0; j < second.length; j += 1) {
      if (segmentsIntersect(a, b, second[j], second[(j + 1) % second.length])) return true;
    }
  }
  return pointInPolygon(first[0], second) || pointInPolygon(second[0], first);
}

export function polygonBoundariesIntersect(first, second) {
  for (let i = 0; i < first.length; i += 1) {
    const a = first[i];
    const b = first[(i + 1) % first.length];
    for (let j = 0; j < second.length; j += 1) {
      if (segmentsIntersect(a, b, second[j], second[(j + 1) % second.length])) return true;
    }
  }
  return false;
}

export function isSimplePolygon(points) {
  if (points.length < 3) return false;
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (Math.hypot(end.x - start.x, end.y - start.y) <= EPSILON) return false;
    for (let other = index + 1; other < points.length; other += 1) {
      const adjacent = other === index + 1 || (index === 0 && other === points.length - 1);
      if (adjacent) continue;
      if (segmentsIntersect(start, end, points[other], points[(other + 1) % points.length])) return false;
    }
  }
  return true;
}

export function polygonDistance(first, second) {
  if (polygonsIntersect(first, second)) return 0;
  return polygonBoundaryDistance(first, second);
}

export function polygonBoundaryDistance(first, second) {
  if (polygonBoundariesIntersect(first, second)) return 0;
  let minimum = Infinity;
  for (let i = 0; i < first.length; i += 1) {
    const a = first[i];
    const b = first[(i + 1) % first.length];
    for (let j = 0; j < second.length; j += 1) {
      const c = second[j];
      const d = second[(j + 1) % second.length];
      minimum = Math.min(minimum,
        pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
        pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
    }
  }
  return minimum;
}

export function translatePolygon(points, x, y) {
  return points.map((point) => ({ x: point.x + x, y: point.y + y }));
}

export function rotatePolygon(points, degrees) {
  const radians = (degrees * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  return points.map(({ x, y }) => ({
    x: x * cosine - y * sine,
    y: x * sine + y * cosine,
  }));
}

export function mirrorPolygonX(points) {
  return points.map(({ x, y }) => ({ x: -x, y }));
}

export function signedPolygonArea(points) {
  let twiceArea = 0;
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    twiceArea += current.x * next.y - next.x * current.y;
  }
  return twiceArea / 2;
}

export function ensureCCW(points) {
  return signedPolygonArea(points) < 0 ? [...points].reverse() : points;
}

export function ensureCW(points) {
  return signedPolygonArea(points) > 0 ? [...points].reverse() : points;
}

export function boundsOverlap(a, b, gap = 0) {
  return !(
    a.maxX + gap < b.minX ||
    b.maxX + gap < a.minX ||
    a.maxY + gap < b.minY ||
    b.maxY + gap < a.minY
  );
}

/**
 * Outward offset of a simple polygon by `distance` mm (positive = expand, negative = shrink).
 * Uses beveled miter joins to avoid sharp spikes on acute angles.
 */
export function offsetPolygon(points, distance) {
  if (!points || points.length < 3 || Math.abs(distance) < 1e-9) return points;
  const ccw = ensureCCW(points);
  const n = ccw.length;
  const result = [];
  for (let i = 0; i < n; i += 1) {
    const prev = ccw[(i - 1 + n) % n];
    const curr = ccw[i];
    const next = ccw[(i + 1) % n];
    const e1x = curr.x - prev.x;
    const e1y = curr.y - prev.y;
    const l1 = Math.hypot(e1x, e1y) || 1;
    const n1x = e1y / l1;
    const n1y = -e1x / l1;

    const e2x = next.x - curr.x;
    const e2y = next.y - curr.y;
    const l2 = Math.hypot(e2x, e2y) || 1;
    const n2x = e2y / l2;
    const n2y = -e2x / l2;

    const bisX = n1x + n2x;
    const bisY = n1y + n2y;
    const bisLen = Math.hypot(bisX, bisY);
    if (bisLen < 1e-6) {
      result.push({ x: curr.x + n1x * distance, y: curr.y + n1y * distance });
      continue;
    }
    const cosHalf = (n1x * (bisX / bisLen) + n1y * (bisY / bisLen));
    const miterScale = Math.abs(cosHalf) > 0.35 ? 1 / cosHalf : 0;
    if (miterScale > 0 && miterScale <= 3) {
      result.push({
        x: curr.x + (bisX / bisLen) * distance * miterScale,
        y: curr.y + (bisY / bisLen) * distance * miterScale,
      });
    } else {
      result.push({ x: curr.x + n1x * distance, y: curr.y + n1y * distance });
      result.push({ x: curr.x + n2x * distance, y: curr.y + n2y * distance });
    }
  }
  return result;
}

export function convexHull(points) {
  if (points.length <= 3) return [...points];
  const sorted = [...points].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const lower = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export function contoursEquivalent(a, b, tolerance = 0.05) {
  if (!a?.length || !b?.length) return false;
  const ba = polygonBounds(a);
  const bb = polygonBounds(b);
  if (
    Math.abs(ba.minX - bb.minX) > tolerance ||
    Math.abs(ba.minY - bb.minY) > tolerance ||
    Math.abs(ba.maxX - bb.maxX) > tolerance ||
    Math.abs(ba.maxY - bb.maxY) > tolerance
  ) {
    return false;
  }
  if (Math.abs(polygonArea(a) - polygonArea(b)) > tolerance * (ba.maxX - ba.minX + ba.maxY - ba.minY + 1)) {
    return false;
  }
  // Check vertex proximity from A to B
  return a.every((pa) => {
    let minD = Infinity;
    for (let j = 0; j < b.length; j += 1) {
      const d = pointSegmentDistance(pa, b[j], b[(j + 1) % b.length]);
      if (d < minD) minD = d;
      if (minD <= tolerance) return true;
    }
    return false;
  });
}

/**
 * Build containment hierarchy for an array of closed contours `{ points, areaMm2, ... }`.
 * Handles arbitrary nesting depth: depth 0 = outer, depth 1 = hole, depth 2 = island in hole (promoted to outer part), etc.
 */
export function buildContainmentTree(contours) {
  const n = contours.length;
  const parents = new Array(n).fill(-1);
  const bounds = contours.map((c) => polygonBounds(c.points));

  for (let child = 0; child < n; child += 1) {
    let bestParent = -1;
    let bestArea = Infinity;
    const inner = contours[child];
    const innerBounds = bounds[child];
    for (let candidate = 0; candidate < n; candidate += 1) {
      if (child === candidate) continue;
      const outer = contours[candidate];
      if (outer.areaMm2 <= inner.areaMm2) continue;
      const outerBounds = bounds[candidate];
      if (
        innerBounds.minX < outerBounds.minX - 1e-6 ||
        innerBounds.maxX > outerBounds.maxX + 1e-6 ||
        innerBounds.minY < outerBounds.minY - 1e-6 ||
        innerBounds.maxY > outerBounds.maxY + 1e-6
      ) {
        continue;
      }
      if (!polygonBoundariesIntersect(inner.points, outer.points) && pointInPolygon(inner.points[0], outer.points)) {
        if (outer.areaMm2 < bestArea) {
          bestArea = outer.areaMm2;
          bestParent = candidate;
        }
      }
    }
    parents[child] = bestParent;
  }

  const depths = contours.map((_, idx) => {
    let d = 0;
    let p = parents[idx];
    while (p >= 0 && d <= n) {
      d += 1;
      p = parents[p];
    }
    return d;
  });

  return { parents, depths };
}
