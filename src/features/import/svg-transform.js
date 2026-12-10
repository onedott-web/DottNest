const IDENTITY = [1, 0, 0, 1, 0, 0];

function multiply(a, b) {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

function transformFunction(name, values) {
  if (name === "matrix" && values.length === 6) return values;
  if (name === "translate" && (values.length === 1 || values.length === 2)) return [1, 0, 0, 1, values[0], values[1] || 0];
  if (name === "scale" && (values.length === 1 || values.length === 2)) return [values[0], 0, 0, values[1] ?? values[0], 0, 0];
  if (name === "rotate" && (values.length === 1 || values.length === 3)) {
    const radians = values[0] * Math.PI / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const rotation = [cosine, sine, -sine, cosine, 0, 0];
    if (values.length === 1) return rotation;
    return multiply(multiply([1, 0, 0, 1, values[1], values[2]], rotation), [1, 0, 0, 1, -values[1], -values[2]]);
  }
  if (name === "skewX" && values.length === 1) return [1, 0, Math.tan(values[0] * Math.PI / 180), 1, 0, 0];
  if (name === "skewY" && values.length === 1) return [1, Math.tan(values[0] * Math.PI / 180), 0, 1, 0, 0];
  throw new Error(`Unsupported or malformed SVG transform: ${name}.`);
}

export function parseSvgTransform(source = "") {
  if (!source) return IDENTITY;
  let result = IDENTITY;
  let consumed = "";
  const pattern = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let match;
  while ((match = pattern.exec(source))) {
    consumed += match[0];
    const values = match[2].trim() ? match[2].trim().split(/[\s,]+/).map(Number) : [];
    if (values.some((value) => !Number.isFinite(value))) throw new Error("SVG transform contains a non-finite number.");
    result = multiply(result, transformFunction(match[1], values));
  }
  if (consumed.replace(/[\s,]+/g, "") !== source.replace(/[\s,]+/g, "")) throw new Error("Malformed SVG transform list.");
  return result;
}

export function applySvgTransform(point, matrix) {
  return {
    x: matrix[0] * point.x + matrix[2] * point.y + matrix[4],
    y: matrix[1] * point.x + matrix[3] * point.y + matrix[5],
  };
}

export function cumulativeSvgTransform(element, root) {
  const chain = [];
  for (let current = element; current && current !== root; current = current.parentElement) chain.unshift(current);
  let result = parseSvgTransform(root.getAttribute("transform") || "");
  for (const current of chain) result = multiply(result, parseSvgTransform(current.getAttribute("transform") || ""));
  return result;
}
