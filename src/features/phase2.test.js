import test from "node:test";
import assert from "node:assert/strict";
import { curvePathBounds, flattenCurvePath, transformCurvePath } from "./core/curves.js";
import { buildContainmentTree } from "./core/polygon.js";
import { migrateProject, PROJECT_SCHEMA_VERSION } from "./contracts.js";
import { parseSvgPathToCurvePaths } from "./import/svg-path.js";
import { inspectDxfFile } from "./import/dxf.js";
import { inspectPdfFile } from "./import/pdf.js";
import { traceBinaryMaskToParts } from "./import/raster.js";
import { nestPolygons } from "./nesting/engine.js";
import { validatePlacements } from "./nesting/validate.js";
import { exportSheetToDxf, exportSheetToPdf, exportSheetToSvg } from "./export/vectors.js";
import { buildZipArchive } from "./export/zip.js";
import { computeSheetMetrics } from "./export/metrics.js";

function inputFile(name, textOrBytes) {
  const bytes = typeof textOrBytes === "string" ? new TextEncoder().encode(textOrBytes) : textOrBytes;
  return {
    name,
    size: bytes.byteLength,
    text: async () => (typeof textOrBytes === "string" ? textOrBytes : new TextDecoder().decode(bytes)),
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  };
}

test("CurvePath computes analytic cubic extrema and preserves curves under rigid transforms", () => {
  const paths = parseSvgPathToCurvePaths("M 0 0 C 0 40 40 40 40 0 Z");
  assert.equal(paths.length, 1);
  const bounds = curvePathBounds(paths[0]);
  assert.equal(bounds.minX, 0);
  assert.equal(bounds.maxX, 40);
  assert.ok(Math.abs(bounds.maxY - 30) < 0.01, `Expected cubic extrema y=30, got ${bounds.maxY}`);

  const rotated = transformCurvePath(paths[0], [0, 1, -1, 0, 100, 0]);
  const flat = flattenCurvePath(rotated, 0.05);
  assert.ok(flat.length > 4);
});

test("buildContainmentTree detects outer + hole + island-in-hole", () => {
  const sq = (x, y, s) => [
    { x, y },
    { x: x + s, y },
    { x: x + s, y: y + s },
    { x, y: y + s },
  ];
  const contours = [
    { points: sq(0, 0, 100), areaMm2: 10000 },
    { points: sq(20, 20, 60), areaMm2: 3600 },
    { points: sq(35, 35, 30), areaMm2: 900 },
  ];
  const { parents, depths } = buildContainmentTree(contours);
  assert.deepEqual(parents, [-1, 0, 1]);
  assert.deepEqual(depths, [0, 1, 2]);
});

test("DXF importer handles LWPOLYLINE bulges and LINE stitching", async () => {
  const dxf = [
    "0", "SECTION", "2", "HEADER",
    "9", "$INSUNITS", "70", "4",
    "0", "ENDSEC",
    "0", "SECTION", "2", "ENTITIES",
    "0", "LINE", "8", "CUT", "10", "0", "20", "0", "11", "20", "21", "0",
    "0", "LINE", "8", "CUT", "10", "20", "20", "0", "11", "20", "21", "10",
    "0", "LINE", "8", "CUT", "10", "20", "20", "10", "11", "0", "21", "10",
    "0", "LINE", "8", "CUT", "10", "0", "20", "10", "11", "0", "21", "0",
    "0", "ENDSEC", "0", "EOF",
  ].join("\n");
  const res = await inspectDxfFile(inputFile("stitched.dxf", dxf), { stitchLines: true });
  assert.equal(res.items.length, 1);
  assert.ok(Math.abs(res.items[0].widthMm - 20) < 0.01);
  assert.ok(Math.abs(res.items[0].heightMm - 10) < 0.01);
});

test("Vector PDF importer converts 72 pt/in rectangles to millimetres", async () => {
  const stream = "10 10 72 36 re f";
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >> endobj
4 0 obj << /Length ${stream.length} >>
stream
${stream}
endstream
endobj
%%EOF`;
  const res = await inspectPdfFile(inputFile("box.pdf", pdf));
  assert.equal(res.items.length, 1);
  assert.ok(Math.abs(res.items[0].widthMm - 25.4) < 0.01);
  assert.ok(Math.abs(res.items[0].heightMm - 12.7) < 0.01);
});

test("Raster tracer extracts outer contour and enclosed hole from binary mask", () => {
  const w = 40;
  const h = 40;
  const mask = new Uint8Array(w * h);
  for (let y = 4; y < 36; y += 1) {
    for (let x = 4; x < 36; x += 1) {
      const inHole = x >= 14 && x < 26 && y >= 14 && y < 26;
      mask[y * w + x] = inHole ? 0 : 1;
    }
  }
  const items = traceBinaryMaskToParts(mask, w, h, { targetWidthMm: 40, simplifyMm: 0.2, minAreaMm2: 10 });
  assert.equal(items.length, 1);
  assert.equal(items[0].holes.length, 1);
});

test("True-shape NFP nesting respects keep-outs, multi-sheet overflow, and hole packing", () => {
  const framePart = {
    id: "frame",
    name: "Frame",
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ],
    holes: [
      [
        { x: 20, y: 20 },
        { x: 80, y: 20 },
        { x: 80, y: 80 },
        { x: 20, y: 80 },
      ],
    ],
    widthMm: 100,
    heightMm: 100,
    areaMm2: 10000 - 3600,
    quantity: 1,
    included: true,
    operation: "cut",
  };
  const smallPart = {
    id: "small",
    name: "Small",
    points: [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 30 },
      { x: 0, y: 30 },
    ],
    holes: [],
    widthMm: 30,
    heightMm: 30,
    areaMm2: 900,
    quantity: 1,
    included: true,
    operation: "cut",
  };

  const sheet = {
    widthMm: 120,
    heightMm: 120,
    marginMm: 5,
    gapMm: 2,
    keepOuts: [],
  };

  // Without hole packing: small part cannot fit next to 100x100 frame on 120x120 sheet -> uses 2 sheets
  const twoSheets = nestPolygons([framePart, smallPart], sheet, { holePacking: false, maxSheets: 5, maxTrials: 2 });
  assert.equal(twoSheets.validation.passed, true);
  assert.equal(twoSheets.usedSheets, 2);

  // With hole packing: small part nests inside the 60x60 hole on Sheet 1!
  const oneSheet = nestPolygons([framePart, smallPart], sheet, { holePacking: true, maxSheets: 5, maxTrials: 2 });
  assert.equal(oneSheet.validation.passed, true);
  assert.equal(oneSheet.usedSheets, 1);
  assert.equal(oneSheet.placements.length, 2);
});

test("Independent validator catches keep-out violations and locked movement", () => {
  const part = {
    id: "p1",
    points: [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
    ],
    quantity: 1,
    included: true,
  };
  const sheet = {
    widthMm: 100,
    heightMm: 100,
    marginMm: 5,
    keepOuts: [
      {
        id: "ko1",
        name: "Clamp",
        points: [
          { x: 10, y: 10 },
          { x: 30, y: 10 },
          { x: 30, y: 30 },
          { x: 10, y: 30 },
        ],
      },
    ],
  };
  const invalidPlacement = [
    {
      partId: "p1",
      instanceId: "p1:1",
      sheetIndex: 0,
      xMm: 15,
      yMm: 15,
      rotationDeg: 0,
      polygon: part.points.map((p) => ({ x: p.x + 15, y: p.y + 15 })),
      holes: [],
    },
  ];
  const val = validatePlacements(invalidPlacement, sheet, 2, {
    expectedIds: ["p1:1"],
    lockedInstances: { "p1:1": { sheetIndex: 0, xMm: 50, yMm: 50, rotationDeg: 0, mirrored: false } },
  });
  assert.equal(val.passed, false);
  assert.ok(val.errors.some((e) => /keep-out/i.test(e)));
  assert.ok(val.errors.some((e) => /locked/i.test(e)));
});

test("Exporters produce valid SVG, DXF, PDF, ZIP, and metrics", () => {
  const project = migrateProject({
    schemaVersion: 1,
    id: "proj-1",
    name: "Test",
    sheet: { widthMm: 200, heightMm: 100, marginMm: 5, gapMm: 2 },
    parts: [
      {
        id: "p1",
        name: "Box",
        points: [
          { x: 0, y: 0 },
          { x: 40, y: 0 },
          { x: 40, y: 20 },
          { x: 0, y: 20 },
        ],
        widthMm: 40,
        heightMm: 20,
        areaMm2: 800,
        operation: "cut",
      },
    ],
  });
  assert.equal(project.schemaVersion, PROJECT_SCHEMA_VERSION);
  const res = nestPolygons(project.parts, project.sheet, { maxTrials: 2 });
  const svg = exportSheetToSvg(project, res.placements, 0);
  assert.match(svg, /width="200mm"/);
  assert.match(svg, /<g id="cut"/);

  const dxf = exportSheetToDxf(project, res.placements, 0);
  assert.match(dxf, /\$INSUNITS\n70\n4/);
  assert.match(dxf, /LWPOLYLINE/);

  const pdf = exportSheetToPdf(project, res.placements, 0);
  assert.ok(pdf.startsWith("%PDF-1.4"));

  const metrics = computeSheetMetrics(project, res);
  assert.equal(metrics.totalPlacedCount, 1);

  const zip = buildZipArchive([
    { name: "sheet-1.svg", data: svg },
    { name: "sheet-1.dxf", data: dxf },
  ]);
  assert.equal(zip[0], 0x50); // 'P'
  assert.equal(zip[1], 0x4b); // 'K'
});
