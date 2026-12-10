import {
  buildContainmentTree,
  ensureCCW,
  ensureCW,
  isSimplePolygon,
  polygonArea,
  polygonBounds,
} from "../core/polygon.js";
import { curvePathBounds, flattenCurvePath, multiplyMatrices, transformCurvePath } from "../core/curves.js";
import { MM_PER_POINT } from "../core/units.js";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

async function inflateFlate(bytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("FlateDecode PDF streams require browser/Node DecompressionStream support.");
  }
  const ds = new DecompressionStream("deflate");
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const chunks = [];
  const reader = ds.readable.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((s, c) => s + c.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder("latin1").decode(out);
}

function parsePdfPages(latin1) {
  if (/\/Encrypt\b/.test(latin1)) {
    throw new Error("Encrypted PDF files cannot be imported. Decrypt or export as unencrypted vector PDF/SVG.");
  }
  const mediaBoxes = [...latin1.matchAll(/\/MediaBox\s*\[\s*([+-]?[\d.]+)\s+([+-]?[\d.]+)\s+([+-]?[\d.]+)\s+([+-]?[\d.]+)\s*\]/g)];
  const firstBox = mediaBoxes[0]
    ? [Number(mediaBoxes[0][1]), Number(mediaBoxes[0][2]), Number(mediaBoxes[0][3]), Number(mediaBoxes[0][4])]
    : [0, 0, 595.276, 841.89]; // A4 fallback in points
  return { mediaBox: firstBox, pageCount: Math.max(1, mediaBoxes.length) };
}

async function extractContentStreams(bytes) {
  const latin1 = new TextDecoder("latin1").decode(bytes);
  if (!latin1.startsWith("%PDF-")) {
    throw new Error("This file is not a valid PDF document.");
  }
  const { mediaBox, pageCount } = parsePdfPages(latin1);
  const streams = [];
  let searchFrom = 0;
  while (true) {
    const streamIdx = latin1.indexOf("stream", searchFrom);
    if (streamIdx < 0) break;
    const dictStart = Math.max(0, latin1.lastIndexOf("<<", streamIdx));
    const dict = latin1.slice(dictStart, streamIdx);
    let dataStart = streamIdx + 6;
    if (latin1[dataStart] === "\r" && latin1[dataStart + 1] === "\n") dataStart += 2;
    else if (latin1[dataStart] === "\n" || latin1[dataStart] === "\r") dataStart += 1;
    const endIdx = latin1.indexOf("endstream", dataStart);
    if (endIdx < 0) break;
    let dataEnd = endIdx;
    while (dataEnd > dataStart && (latin1[dataEnd - 1] === "\n" || latin1[dataEnd - 1] === "\r")) dataEnd -= 1;

    const isFlate = /\/FlateDecode\b/.test(dict);
    const isImage = /\/Subtype\s*\/Image\b/.test(dict);
    if (!isImage && !/\/ObjStm\b/.test(dict)) {
      if (isFlate) {
        try {
          streams.push(await inflateFlate(bytes.slice(dataStart, dataEnd)));
        } catch {
          // Skip unreadable/non-content flate stream
        }
      } else {
        streams.push(latin1.slice(dataStart, dataEnd));
      }
    }
    searchFrom = endIdx + 9;
  }
  return { mediaBox, pageCount, streams };
}

function tokenizePdfStream(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "%") {
      while (i < text.length && text[i] !== "\n" && text[i] !== "\r") i += 1;
      continue;
    }
    if (ch === "(") {
      let depth = 1;
      i += 1;
      while (i < text.length && depth > 0) {
        if (text[i] === "\\") i += 2;
        else {
          if (text[i] === "(") depth += 1;
          else if (text[i] === ")") depth -= 1;
          i += 1;
        }
      }
      continue;
    }
    if (ch === "[" || ch === "]" || ch === "<" || ch === ">") {
      i += 1;
      continue;
    }
    let start = i;
    while (i < text.length && !/[\s[\]()<>%]/.test(text[i])) i += 1;
    tokens.push(text.slice(start, i));
  }
  return tokens;
}

export async function inspectPdfFile(file, options = {}) {
  const { toleranceMm = 0.05 } = options;
  if (file.size > MAX_FILE_BYTES) throw new Error("PDF is larger than the 20 MB import limit.");
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const { mediaBox, pageCount, streams } = await extractContentStreams(bytes);

  const pageHeightPt = mediaBox[3] - mediaBox[1];
  // Convert PDF points (bottom-left y-up) to DottNest mm (top-left y-down)
  const pageMatrix = [
    MM_PER_POINT,
    0,
    0,
    -MM_PER_POINT,
    -mediaBox[0] * MM_PER_POINT,
    (mediaBox[1] + pageHeightPt) * MM_PER_POINT,
  ];

  const closedContours = [];
  const diagnostics = [];
  let hasTextOps = false;
  let hasImageOps = false;
  let hasClipOps = false;

  for (const stream of streams) {
    const tokens = tokenizePdfStream(stream);
    const stack = [];
    const ctmStack = [];
    let ctm = [1, 0, 0, 1, 0, 0];
    let currentSubpaths = [];
    let active = null;
    let cur = { x: 0, y: 0 };

    const popNum = () => {
      const v = Number(stack.pop());
      return Number.isFinite(v) ? v : 0;
    };

    for (const tok of tokens) {
      if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(tok)) {
        stack.push(tok);
        continue;
      }
      if (tok === "q") {
        ctmStack.push([...ctm]);
      } else if (tok === "Q") {
        ctm = ctmStack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (tok === "cm") {
        const f = popNum(), e = popNum(), d = popNum(), c = popNum(), b = popNum(), a = popNum();
        ctm = multiplyMatrices(ctm, [a, b, c, d, e, f]);
      } else if (tok === "m") {
        const y = popNum(), x = popNum();
        cur = { x, y };
        active = { segments: [{ type: "M", x, y }], closed: false, operation: "cut" };
        currentSubpaths.push(active);
      } else if (tok === "l" && active) {
        const y = popNum(), x = popNum();
        cur = { x, y };
        active.segments.push({ type: "L", x, y });
      } else if (tok === "c" && active) {
        const y3 = popNum(), x3 = popNum(), y2 = popNum(), x2 = popNum(), y1 = popNum(), x1 = popNum();
        cur = { x: x3, y: y3 };
        active.segments.push({ type: "C", c1x: x1, c1y: y1, c2x: x2, c2y: y2, x: x3, y: y3 });
      } else if (tok === "v" && active) {
        const y3 = popNum(), x3 = popNum(), y2 = popNum(), x2 = popNum();
        active.segments.push({ type: "C", c1x: cur.x, c1y: cur.y, c2x: x2, c2y: y2, x: x3, y: y3 });
        cur = { x: x3, y: y3 };
      } else if (tok === "y" && active) {
        const y3 = popNum(), x3 = popNum(), y1 = popNum(), x1 = popNum();
        active.segments.push({ type: "C", c1x: x1, c1y: y1, c2x: x3, c2y: y3, x: x3, y: y3 });
        cur = { x: x3, y: y3 };
      } else if (tok === "h" && active) {
        active.segments.push({ type: "Z" });
        active.closed = true;
      } else if (tok === "re") {
        const h = popNum(), w = popNum(), y = popNum(), x = popNum();
        currentSubpaths.push({
          segments: [
            { type: "M", x, y },
            { type: "L", x: x + w, y },
            { type: "L", x: x + w, y: y + h },
            { type: "L", x, y: y + h },
            { type: "Z" },
          ],
          closed: true,
          operation: "cut",
        });
      } else if (["S", "s", "f", "F", "f*", "B", "B*", "b", "b*"].includes(tok)) {
        const isClosedOp = ["s", "f", "F", "f*", "B", "B*", "b", "b*"].includes(tok);
        const fullMatrix = multiplyMatrices(pageMatrix, ctm);
        for (const sp of currentSubpaths) {
          if (isClosedOp && !sp.closed && sp.segments.length >= 3) {
            sp.segments.push({ type: "Z" });
            sp.closed = true;
          }
          if (!sp.closed) continue;
          const mmCurve = transformCurvePath(sp, fullMatrix);
          const pts = flattenCurvePath(mmCurve, toleranceMm);
          if (pts.length >= 3 && isSimplePolygon(pts)) {
            const areaMm2 = polygonArea(pts);
            if (areaMm2 > 1e-4) closedContours.push({ points: pts, curve: mmCurve, areaMm2 });
          }
        }
        currentSubpaths = [];
        active = null;
      } else if (tok === "n") {
        currentSubpaths = [];
        active = null;
      } else if (tok === "W" || tok === "W*") {
        hasClipOps = true;
      } else if (tok === "BT" || tok === "Tj" || tok === "TJ") {
        hasTextOps = true;
      } else if (tok === "Do") {
        hasImageOps = true;
      } else {
        stack.length = 0;
      }
    }
  }

  if (hasTextOps) diagnostics.push("PDF contains live text operators which are not cuttable outlines. Convert text to curves first.");
  if (hasImageOps) diagnostics.push("PDF contains embedded XObjects/images which are not imported as cut paths.");
  if (hasClipOps) diagnostics.push("PDF contains clipping paths; clipped regions are not automatically boolean-trimmed.");
  if (pageCount > 1) diagnostics.push(`PDF has ${pageCount} pages; extracted vector contours from parsed content streams.`);

  if (!closedContours.length) {
    throw new Error("No supported closed vector paths were found in this PDF. Export as SVG or outline-converted PDF.");
  }

  const { parents, depths } = buildContainmentTree(closedContours);
  const items = [];
  let partNum = 1;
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
    const cb = curvePathBounds(outer.curve);
    const pb = polygonBounds(outer.points);
    const minX = Math.min(cb.minX, pb.minX);
    const minY = Math.min(cb.minY, pb.minY);
    const maxX = Math.max(cb.maxX, pb.maxX);
    const maxY = Math.max(cb.maxY, pb.maxY);

    items.push({
      id: crypto.randomUUID(),
      name: `PDF Part ${String(partNum).padStart(2, "0")}`,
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
      operation: "cut",
      quantity: 1,
      included: true,
      allowMirror: false,
      rotationPolicy: null,
      groupId: null,
      geometryRevision: 1,
      diagnostics: [],
    });
    partNum += 1;
  }

  return {
    source: {
      name: file.name,
      sizeBytes: file.size,
      format: "pdf",
      originalUnits: "pt (72 pt/in)",
    },
    items,
    warnings: [
      `PDF vector paths converted at 72 pt/in and flattened at ${toleranceMm} mm.`,
      ...diagnostics,
    ],
  };
}
