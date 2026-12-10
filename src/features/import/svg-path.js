const TOKEN = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|[a-z]/gi;

function distanceToLine(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  return length ? Math.abs(dy * point.x - dx * point.y + end.x * start.y - end.y * start.x) / length : 0;
}

function flattenQuadratic(start, control, end, tolerance, output, depth = 0) {
  if (depth >= 16 || distanceToLine(control, start, end) <= tolerance) {
    output.push(end);
    return;
  }
  const a = midpoint(start, control);
  const b = midpoint(control, end);
  const middle = midpoint(a, b);
  flattenQuadratic(start, a, middle, tolerance, output, depth + 1);
  flattenQuadratic(middle, b, end, tolerance, output, depth + 1);
}

function flattenCubic(start, first, second, end, tolerance, output, depth = 0) {
  if (depth >= 16 || Math.max(distanceToLine(first, start, end), distanceToLine(second, start, end)) <= tolerance) {
    output.push(end);
    return;
  }
  const a = midpoint(start, first);
  const b = midpoint(first, second);
  const c = midpoint(second, end);
  const d = midpoint(a, b);
  const e = midpoint(b, c);
  const middle = midpoint(d, e);
  flattenCubic(start, a, d, middle, tolerance, output, depth + 1);
  flattenCubic(middle, e, c, end, tolerance, output, depth + 1);
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function angleBetween(ux, uy, vx, vy) {
  return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
}

function flattenArc(start, rxValue, ryValue, rotation, largeArc, sweep, end, tolerance, output) {
  let rx = Math.abs(rxValue);
  let ry = Math.abs(ryValue);
  if (start.x === end.x && start.y === end.y) return;
  if (rx === 0 || ry === 0) {
    output.push(end);
    return;
  }
  const phi = rotation * Math.PI / 180;
  const cosine = Math.cos(phi);
  const sine = Math.sin(phi);
  const halfX = (start.x - end.x) / 2;
  const halfY = (start.y - end.y) / 2;
  const xPrime = cosine * halfX + sine * halfY;
  const yPrime = -sine * halfX + cosine * halfY;
  const radiiScale = xPrime ** 2 / rx ** 2 + yPrime ** 2 / ry ** 2;
  if (radiiScale > 1) {
    const scale = Math.sqrt(radiiScale);
    rx *= scale;
    ry *= scale;
  }
  const numerator = Math.max(0, rx ** 2 * ry ** 2 - rx ** 2 * yPrime ** 2 - ry ** 2 * xPrime ** 2);
  const denominator = rx ** 2 * yPrime ** 2 + ry ** 2 * xPrime ** 2;
  const coefficient = (largeArc === sweep ? -1 : 1) * Math.sqrt(denominator ? numerator / denominator : 0);
  const centerPrimeX = coefficient * rx * yPrime / ry;
  const centerPrimeY = -coefficient * ry * xPrime / rx;
  const centerX = cosine * centerPrimeX - sine * centerPrimeY + (start.x + end.x) / 2;
  const centerY = sine * centerPrimeX + cosine * centerPrimeY + (start.y + end.y) / 2;
  const ux = (xPrime - centerPrimeX) / rx;
  const uy = (yPrime - centerPrimeY) / ry;
  const vx = (-xPrime - centerPrimeX) / rx;
  const vy = (-yPrime - centerPrimeY) / ry;
  const startAngle = angleBetween(1, 0, ux, uy);
  let sweepAngle = angleBetween(ux, uy, vx, vy);
  if (!sweep && sweepAngle > 0) sweepAngle -= Math.PI * 2;
  if (sweep && sweepAngle < 0) sweepAngle += Math.PI * 2;
  const maxRadius = Math.max(rx, ry);
  const maxAngle = 2 * Math.acos(Math.max(-1, Math.min(1, 1 - tolerance / maxRadius)));
  const segments = Math.max(1, Math.ceil(Math.abs(sweepAngle) / Math.max(maxAngle, 1e-4)));
  if (segments > 100_000) throw new Error("SVG arc exceeds the 100,000 segment safety limit at the requested tolerance.");
  for (let index = 1; index <= segments; index += 1) {
    if (index === segments) { output.push(end); continue; }
    const angle = startAngle + sweepAngle * index / segments;
    const ellipseX = rx * Math.cos(angle);
    const ellipseY = ry * Math.sin(angle);
    output.push({
      x: centerX + cosine * ellipseX - sine * ellipseY,
      y: centerY + sine * ellipseX + cosine * ellipseY,
    });
  }
}

export function flattenSvgPath(data, tolerance = 0.05) {
  if (!Number.isFinite(tolerance) || tolerance <= 0) throw new RangeError("Curve tolerance must be positive.");
  const tokens = data.match(TOKEN) || [];
  const points = [];
  let index = 0;
  let command = "";
  let current = { x: 0, y: 0 };
  let start = null;
  let cubicControl = null;
  let quadraticControl = null;
  const read = () => {
    if (index >= tokens.length || /^[a-z]$/i.test(tokens[index])) throw new Error("SVG path has incomplete coordinates.");
    const number = Number(tokens[index++]);
    if (!Number.isFinite(number)) throw new Error("SVG path contains non-finite coordinates.");
    return number;
  };
  const coordinate = (relative) => {
    const point = { x: read(), y: read() };
    if (relative) { point.x += current.x; point.y += current.y; }
    return point;
  };

  while (index < tokens.length) {
    if (/^[a-z]$/i.test(tokens[index])) command = tokens[index++];
    if (!command) throw new Error("SVG path must start with a command.");
    const relative = command === command.toLowerCase();
    const op = command.toUpperCase();
    const previous = current;
    if (op === "Z") {
      if (!start) throw new Error("SVG path closes before a move command.");
      if (current.x !== start.x || current.y !== start.y) points.push(start);
      current = start;
      command = "";
      cubicControl = quadraticControl = null;
      continue;
    }
    if (op === "M" || op === "L") {
      current = coordinate(relative);
      points.push(current);
      if (op === "M") { start = current; command = relative ? "l" : "L"; }
    } else if (op === "H") {
      current = { x: (relative ? current.x : 0) + read(), y: current.y };
      points.push(current);
    } else if (op === "V") {
      current = { x: current.x, y: (relative ? current.y : 0) + read() };
      points.push(current);
    } else if (op === "C") {
      const first = coordinate(relative);
      const second = coordinate(relative);
      const end = coordinate(relative);
      flattenCubic(current, first, second, end, tolerance, points);
      current = end;
      cubicControl = second;
    } else if (op === "S") {
      const first = cubicControl ? { x: 2 * current.x - cubicControl.x, y: 2 * current.y - cubicControl.y } : current;
      const second = coordinate(relative);
      const end = coordinate(relative);
      flattenCubic(current, first, second, end, tolerance, points);
      current = end;
      cubicControl = second;
    } else if (op === "Q" || op === "T") {
      const control = op === "Q" ? coordinate(relative) : quadraticControl
        ? { x: 2 * current.x - quadraticControl.x, y: 2 * current.y - quadraticControl.y }
        : current;
      const end = coordinate(relative);
      flattenQuadratic(current, control, end, tolerance, points);
      current = end;
      quadraticControl = control;
    } else if (op === "A") {
      const rx = read();
      const ry = read();
      const rotation = read();
      const largeArc = read();
      const sweep = read();
      if (![0, 1].includes(largeArc) || ![0, 1].includes(sweep)) throw new Error("SVG arc flags must be 0 or 1.");
      const end = coordinate(relative);
      flattenArc(current, rx, ry, rotation, Boolean(largeArc), Boolean(sweep), end, tolerance, points);
      current = end;
    } else {
      throw new Error(`SVG path command ${command} is not supported; convert it to curves or line segments.`);
    }
    if (op !== "C" && op !== "S") cubicControl = null;
    if (op !== "Q" && op !== "T") quadraticControl = null;
    if (current === previous) throw new Error("SVG path parser could not advance.");
  }
  if (!start || !points.length) throw new Error("SVG path has no contour.");
  if (points.length > 1 && points[points.length - 1].x === points[0].x && points[points.length - 1].y === points[0].y) points.pop();
  return points;
}

export function flattenSvgPathContours(data, tolerance = 0.05) {
  const tokens = data.match(TOKEN) || [];
  const contours = [];
  let current = [];
  const appendContour = () => {
    const points = flattenSvgPath(current.join(" "), tolerance);
    points.closed = /^[zZ]$/.test(current.at(-1) || "");
    contours.push(points);
  };
  for (const token of tokens) {
    if (/^m$/i.test(token) && current.length) {
      appendContour();
      current = [];
    }
    current.push(token);
  }
  if (current.length) appendContour();
  return contours;
}

/**
 * Parse an SVG `d` attribute into an array of exact CurvePath objects,
 * properly tracking relative `m` subpaths, implicit lineto commands, and smooth C/S/Q/T reflections.
 */
export function parseSvgPathToCurvePaths(data, operation = "cut") {
  const tokens = String(data || "").match(TOKEN) || [];
  const paths = [];
  let index = 0;
  let command = null;
  let current = { x: 0, y: 0 };
  let start = { x: 0, y: 0 };
  let cubicControl = null;
  let quadraticControl = null;
  let activePath = null;

  const isCommand = (token) => /^[a-z]$/i.test(token);
  const read = () => {
    if (index >= tokens.length || isCommand(tokens[index])) {
      throw new Error("SVG path command is missing a coordinate.");
    }
    const val = Number(tokens[index]);
    index += 1;
    if (!Number.isFinite(val)) throw new Error("SVG path contains a non-finite coordinate.");
    return val;
  };
  const coord = (rel) => ({
    x: (rel ? current.x : 0) + read(),
    y: (rel ? current.y : 0) + read(),
  });
  const startNewPath = (pt) => {
    activePath = { segments: [{ type: "M", x: pt.x, y: pt.y }], closed: false, operation };
    paths.push(activePath);
    start = pt;
    current = pt;
  };

  while (index < tokens.length) {
    if (isCommand(tokens[index])) {
      command = tokens[index];
      index += 1;
    } else if (!command) {
      throw new Error("SVG path must start with a command.");
    }
    const op = command.toUpperCase();
    const rel = command !== op;

    if (op === "Z") {
      if (activePath) {
        activePath.segments.push({ type: "Z" });
        activePath.closed = true;
      }
      current = start;
      cubicControl = null;
      quadraticControl = null;
      command = null;
      continue;
    }

    if (op === "M") {
      const pt = coord(rel);
      startNewPath(pt);
      command = rel ? "l" : "L";
    } else if (op === "L") {
      if (!activePath) startNewPath(current);
      current = coord(rel);
      activePath.segments.push({ type: "L", x: current.x, y: current.y });
    } else if (op === "H") {
      if (!activePath) startNewPath(current);
      current = { x: (rel ? current.x : 0) + read(), y: current.y };
      activePath.segments.push({ type: "L", x: current.x, y: current.y });
    } else if (op === "V") {
      if (!activePath) startNewPath(current);
      current = { x: current.x, y: (rel ? current.y : 0) + read() };
      activePath.segments.push({ type: "L", x: current.x, y: current.y });
    } else if (op === "C") {
      if (!activePath) startNewPath(current);
      const c1 = coord(rel);
      const c2 = coord(rel);
      const end = coord(rel);
      activePath.segments.push({ type: "C", c1x: c1.x, c1y: c1.y, c2x: c2.x, c2y: c2.y, x: end.x, y: end.y });
      current = end;
      cubicControl = c2;
    } else if (op === "S") {
      if (!activePath) startNewPath(current);
      const c1 = cubicControl ? { x: 2 * current.x - cubicControl.x, y: 2 * current.y - cubicControl.y } : current;
      const c2 = coord(rel);
      const end = coord(rel);
      activePath.segments.push({ type: "C", c1x: c1.x, c1y: c1.y, c2x: c2.x, c2y: c2.y, x: end.x, y: end.y });
      current = end;
      cubicControl = c2;
    } else if (op === "Q") {
      if (!activePath) startNewPath(current);
      const ctrl = coord(rel);
      const end = coord(rel);
      activePath.segments.push({ type: "Q", cx: ctrl.x, cy: ctrl.y, x: end.x, y: end.y });
      current = end;
      quadraticControl = ctrl;
    } else if (op === "T") {
      if (!activePath) startNewPath(current);
      const ctrl = quadraticControl ? { x: 2 * current.x - quadraticControl.x, y: 2 * current.y - quadraticControl.y } : current;
      const end = coord(rel);
      activePath.segments.push({ type: "Q", cx: ctrl.x, cy: ctrl.y, x: end.x, y: end.y });
      current = end;
      quadraticControl = ctrl;
    } else if (op === "A") {
      if (!activePath) startNewPath(current);
      const rx = read();
      const ry = read();
      const xAxisRotation = read();
      const largeArc = read();
      const sweep = read();
      if (![0, 1].includes(largeArc) || ![0, 1].includes(sweep)) {
        throw new Error("SVG arc flags must be 0 or 1.");
      }
      const end = coord(rel);
      activePath.segments.push({
        type: "A",
        rx,
        ry,
        xAxisRotation,
        largeArc: Boolean(largeArc),
        sweep: Boolean(sweep),
        x: end.x,
        y: end.y,
      });
      current = end;
    } else {
      throw new Error(`SVG path command ${command} is not supported; convert it to curves or line segments.`);
    }

    if (op !== "C" && op !== "S") cubicControl = null;
    if (op !== "Q" && op !== "T") quadraticControl = null;
  }

  return paths;
}
