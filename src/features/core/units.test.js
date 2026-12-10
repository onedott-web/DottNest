import test from "node:test";
import assert from "node:assert/strict";
import { parseSvgLength, toMillimetres } from "./units.js";

test("unit conversion preserves common physical measures", () => {
  assert.equal(toMillimetres(1, "in"), 25.4);
  assert.equal(toMillimetres(96, "px"), 25.4);
  assert.equal(toMillimetres(72, "pt"), 25.4);
});

test("unknown and non-finite dimensions fail explicitly", () => {
  assert.throws(() => toMillimetres(12, "furlong"), /Unsupported/);
  assert.throws(() => toMillimetres(Infinity, "mm"), /finite/);
  assert.equal(parseSvgLength("100%"), null);
});
