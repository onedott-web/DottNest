import { parseSvgLength, toMillimetres } from "../core/units.js";

function parsePreserveAspectRatio(attr) {
  const raw = String(attr || "xMidYMid meet").trim();
  const parts = raw.split(/\s+/);
  const align = parts[0] || "xMidYMid";
  const meetOrSlice = parts[1] || "meet";
  return { align, meetOrSlice };
}

export function resolveSvgViewport(
  widthAttribute,
  heightAttribute,
  viewBoxAttribute,
  preserveAspectRatioAttr = null,
  options = {},
) {
  const { overrideUnit = null } = options;
  const parsedWidth = parseSvgLength(widthAttribute);
  const parsedHeight = parseSvgLength(heightAttribute);
  const pixelMm = parseSvgLength("1px").valueMm;
  const hasViewBox = String(viewBoxAttribute || "").trim().length > 0;
  let viewBox = hasViewBox ? String(viewBoxAttribute).trim().split(/[\s,]+/).map(Number) : null;

  if (!hasViewBox && parsedWidth && parsedHeight) {
    viewBox = [0, 0, parsedWidth.valueMm / pixelMm, parsedHeight.valueMm / pixelMm];
  }
  if (
    !viewBox ||
    viewBox.length !== 4 ||
    viewBox.some((value) => !Number.isFinite(value)) ||
    viewBox[2] <= 0 ||
    viewBox[3] <= 0
  ) {
    throw new Error(
      "SVG needs a valid viewBox, or both physical dimensions so its default CSS pixel coordinate system can be used.",
    );
  }

  const unitAmbiguous = !parsedWidth && !parsedHeight;
  const effectiveUnit = overrideUnit || "px";
  const unitFactorMm = toMillimetres(1, effectiveUnit);

  const width = parsedWidth || {
    valueMm: viewBox[2] * unitFactorMm,
    unit: overrideUnit ? `${overrideUnit} (confirmed)` : "px (viewBox)",
  };
  const height = parsedHeight || {
    valueMm: viewBox[3] * unitFactorMm,
    unit: overrideUnit ? `${overrideUnit} (confirmed)` : "px (viewBox)",
  };
  if (!parsedWidth && parsedHeight) width.valueMm = (height.valueMm * viewBox[2]) / viewBox[3];
  if (parsedWidth && !parsedHeight) height.valueMm = (width.valueMm * viewBox[3]) / viewBox[2];

  let scaleX = width.valueMm / viewBox[2];
  let scaleY = height.valueMm / viewBox[3];
  let offsetX = 0;
  let offsetY = 0;

  if (Math.abs(scaleX - scaleY) > Math.max(scaleX, scaleY) * 1e-6) {
    if (!preserveAspectRatioAttr) {
      throw new Error("SVG physical dimensions would distort the viewBox. Correct its width and height in your design tool.");
    }
    const { align, meetOrSlice } = parsePreserveAspectRatio(preserveAspectRatioAttr);
    if (align !== "none") {
      const uniformScale = meetOrSlice === "slice" ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
      const extraX = width.valueMm - viewBox[2] * uniformScale;
      const extraY = height.valueMm - viewBox[3] * uniformScale;
      if (align.includes("xMid")) offsetX = extraX / 2;
      else if (align.includes("xMax")) offsetX = extraX;
      if (align.includes("YMid")) offsetY = extraY / 2;
      else if (align.includes("YMax")) offsetY = extraY;
      scaleX = uniformScale;
      scaleY = uniformScale;
    }
  }

  return { viewBox, width, height, scaleX, scaleY, offsetX, offsetY, unitAmbiguous };
}
