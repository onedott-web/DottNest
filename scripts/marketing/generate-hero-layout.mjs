// Run with node scripts/marketing/generate-hero-layout.mjs.
// The homepage consumes only the small output fixture, never the solver.
import { writeFileSync } from "node:fs";
import { SETTLED_PARTS, ANIMATED_PARTS } from "../../src/data/auth/nestingArtwork.js";
import { flattenSvgPathContours } from "../../src/features/import/svg-path.js";
import { polygonArea, polygonBounds, rotatePolygon, translatePolygon } from "../../src/features/core/polygon.js";
import { runNestingSearch } from "../../src/features/nesting/engine.js";
import { validatePlacements } from "../../src/features/nesting/validate.js";

const scale = 0.72;
const round = (n) => Math.round(n * 1000) / 1000;
const source = [...SETTLED_PARTS, ...ANIMATED_PARTS];
const sheet = { widthMm: 600, heightMm: 400, marginMm: 12, gapMm: 4, keepOuts: [] };
const parts = source.map((part) => {
  const contours = flattenSvgPathContours(part.d, 0.15);
  const b = polygonBounds(contours[0]);
  const normalize = (points) => points.map((p) => ({ x: (p.x - b.minX) * scale, y: (p.y - b.minY) * scale }));
  const points = normalize(contours[0]);
  const holes = contours.slice(1).map(normalize);
  return { id: part.id, points, holes, quantity: 1, widthMm: (b.maxX - b.minX) * scale,
    heightMm: (b.maxY - b.minY) * scale, areaMm2: polygonArea(points) - holes.reduce((a, h) => a + polygonArea(h), 0),
    d: part.d, sourceX: b.minX, sourceY: b.minY };
});
const result = runNestingSearch(parts, sheet, {
  rotations: [0, 90, 180, 270], grainDirection: "y", objective: "strip", holePacking: false,
  maxSheets: 1, gapMm: 4, maxTrials: 4, budgetMs: 12_000, seed: 42,
});
if (!result.validation.passed || result.unplaced.length || result.placements.length !== parts.length) {
  throw new Error(JSON.stringify(result.validation));
}

// Separate, clearance-checked loose arrangement. Geometry never changes size.
const rows = Array.from({ length: 4 }, () => ({ width: 0, height: 0, items: [] }));
for (const [index, part] of parts.entries()) {
  const rotation = [0, 8, -7, 5, -5, 0][index % 6];
  const polygon = rotatePolygon(part.points, rotation);
  const holes = part.holes.map((h) => rotatePolygon(h, rotation));
  const bounds = polygonBounds(polygon);
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  const row = rows.filter((r) => r.width + width + 10 <= 576).sort((a, b) => a.width - b.width)[0];
  if (!row) throw new Error("Scattered arrangement does not fit.");
  row.items.push({ part, rotation, polygon, holes, bounds, width, height });
  row.width += width + 10;
  row.height = Math.max(row.height, height);
}
const totalHeight = rows.reduce((sum, row) => sum + row.height, 0);
const rowGap = (376 - totalHeight) / 3;
if (rowGap < 5) throw new Error("Scattered rows have insufficient clearance.");
let y = 12;
const scattered = [];
const initial = new Map();
for (const row of rows) {
  const gap = (576 - (row.width - row.items.length * 10)) / Math.max(1, row.items.length - 1);
  let x = 12;
  for (const item of row.items) {
    const tx = x - item.bounds.minX;
    const ty = y + (row.height - item.height) / 2 - item.bounds.minY;
    const polygon = translatePolygon(item.polygon, tx, ty);
    scattered.push({ instanceId: `${item.part.id}:1`, polygon, holes: item.holes.map((h) => translatePolygon(h, tx, ty)), sheetIndex: 0 });
    initial.set(item.part.id, { x: tx, y: ty, rotation: item.rotation });
    x += item.width + gap;
  }
  y += row.height + rowGap;
}
const scatterValidation = validatePlacements(scattered, sheet, 4, { expectedIds: scattered.map((p) => p.instanceId) });
if (!scatterValidation.passed) throw new Error(JSON.stringify(scatterValidation));

const output = {
  sheet: { width: 600, height: 400, gap: 4 },
  remainingX: Math.ceil(Math.max(...result.placements.map((p) => p.bounds.maxX)) + 8),
  parts: result.placements.map((placed) => {
    const part = parts.find((p) => p.id === placed.partId);
    const rotatedBounds = polygonBounds(rotatePolygon(part.points, placed.rotationDeg));
    return {
      id: part.id, d: part.d,
      sourceTransform: `scale(${scale}) translate(${-part.sourceX} ${-part.sourceY})`,
      from: initial.get(part.id),
      to: { x: placed.xMm - rotatedBounds.minX, y: placed.yMm - rotatedBounds.minY, rotation: placed.rotationDeg },
    };
  }),
};
writeFileSync(new URL("../../src/data/hero-layout.json", import.meta.url), JSON.stringify(output, (_, v) => typeof v === "number" ? round(v) : v, 2) + "\n");
console.log(`Generated ${output.parts.length} parts; both arrangements passed clearance validation. Reusable strip: ${600 - output.remainingX} mm.`);
