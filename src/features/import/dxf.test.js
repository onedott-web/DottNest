import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { inspectDxfFile } from "./dxf.js";

function inputFile(name, text) {
  return { name, size: new TextEncoder().encode(text).byteLength, text: async () => text };
}

test("imports closed DXF polylines and circles in declared millimetres", async () => {
  const text = await readFile(new URL("./fixtures/basic-mm.dxf", import.meta.url), "utf8");
  const result = await inspectDxfFile(inputFile("basic-mm.dxf", text));
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].widthMm, 20);
  assert.ok(Math.abs(result.items[1].widthMm - 10) < 0.01);
  assert.equal(result.source.originalUnits, "mm");
});

test("fails explicitly for unitless and unsupported DXF entities", async () => {
  const unitless = await readFile(new URL("./fixtures/basic-mm.dxf", import.meta.url), "utf8");
  await assert.rejects(inspectDxfFile(inputFile("unitless.dxf", unitless.replace("70\n4", "70\n0"))), /units are missing/);
  const unsupported = unitless.replace("0\nCIRCLE\n8\nCUT", "0\nLINE\n8\nCUT");
  await assert.rejects(inspectDxfFile(inputFile("line.dxf", unsupported)), /entity LINE is not supported/);
});
