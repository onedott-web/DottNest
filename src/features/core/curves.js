/**
 * Canonical CurvePath representation in millimetres (top-left, x-right, y-down).
 * Segments:
 *  - { type: "M", x, y }
 *  - { type: "L", x, y }
 *  - { type: "Q", cx, cy, x, y }
 *  - { type: "C", c1x, c1y, c2x, c2y, x, y }
 *  - { type: "A", rx, ry, xAxisRotation, largeArc, sweep, x, y }
 *  - { type: "Z" }
 */

const TAU = Math.PI * 2;

export function transformPoint(point, matrix) {
  const [a, b, c, d, e, f] = matrix;
  return {
    x: a * point.x + c * point.y + e,
    y: b * point.x + d * point.y + f,
  };
}

export function multiplyMatrices(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

export function rigidTransformMatrix(xMm, yMm, rotationDeg = 0, mirrored = false, originX = 0, originY = 0) {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const mx = mirrored ? -1 : 1;
  // Translate(-origin) -> MirrorX -> Rotate -> Translate(xMm, yMm)
  const a = cos * mx;
  const b = sin * mx;
  const c = -sin;
  const d = cos;
  const e = xMm - (a * originX + c * originY);
  const f = yMm - (b * originX + d * originY);
  return [a, b, c, d, e, f];
}

export function arcToCenter(x1, y1, rxIn, ryIn, phiDeg, largeArc, sweep, x2, y2) {
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) return null;
  const phi = (phiDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
  const den = rx2 * y1p2 + ry2 * x1p2;
  const factor = den === 0 ? 0 : Math.sqrt(num / den) * (largeArc === sweep ? -1 : 1);
  const cxp = factor * ((rx * y1p) / ry);
  const cyp = factor * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const vecAngle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const ratio = len === 0 ? 1 : Math.max(-1, Math.min(1, dot / len));
    return (ux * vy - uy * vx < 0 ? -1 : 1) * Math.acos(ratio);
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;
  const startAngle = vecAngle(1, 0, ux, uy);
  let deltaAngle = vecAngle(ux, uy, vx, vy);
  if (!sweep && deltaAngle > 0) deltaAngle -= TAU;
  if (sweep && deltaAngle < 0) deltaAngle += TAU;

  return { cx, cy, rx, ry, phi, startAngle, deltaAngle };
}

export function arcSegmentToCubics(x1, y1, rx, ry, phiDeg, largeArc, sweep, x2, y2) {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-12) return [];
  const center = arcToCenter(x1, y1, rx, ry, phiDeg, largeArc, sweep, x2, y2);
  if (!center) return [{ type: "L", x: x2, y: y2 }];
  const { cx, cy, rx: arx, ry: ary, phi, startAngle, deltaAngle } = center;
  const segments = Math.max(1, Math.ceil(Math.abs(deltaAngle) / (Math.PI / 2)));
  const step = deltaAngle / segments;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const mapPoint = (px, py) => ({
    x: cx + cosPhi * px - sinPhi * py,
    y: cy + sinPhi * px + cosPhi * py,
  });
  const cubics = [];
  for (let i = 0; i < segments; i += 1) {
    const t1 = startAngle + i * step;
    const t2 = t1 + step;
    const alpha = (4 / 3) * Math.tan((t2 - t1) / 4);
    const cos1 = Math.cos(t1);
    const sin1 = Math.sin(t1);
    const cos2 = Math.cos(t2);
    const sin2 = Math.sin(t2);
    const p1 = mapPoint(arx * (cos1 - alpha * sin1), ary * (sin1 + alpha * cos1));
    const p2 = mapPoint(arx * (cos2 + alpha * sin2), ary * (sin2 - alpha * cos2));
    const end = i === segments - 1 ? { x: x2, y: y2 } : mapPoint(arx * cos2, ary * sin2);
    cubics.push({
      type: "C",
      c1x: p1.x,
      c1y: p1.y,
      c2x: p2.x,
      c2y: p2.y,
      x: end.x,
      y: end.y,
    });
  }
  return cubics;
}

export function transformCurvePath(curvePath, matrix) {
  const det = matrix[0] * matrix[3] - matrix[1] * matrix[2];
  const isUniformRigid =
    Math.abs(Math.hypot(matrix[0], matrix[1]) - Math.hypot(matrix[2], matrix[3])) < 1e-9 &&
    Math.abs(matrix[0] * matrix[2] + matrix[1] * matrix[3]) < 1e-9;
  const scale = Math.hypot(matrix[0], matrix[1]);
  const rotDeg = (Math.atan2(matrix[1], matrix[0]) * 180) / Math.PI;
  const flipSweep = det < 0;

  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  const segments = [];

  for (const seg of curvePath.segments) {
    if (seg.type === "M") {
      const p = transformPoint(seg, matrix);
      curX = seg.x;
      curY = seg.y;
      startX = curX;
      startY = curY;
      segments.push({ type: "M", x: p.x, y: p.y });
    } else if (seg.type === "L") {
      const p = transformPoint(seg, matrix);
      curX = seg.x;
      curY = seg.y;
      segments.push({ type: "L", x: p.x, y: p.y });
    } else if (seg.type === "Q") {
      const c = transformPoint({ x: seg.cx, y: seg.cy }, matrix);
      const p = transformPoint(seg, matrix);
      curX = seg.x;
      curY = seg.y;
      segments.push({ type: "Q", cx: c.x, cy: c.y, x: p.x, y: p.y });
    } else if (seg.type === "C") {
      const c1 = transformPoint({ x: seg.c1x, y: seg.c1y }, matrix);
      const c2 = transformPoint({ x: seg.c2x, y: seg.c2y }, matrix);
      const p = transformPoint(seg, matrix);
      curX = seg.x;
      curY = seg.y;
      segments.push({ type: "C", c1x: c1.x, c1y: c1.y, c2x: c2.x, c2y: c2.y, x: p.x, y: p.y });
    } else if (seg.type === "A") {
      if (isUniformRigid) {
        const p = transformPoint(seg, matrix);
        segments.push({
          type: "A",
          rx: seg.rx * scale,
          ry: seg.ry * scale,
          xAxisRotation: flipSweep ? -(seg.xAxisRotation - rotDeg) : seg.xAxisRotation + rotDeg,
          largeArc: seg.largeArc,
          sweep: flipSweep ? !seg.sweep : seg.sweep,
          x: p.x,
          y: p.y,
        });
      } else {
        // Non-uniform transform: convert arc to exact-bounded cubics, then affine-transform cubics
        const cubics = arcSegmentToCubics(
          curX, curY, seg.rx, seg.ry, seg.xAxisRotation, seg.largeArc, seg.sweep, seg.x, seg.y,
        );
        for (const cub of cubics) {
          if (cub.type === "L") {
            const p = transformPoint(cub, matrix);
            segments.push({ type: "L", x: p.x, y: p.y });
          } else {
            const c1 = transformPoint({ x: cub.c1x, y: cub.c1y }, matrix);
            const c2 = transformPoint({ x: cub.c2x, y: cub.c2y }, matrix);
            const p = transformPoint(cub, matrix);
            segments.push({ type: "C", c1x: c1.x, c1y: c1.y, c2x: c2.x, c2y: c2.y, x: p.x, y: p.y });
          }
        }
      }
      curX = seg.x;
      curY = seg.y;
    } else if (seg.type === "Z") {
      curX = startX;
      curY = startY;
      segments.push({ type: "Z" });
    }
  }
  return { ...curvePath, segments };
}

function cubicExtrema1D(p0, p1, p2, p3) {
  const values = [p0, p3];
  const a = 3 * (-p0 + 3 * p1 - 3 * p2 + p3);
  const b = 6 * (p0 - 2 * p1 + p2);
  const c = 3 * (p1 - p0);
  const roots = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) roots.push(-c / b);
  } else {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      roots.push((-b + sq) / (2 * a), (-b - sq) / (2 * a));
    }
  }
  for (const t of roots) {
    if (t > 0 && t < 1) {
      const mt = 1 - t;
      values.push(mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3);
    }
  }
  return values;
}

function quadExtrema1D(p0, p1, p2) {
  const values = [p0, p2];
  const denom = p0 - 2 * p1 + p2;
  if (Math.abs(denom) > 1e-12) {
    const t = (p0 - p1) / denom;
    if (t > 0 && t < 1) {
      const mt = 1 - t;
      values.push(mt * mt * p0 + 2 * mt * t * p1 + t * t * p2);
    }
  }
  return values;
}

/** Compute exact analytic bounding box of a CurvePath (including curve extrema). */
export function curvePathBounds(curvePath) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const include = (x, y) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  for (const seg of curvePath.segments) {
    if (seg.type === "M") {
      cx = seg.x;
      cy = seg.y;
      sx = cx;
      sy = cy;
      include(cx, cy);
    } else if (seg.type === "L") {
      cx = seg.x;
      cy = seg.y;
      include(cx, cy);
    } else if (seg.type === "Q") {
      for (const x of quadExtrema1D(cx, seg.cx, seg.x)) include(x, cy);
      for (const y of quadExtrema1D(cy, seg.cy, seg.y)) include(cx, y);
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "C") {
      for (const x of cubicExtrema1D(cx, seg.c1x, seg.c2x, seg.x)) include(x, cy);
      for (const y of cubicExtrema1D(cy, seg.c1y, seg.c2y, seg.y)) include(cx, y);
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "A") {
      const cubics = arcSegmentToCubics(cx, cy, seg.rx, seg.ry, seg.xAxisRotation, seg.largeArc, seg.sweep, seg.x, seg.y);
      let ax = cx;
      let ay = cy;
      for (const cub of cubics) {
        if (cub.type === "L") {
          include(cub.x, cub.y);
        } else {
          for (const x of cubicExtrema1D(ax, cub.c1x, cub.c2x, cub.x)) include(x, ay);
          for (const y of cubicExtrema1D(ay, cub.c1y, cub.c2y, cub.y)) include(ax, y);
        }
        ax = cub.x;
        ay = cub.y;
      }
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "Z") {
      cx = sx;
      cy = sy;
    }
  }
  return { minX, minY, maxX, maxY };
}

export function flattenCurvePath(curvePath, tolerance = 0.05) {
  const points = [];
  const pushPoint = (x, y) => {
    const prev = points[points.length - 1];
    if (!prev || Math.hypot(x - prev.x, y - prev.y) > 1e-9) points.push({ x, y });
  };
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  const flattenCubic = (x0, y0, x1, y1, x2, y2, x3, y3, depth = 0) => {
    const d1 = pointLineDist(x1, y1, x0, y0, x3, y3);
    const d2 = pointLineDist(x2, y2, x0, y0, x3, y3);
    if ((d1 + d2 <= tolerance && depth > 0) || depth >= 14) {
      pushPoint(x3, y3);
      return;
    }
    const x01 = (x0 + x1) / 2;
    const y01 = (y0 + y1) / 2;
    const x12 = (x1 + x2) / 2;
    const y12 = (y1 + y2) / 2;
    const x23 = (x2 + x3) / 2;
    const y23 = (y2 + y3) / 2;
    const x012 = (x01 + x12) / 2;
    const y012 = (y01 + y12) / 2;
    const x123 = (x12 + x23) / 2;
    const y123 = (y12 + y23) / 2;
    const x0123 = (x012 + x123) / 2;
    const y0123 = (y012 + y123) / 2;
    flattenCubic(x0, y0, x01, y01, x012, y012, x0123, y0123, depth + 1);
    flattenCubic(x0123, y0123, x123, y123, x23, y23, x3, y3, depth + 1);
  };

  for (const seg of curvePath.segments) {
    if (seg.type === "M") {
      cx = seg.x;
      cy = seg.y;
      sx = cx;
      sy = cy;
      pushPoint(cx, cy);
    } else if (seg.type === "L") {
      cx = seg.x;
      cy = seg.y;
      pushPoint(cx, cy);
    } else if (seg.type === "Q") {
      flattenCubic(
        cx, cy,
        cx + (2 / 3) * (seg.cx - cx), cy + (2 / 3) * (seg.cy - cy),
        seg.x + (2 / 3) * (seg.cx - seg.x), seg.y + (2 / 3) * (seg.cy - seg.y),
        seg.x, seg.y,
      );
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "C") {
      flattenCubic(cx, cy, seg.c1x, seg.c1y, seg.c2x, seg.c2y, seg.x, seg.y);
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "A") {
      const cubics = arcSegmentToCubics(cx, cy, seg.rx, seg.ry, seg.xAxisRotation, seg.largeArc, seg.sweep, seg.x, seg.y);
      let ax = cx;
      let ay = cy;
      for (const cub of cubics) {
        if (cub.type === "L") pushPoint(cub.x, cub.y);
        else flattenCubic(ax, ay, cub.c1x, cub.c1y, cub.c2x, cub.c2y, cub.x, cub.y);
        ax = cub.x;
        ay = cub.y;
      }
      cx = seg.x;
      cy = seg.y;
    } else if (seg.type === "Z") {
      cx = sx;
      cy = sy;
    }
  }
  if (curvePath.closed && points.length > 1) {
    const first = points[0];
    const last = points[points.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-7) points.pop();
  }
  return points;
}

function pointLineDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len === 0) return Math.hypot(px - x1, py - y1);
  return Math.abs((px - x1) * dy - (py - y1) * dx) / len;
}

export function curvePathToSvgD(curvePath, precision = 4) {
  const f = (n) => Number(n.toFixed(precision));
  return curvePath.segments.map((seg) => {
    if (seg.type === "M") return `M${f(seg.x)} ${f(seg.y)}`;
    if (seg.type === "L") return `L${f(seg.x)} ${f(seg.y)}`;
    if (seg.type === "Q") return `Q${f(seg.cx)} ${f(seg.cy)} ${f(seg.x)} ${f(seg.y)}`;
    if (seg.type === "C") return `C${f(seg.c1x)} ${f(seg.c1y)} ${f(seg.c2x)} ${f(seg.c2y)} ${f(seg.x)} ${f(seg.y)}`;
    if (seg.type === "A") return `A${f(seg.rx)} ${f(seg.ry)} ${f(seg.xAxisRotation)} ${seg.largeArc ? 1 : 0} ${seg.sweep ? 1 : 0} ${f(seg.x)} ${f(seg.y)}`;
    return "Z";
  }).join(" ");
}

export function polygonToCurvePath(points, closed = true, operation = "cut") {
  if (!points?.length) return { segments: [], closed, operation };
  const segments = points.map((p, i) => ({ type: i === 0 ? "M" : "L", x: p.x, y: p.y }));
  if (closed) segments.push({ type: "Z" });
  return { segments, closed, operation };
}
