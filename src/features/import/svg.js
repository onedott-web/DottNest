import {
  buildContainmentTree,
  contoursEquivalent,
  ensureCCW,
  ensureCW,
  isSimplePolygon,
  pointInPolygon,
  polygonArea,
  polygonBoundariesIntersect,
  polygonBounds,
} from "../core/polygon.js";
import {
  curvePathBounds,
  flattenCurvePath,
  multiplyMatrices,
  polygonToCurvePath,
  transformCurvePath,
} from "../core/curves.js";
import { parseSvgPathToCurvePaths } from "./svg-path.js";
import { resolveSvgViewport } from "./svg-viewport.js";
import { cumulativeSvgTransform, parseSvgTransform } from "./svg-transform.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_ELEMENTS = 20_000;
const MAX_USE_DEPTH = 16;
const SUPPORTED_SHAPES = new Set(["path", "polygon", "polyline", "rect", "circle", "ellipse", "line"]);

function signedArea(points) {
  return (
    points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length];
      return sum + point.x * next.y - next.x * point.y;
    }, 0) / 2
  );
}

function numberAttribute(element, name, fallback = 0) {
  const raw = element.getAttribute(name);
  if (raw == null || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`Invalid ${name} value on <${element.localName}>.`);
  return value;
}

function getInlineStyle(element, prop) {
  const style = element.getAttribute("style");
  if (!style) return null;
  const match = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i"));
  return match ? match[1].trim() : null;
}

function isHiddenElement(element) {
  for (let current = element; current; current = current.parentElement) {
    const display = getInlineStyle(current, "display") ?? current.getAttribute("display");
    const visibility = getInlineStyle(current, "visibility") ?? current.getAttribute("visibility");
    const opacity = getInlineStyle(current, "opacity") ?? current.getAttribute("opacity");
    if (display?.toLowerCase() === "none" || visibility?.toLowerCase() === "hidden") return true;
    if (opacity !== null && opacity !== "" && Number(opacity) === 0) return true;
  }
  return false;
}

function hasVisibleFill(element) {
  for (let current = element; current; current = current.parentElement) {
    const styleFill = getInlineStyle(current, "fill");
    let stylesheetFill = null;
    const svg = current.ownerSVGElement || (current.localName === "svg" ? current : null);
    if (svg) {
      for (const styleElement of svg.querySelectorAll("style")) {
        for (const rule of styleElement.textContent.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
          const fill = rule[2].match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i)?.[1];
          if (!fill) continue;
          const selectors = rule[1].trim().split(",").map((s) => s.trim());
          if (
            selectors.some((selector) => {
              try {
                return current.matches(selector);
              } catch {
                return false;
              }
            })
          ) {
            stylesheetFill = fill.trim();
          }
        }
      }
    }
    const fill = styleFill ?? stylesheetFill ?? current.getAttribute("fill");
    if (fill != null) return fill.trim().toLowerCase() !== "none";
  }
  return true;
}

function detectOperation(element) {
  const explicit = element.getAttribute("data-operation")?.toLowerCase();
  if (explicit === "engrave" || explicit === "cut") return explicit;
  const layerName = (element.getAttribute("inkscape:label") || element.getAttribute("id") || "").toLowerCase();
  if (layerName.includes("engrave") || layerName.includes("score") || layerName.includes("etch")) return "engrave";
  return "cut";
}

function rectToCurvePath(element, operation) {
  const x = numberAttribute(element, "x");
  const y = numberAttribute(element, "y");
  const width = numberAttribute(element, "width");
  const height = numberAttribute(element, "height");
  if (width <= 0 || height <= 0) throw new Error("SVG rectangles need positive width and height.");
  let rx = element.hasAttribute("rx") ? numberAttribute(element, "rx") : null;
  let ry = element.hasAttribute("ry") ? numberAttribute(element, "ry") : null;
  if (rx == null && ry == null) {
    return {
      segments: [
        { type: "M", x, y },
        { type: "L", x: x + width, y },
        { type: "L", x: x + width, y: y + height },
        { type: "L", x, y: y + height },
        { type: "Z" },
      ],
      closed: true,
      operation,
    };
  }
  if (rx == null) rx = ry;
  if (ry == null) ry = rx;
  rx = Math.min(Math.max(0, rx), width / 2);
  ry = Math.min(Math.max(0, ry), height / 2);
  if (rx === 0 || ry === 0) {
    return {
      segments: [
        { type: "M", x, y },
        { type: "L", x: x + width, y },
        { type: "L", x: x + width, y: y + height },
        { type: "L", x, y: y + height },
        { type: "Z" },
      ],
      closed: true,
      operation,
    };
  }
  return {
    segments: [
      { type: "M", x: x + rx, y },
      { type: "L", x: x + width - rx, y },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: x + width, y: y + ry },
      { type: "L", x: x + width, y: y + height - ry },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: x + width - rx, y: y + height },
      { type: "L", x: x + rx, y: y + height },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x, y: y + height - ry },
      { type: "L", x, y: y + ry },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: x + rx, y },
      { type: "Z" },
    ],
    closed: true,
    operation,
  };
}

function ellipseToCurvePath(element, operation) {
  const tag = element.localName;
  const cx = numberAttribute(element, "cx");
  const cy = numberAttribute(element, "cy");
  const rx = tag === "circle" ? numberAttribute(element, "r") : numberAttribute(element, "rx");
  const ry = tag === "circle" ? rx : numberAttribute(element, "ry");
  if (rx <= 0 || ry <= 0) throw new Error(`SVG <${tag}> radii must be positive.`);
  return {
    segments: [
      { type: "M", x: cx + rx, y: cy },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: cx, y: cy + ry },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: cx - rx, y: cy },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: cx, y: cy - ry },
      { type: "A", rx, ry, xAxisRotation: 0, largeArc: false, sweep: true, x: cx + rx, y: cy },
      { type: "Z" },
    ],
    closed: true,
    operation,
  };
}

function elementToCurvePaths(element, operation) {
  const tag = element.localName;
  if (tag === "path") {
    return parseSvgPathToCurvePaths(element.getAttribute("d") || "", operation);
  }
  if (tag === "rect") return [rectToCurvePath(element, operation)];
  if (tag === "circle" || tag === "ellipse") return [ellipseToCurvePath(element, operation)];
  if (tag === "polygon" || tag === "polyline") {
    const numbers = (element.getAttribute("points") || "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (numbers.length % 2 !== 0 || numbers.some((v) => !Number.isFinite(v))) {
      throw new Error(`Invalid points on <${tag}>.`);
    }
    const pts = Array.from({ length: numbers.length / 2 }, (_, i) => ({ x: numbers[i * 2], y: numbers[i * 2 + 1] }));
    return [polygonToCurvePath(pts, tag === "polygon", operation)];
  }
  if (tag === "line") {
    const pts = [
      { x: numberAttribute(element, "x1"), y: numberAttribute(element, "y1") },
      { x: numberAttribute(element, "x2"), y: numberAttribute(element, "y2") },
    ];
    return [polygonToCurvePath(pts, false, operation)];
  }
  return [];
}

function collectExpandedElements(root, svg, parentMatrix = [1, 0, 0, 1, 0, 0], visitedIds = new Set(), depth = 0, diagnostics = []) {
  const collected = [];
  for (const child of root.children) {
    const tag = child.localName;
    if (tag === "defs" || tag === "title" || tag === "desc" || tag === "metadata" || tag === "style" || tag === "clipPath") {
      continue;
    }
    if (isHiddenElement(child)) {
      diagnostics.push(`Skipped hidden <${tag}> element.`);
      continue;
    }
    const localTransform = parseSvgTransform(child.getAttribute("transform") || "");
    const matrix = multiplyMatrices(parentMatrix, localTransform);

    if (tag === "use") {
      if (depth >= MAX_USE_DEPTH) {
        throw new Error("SVG <use> reference exceeds maximum nesting depth (possible cycle).");
      }
      const ref = child.getAttribute("href") || child.getAttribute("xlink:href") || "";
      if (!ref.startsWith("#")) {
        diagnostics.push("Skipped external <use> reference; only internal #id references are allowed.");
        continue;
      }
      const targetId = ref.slice(1);
      if (visitedIds.has(targetId)) {
        throw new Error(`SVG <use> contains a cyclic reference to #${targetId}.`);
      }
      const target = svg.querySelector(`[id="${CSS?.escape ? CSS.escape(targetId) : targetId}"]`) ||
        Array.from(svg.querySelectorAll("[id]")).find((el) => el.getAttribute("id") === targetId);
      if (!target) {
        diagnostics.push(`Unresolved <use> reference #${targetId}.`);
        continue;
      }
      const ux = numberAttribute(child, "x", 0);
      const uy = numberAttribute(child, "y", 0);
      const useMatrix = multiplyMatrices(matrix, [1, 0, 0, 1, ux, uy]);
      const nextVisited = new Set(visitedIds);
      nextVisited.add(targetId);
      if (SUPPORTED_SHAPES.has(target.localName)) {
        const targetLocal = parseSvgTransform(target.getAttribute("transform") || "");
        collected.push({ element: target, matrix: multiplyMatrices(useMatrix, targetLocal), useId: child.getAttribute("id") });
      } else {
        collected.push(...collectExpandedElements(target, svg, useMatrix, nextVisited, depth + 1, diagnostics));
      }
      continue;
    }

    if (SUPPORTED_SHAPES.has(tag)) {
      collected.push({ element: child, matrix, useId: null });
    } else if (tag === "g" || tag === "svg" || tag === "a" || tag === "switch") {
      collected.push(...collectExpandedElements(child, svg, matrix, visitedIds, depth, diagnostics));
    }
  }
  return collected;
}

function validateSvgRawSafety(source) {
  // Block XML entity declarations / internal DTD subsets (XXE/billion laughs), while allowing standard <!DOCTYPE svg ...> headers
  if (/<!ENTITY\b|<!DOCTYPE[^>\[]*\[/i.test(source)) {
    throw new Error("The SVG includes custom DTD or entity declarations which are blocked for security.");
  }
}

function validateSvgDomSecurity(svg) {
  if (svg.querySelector("script, foreignObject")) {
    throw new Error("The SVG includes active or external content (<script> or <foreignObject>). Remove scripts before importing.");
  }
  const all = [svg, ...svg.querySelectorAll("*")];
  for (const el of all) {
    for (const attr of el.attributes) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();
      if (/^on[a-z]+$/.test(name) || name === "src") {
        throw new Error(`The SVG includes an active or external attribute (${attr.name}). Remove event handlers and linked assets before importing.`);
      }
      if ((name === "href" || name === "xlink:href") && !val.startsWith("#")) {
        throw new Error("The SVG includes external href references. Remove linked assets before importing.");
      }
      if (/javascript:/i.test(val)) {
        throw new Error("The SVG includes executable javascript: URLs which are blocked.");
      }
      if (name === "style") {
        if (/@import/i.test(val)) {
          throw new Error("The SVG includes @import rules which are blocked for offline security.");
        }
        for (const m of val.matchAll(/url\s*\(\s*([^)]+)\)/gi)) {
          const target = m[1].trim().replace(/^["']|["']$/g, "");
          if (!target.startsWith("#")) {
            throw new Error("The SVG includes external url(...) references which are blocked for security.");
          }
        }
      }
    }
  }
  for (const styleEl of svg.querySelectorAll("style")) {
    const css = styleEl.textContent || "";
    if (/@import|javascript:/i.test(css)) {
      throw new Error("The SVG stylesheet includes @import or javascript: rules which are blocked.");
    }
    for (const m of css.matchAll(/url\s*\(\s*([^)]+)\)/gi)) {
      const target = m[1].trim().replace(/^["']|["']$/g, "");
      if (!target.startsWith("#")) {
        throw new Error("The SVG stylesheet includes external url(...) references which are blocked for security.");
      }
    }
  }
}

export async function inspectSvgFile(file, options = {}) {
  const { overrideUnit = null, toleranceMm = 0.05 } = options;
  if (file.size > MAX_FILE_BYTES) throw new Error("SVG is larger than the 10 MB import limit.");
  const source = await file.text();
  validateSvgRawSafety(source);

  const document = new DOMParser().parseFromString(source, "image/svg+xml");
  if (document.querySelector("parsererror") || document.documentElement.localName !== "svg") {
    throw new Error("This file is not a well-formed SVG document.");
  }
  const svg = document.documentElement;
  validateSvgDomSecurity(svg);
  const allElements = [...svg.querySelectorAll("*")];
  if (allElements.length > MAX_ELEMENTS) throw new Error("SVG exceeds the 20,000 element safety limit.");

  const diagnostics = [];
  const textCount = svg.querySelectorAll("text, tspan").length;
  const mediaCount = svg.querySelectorAll("image, mask, filter, pattern").length;
  const clipCount = svg.querySelectorAll("[clip-path]").length;
  if (textCount > 0) {
    diagnostics.push(`Found ${textCount} live <text> element(s). Convert text to outlines/paths in your design tool before importing.`);
  }
  if (mediaCount > 0) {
    diagnostics.push(`Found ${mediaCount} raster/mask/filter/pattern element(s) which cannot be cut directly.`);
  }
  if (clipCount > 0) {
    diagnostics.push(`Found ${clipCount} clipped element(s); clipping paths are not automatically applied to cut vectors.`);
  }

  const { viewBox, width, height, scaleX, scaleY, offsetX, offsetY, unitAmbiguous } = resolveSvgViewport(
    svg.getAttribute("width"),
    svg.getAttribute("height"),
    svg.getAttribute("viewBox"),
    svg.getAttribute("preserveAspectRatio"),
    { overrideUnit },
  );

  const viewportMatrix = [
    scaleX,
    0,
    0,
    scaleY,
    offsetX - viewBox[0] * scaleX,
    offsetY - viewBox[1] * scaleY,
  ];

  const expanded = collectExpandedElements(svg, svg, [1, 0, 0, 1, 0, 0], new Set(), 0, diagnostics);

function stitchOpenSvgCurves(openCurves, toleranceMm = 0.15) {
  const remaining = openCurves.map((c) => {
    const pts = c.points;
    return {
      ...c,
      pts: [...pts],
      start: pts[0],
      end: pts[pts.length - 1],
      closed: false,
    };
  });
  const closed = [];
  const stillOpen = [];

  while (remaining.length > 0) {
    const chain = remaining.shift();
    let changed = true;
    while (changed) {
      changed = false;
      if (chain.pts.length >= 3 && Math.hypot(chain.end.x - chain.start.x, chain.end.y - chain.start.y) <= toleranceMm) {
        chain.closed = true;
        closed.push(chain);
        break;
      }
      for (let i = 0; i < remaining.length; i += 1) {
        const cand = remaining[i];
        if (Math.hypot(chain.end.x - cand.start.x, chain.end.y - cand.start.y) <= toleranceMm) {
          chain.pts.push(...cand.pts.slice(1));
          chain.end = cand.end;
          remaining.splice(i, 1);
          changed = true;
          break;
        }
        if (Math.hypot(chain.end.x - cand.end.x, chain.end.y - cand.end.y) <= toleranceMm) {
          const rev = [...cand.pts].reverse();
          chain.pts.push(...rev.slice(1));
          chain.end = cand.start;
          remaining.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    if (!chain.closed) {
      if (chain.pts.length >= 3 && Math.hypot(chain.end.x - chain.start.x, chain.end.y - chain.start.y) <= toleranceMm) {
        chain.closed = true;
        closed.push(chain);
      } else {
        stillOpen.push(chain);
      }
    }
  }

  return { closed, stillOpen };
}

  const closedContours = [];
  const openCandidates = [];
  const openEngravePaths = [];
  let duplicateCount = 0;

  for (const { element, matrix, useId } of expanded) {
    const operation = detectOperation(element);
    const fullMatrix = multiplyMatrices(viewportMatrix, matrix);
    const rawCurvePaths = elementToCurvePaths(element, operation);
    const fill = hasVisibleFill(element);
    const fillRule = (element.getAttribute("fill-rule") || element.closest("[fill-rule]")?.getAttribute("fill-rule") || "nonzero").toLowerCase();
    const rawId = element.getAttribute("data-name") || element.getAttribute("inkscape:label") || useId || element.getAttribute("id") || "";
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?::\d+)?$/i.test(rawId);
    const baseName = rawId && !isUuid ? rawId : null;

    for (let subIndex = 0; subIndex < rawCurvePaths.length; subIndex += 1) {
      const rawCurve = rawCurvePaths[subIndex];
      const mmCurve = transformCurvePath(rawCurve, fullMatrix);
      const points = flattenCurvePath(mmCurve, toleranceMm);

      if (points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
        throw new Error("SVG contour coordinates exceed the supported finite numeric range.");
      }

      if (!mmCurve.closed) {
        const endpointsClose =
          points.length >= 3 &&
          Math.hypot(points[0].x - points[points.length - 1].x, points[0].y - points[points.length - 1].y) <=
            Math.max(0.15, toleranceMm);
        if (endpointsClose) {
          mmCurve.closed = true;
          mmCurve.segments.push({ type: "Z" });
          if (Math.hypot(points[0].x - points[points.length - 1].x, points[0].y - points[points.length - 1].y) < 1e-6) {
            points.pop();
          }
        } else if (fill && points.length >= 3 && operation === "cut") {
          mmCurve.closed = true;
          mmCurve.segments.push({ type: "Z" });
          diagnostics.push("Closed an open filled path along its endpoints to match SVG fill behavior.");
        } else {
          if (points.length >= 2) {
            openCandidates.push({
              points,
              curve: mmCurve,
              element,
              fillRule,
              operation,
              name: baseName,
            });
          }
          continue;
        }
      }

      if (points.length < 3) continue;
      const areaMm2 = polygonArea(points);
      if (!(areaMm2 > 1e-6)) {
        diagnostics.push("Skipped a zero-area closed contour.");
        continue;
      }
      if (!isSimplePolygon(points)) {
        diagnostics.push(
          `Contour${baseName ? ` (${baseName})` : ""} has near-touching or self-intersecting vertices; verify outline before cutting.`,
        );
      }

      // Check for exact duplicate contours within tolerance
      const isDuplicate = closedContours.some((existing) => contoursEquivalent(existing.points, points, toleranceMm));
      if (isDuplicate) {
        duplicateCount += 1;
        continue;
      }

      closedContours.push({
        points,
        curve: mmCurve,
        areaMm2,
        signedArea: signedArea(points),
        element,
        fillRule,
        operation,
        name: baseName ? `${baseName}${rawCurvePaths.length > 1 ? ` ${subIndex + 1}` : ""}` : null,
      });
    }
  }

  if (openCandidates.length > 0) {
    const { closed: stitchedClosed, stillOpen } = stitchOpenSvgCurves(openCandidates, Math.max(0.15, toleranceMm));
    if (stitchedClosed.length > 0) {
      diagnostics.push(`Stitched ${stitchedClosed.length} closed contour(s) from open SVG segments.`);
    }
    for (const sc of stitchedClosed) {
      const pts = sc.pts;
      if (pts.length >= 3 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) <= 0.15) {
        pts.pop();
      }
      if (pts.length < 3) continue;
      const areaMm2 = polygonArea(pts);
      if (!(areaMm2 > 1e-6)) continue;
      if (closedContours.some((existing) => contoursEquivalent(existing.points, pts, toleranceMm))) {
        duplicateCount += 1;
        continue;
      }
      closedContours.push({
        points: pts,
        curve: polygonToCurvePath(pts, true, sc.operation),
        areaMm2,
        signedArea: signedArea(pts),
        element: sc.element,
        fillRule: sc.fillRule,
        operation: sc.operation,
        name: sc.name,
      });
    }
    for (const rem of stillOpen) {
      openEngravePaths.push({
        points: rem.pts,
        curve: { ...rem.curve, operation: "engrave" },
        name: rem.name || `Engrave ${openEngravePaths.length + 1}`,
      });
    }
  }

  if (duplicateCount > 0) {
    diagnostics.push(`Removed ${duplicateCount} duplicate overlapping contour(s) within ${toleranceMm} mm tolerance.`);
  }

  if (!closedContours.length && !openEngravePaths.length) {
    if (textCount > 0) {
      throw new Error("No cuttable vector paths found. Convert live <text> to outlines/paths first.");
    }
    throw new Error("No supported closed vector contours were found in this SVG.");
  }

  const { parents, depths } = buildContainmentTree(closedContours);

  const items = [];
  let partCounter = 1;
  for (let i = 0; i < closedContours.length; i += 1) {
    const depth = depths[i];
    // Depth 0 = outer part; Depth 2, 4, ... = island inside a hole (promoted to independent part)
    if (depth % 2 === 1) continue; // Hole! Owned by parents[i]

    if (depth > 0) {
      diagnostics.push(`Promoted nested island "${closedContours[i].name || `Part ${partCounter}`}" inside a hole to an independent part.`);
    }

    const outer = closedContours[i];
    const holeIndices = [];
    for (let j = 0; j < closedContours.length; j += 1) {
      if (parents[j] === i) holeIndices.push(j);
    }

    const holes = holeIndices.map((idx) => ensureCW(closedContours[idx].points));
    const holeCurves = holeIndices.map((idx) => closedContours[idx].curve);
    const holeArea = holeIndices.reduce((sum, idx) => sum + closedContours[idx].areaMm2, 0);

    const curveBounds = curvePathBounds(outer.curve);
    const polyBounds = polygonBounds(outer.points);
    const minX = Number.isFinite(curveBounds.minX) ? Math.min(curveBounds.minX, polyBounds.minX) : polyBounds.minX;
    const minY = Number.isFinite(curveBounds.minY) ? Math.min(curveBounds.minY, polyBounds.minY) : polyBounds.minY;
    const maxX = Number.isFinite(curveBounds.maxX) ? Math.max(curveBounds.maxX, polyBounds.maxX) : polyBounds.maxX;
    const maxY = Number.isFinite(curveBounds.maxY) ? Math.max(curveBounds.maxY, polyBounds.maxY) : polyBounds.maxY;

    // Attach any open engrave paths whose first point lies inside this outer contour
    const attachedEngrave = [];
    const attachedEngraveCurves = [];
    for (let k = openEngravePaths.length - 1; k >= 0; k -= 1) {
      const ep = openEngravePaths[k];
      if (pointInPolygon(ep.points[0], outer.points) && !holes.some((h) => pointInPolygon(ep.points[0], h))) {
        attachedEngrave.push(ep.points);
        attachedEngraveCurves.push(ep.curve);
        openEngravePaths.splice(k, 1);
      }
    }

    const name = outer.name || `Part ${String(partCounter).padStart(2, "0")}`;
    partCounter += 1;

    items.push({
      id: crypto.randomUUID(),
      name,
      points: ensureCCW(outer.points),
      holes,
      engravePaths: attachedEngrave,
      sourceCurves: [outer.curve],
      holeCurves,
      engraveCurves: attachedEngraveCurves,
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
  }

  // Remaining unattached open engrave paths
  if (openEngravePaths.length > 0) {
    diagnostics.push(
      `${openEngravePaths.length} open/unfilled path(s) were outside closed parts and imported as standalone engrave paths (excluded from cut nesting by default).`,
    );
    for (const ep of openEngravePaths) {
      const b = polygonBounds(ep.points);
      items.push({
        id: crypto.randomUUID(),
        name: ep.name,
        points: ep.points,
        holes: [],
        engravePaths: [ep.points],
        sourceCurves: [ep.curve],
        holeCurves: [],
        engraveCurves: [ep.curve],
        x: b.minX,
        y: b.minY,
        widthMm: Math.max(0.1, b.maxX - b.minX),
        heightMm: Math.max(0.1, b.maxY - b.minY),
        areaMm2: 0,
        operation: "engrave",
        quantity: 1,
        included: false,
        allowMirror: false,
        rotationPolicy: null,
        groupId: null,
        geometryRevision: 1,
        diagnostics: ["Open engrave path; cannot be nested as a closed cut part."],
      });
    }
  }

  return {
    source: {
      name: file.name,
      sizeBytes: file.size,
      format: "svg",
      originalUnits: `${width.unit} × ${height.unit}`,
      unitAmbiguous,
    },
    items,
    warnings: [
      `SVG curves flattened at ${toleranceMm} mm for nesting; exact curves preserved for export.`,
      ...diagnostics,
    ],
    needsUnitReview: unitAmbiguous && !overrideUnit,
  };
}
