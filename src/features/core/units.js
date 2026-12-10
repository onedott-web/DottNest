export const MM_PER_INCH = 25.4;
export const MM_PER_CSS_PIXEL = MM_PER_INCH / 96;
export const MM_PER_POINT = MM_PER_INCH / 72;

const UNIT_TO_MM = Object.freeze({
  mm: 1,
  cm: 10,
  m: 1000,
  in: MM_PER_INCH,
  inch: MM_PER_INCH,
  inches: MM_PER_INCH,
  ft: MM_PER_INCH * 12,
  pt: MM_PER_POINT,
  pc: MM_PER_POINT * 12,
  px: MM_PER_CSS_PIXEL,
});

export function fromMillimetres(valueMm, unit = "mm") {
  const factor = UNIT_TO_MM[String(unit).toLowerCase()];
  if (!Number.isFinite(valueMm)) {
    throw new TypeError("A finite millimetre dimension is required.");
  }
  if (factor === undefined) {
    throw new RangeError(`Unsupported or unknown unit: ${unit || "(missing)"}`);
  }
  return valueMm / factor;
}

export function formatMm(valueMm, decimals = 2) {
  if (!Number.isFinite(valueMm)) return "—";
  return `${valueMm.toFixed(decimals)} mm`;
}

export function toMillimetres(value, unit) {
  const factor = UNIT_TO_MM[String(unit).toLowerCase()];
  if (!Number.isFinite(value)) {
    throw new TypeError("A finite physical dimension is required.");
  }
  if (factor === undefined) {
    throw new RangeError(`Unsupported or unknown unit: ${unit || "(missing)"}`);
  }
  return value * factor;
}

export function parseSvgLength(value) {
  const match = String(value ?? "").trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)$/i);
  if (!match || match[2] === "%") return null;
  const number = Number(match[1]);
  try {
    return { valueMm: toMillimetres(number, match[2] || "px"), unit: match[2] || "px" };
  } catch {
    return null;
  }
}
