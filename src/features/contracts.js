/**
 * Canonical Phase 2 domain contracts. All physical coordinates are in millimetres (mm),
 * top-left origin, x-right, y-down.
 */

export const PROJECT_SCHEMA_VERSION = 2;

export const MAX_SHEET_SHORT_MM = 1219.2; // 4 ft (48 in)
export const MAX_SHEET_LONG_MM = 2438.4;  // 8 ft (96 in)

export const DEFAULT_SHEET = Object.freeze({
  id: "sheet-1",
  name: "Sheet 01",
  widthMm: 1219.2,
  heightMm: 2438.4,
  marginMm: 0,
  gapMm: 2,
  materialLabel: "MDF / Acrylic",
  keepOuts: [],
  countLimit: 20,
});

export const DEFAULT_SETTINGS = Object.freeze({
  displayUnit: "mm", // "mm" | "in"
  gapMm: 2,
  kerfMm: 0,
  clearanceMode: "gap", // "gap" | "conservative"
  rotationPolicy: "auto", // "auto" | "none" | "orthogonal" | "45deg" | "15deg"
  allowMirror: false,
  holePacking: true,
  grainDirection: "none", // "none" | "x" | "y"
  budgetMode: "fast", // "fast" | "balanced" | "thorough"
  seed: 42,
  gaPopulation: 10,
  gaMutationRate: 60,
  objective: "strip", // "strip" | "compact"
  sheetMode: "auto", // "auto" | "manual"
  maxSheets: 10,
  toleranceMm: 0.05,
  defaultSvgPpi: 96, // 96 (CSS), 72 (Illustrator), 90 (legacy Inkscape)
  stitchToleranceMm: 0.05,
  dxfExportUnit: "mm", // "mm" | "in" | "cm"
});

export function rotationsForPolicy(policy, grainDirection = "none") {
  if (grainDirection === "x") {
    return policy === "none" ? [0] : [0, 180];
  }
  if (grainDirection === "y") {
    return policy === "none" ? [90] : [90, 270];
  }
  switch (policy) {
    case "none":
      return [0];
    case "45deg":
      return [0, 45, 90, 135, 180, 225, 270, 315];
    case "15deg":
      return Array.from({ length: 24 }, (_, i) => i * 15);
    case "auto":
      return Array.from({ length: 24 }, (_, i) => i * 15);
    case "orthogonal":
    default:
      return [0, 90, 180, 270];
  }
}

export function computeSettingsHash(sheet, settings) {
  const payload = {
    w: sheet.widthMm,
    h: sheet.heightMm,
    m: sheet.marginMm,
    ko: sheet.keepOuts || [],
    gap: settings.gapMm ?? sheet.gapMm ?? 2,
    kerf: settings.kerfMm ?? 0,
    cm: settings.clearanceMode ?? "gap",
    rp: settings.rotationPolicy ?? "orthogonal",
    mir: Boolean(settings.allowMirror),
    hp: Boolean(settings.holePacking),
    gd: settings.grainDirection ?? "none",
    tol: settings.toleranceMm ?? 0.05,
  };
  const str = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function createProject(name = "Untitled project") {
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: crypto.randomUUID(),
    name,
    sources: [],
    parts: [],
    sheet: { ...DEFAULT_SHEET, keepOuts: [] },
    settings: { ...DEFAULT_SETTINGS },
    placements: [],
    unplaced: [],
    lockedInstances: {}, // { [instanceId]: { sheetIndex, xMm, yMm, rotationDeg, mirrored } }
    revision: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function serializeProject(project) {
  return JSON.stringify(
    {
      ...project,
      schemaVersion: PROJECT_SCHEMA_VERSION,
    },
    null,
    2,
  );
}

export function migrateProject(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("This is not a supported DottNest project file.");
  }
  if (Object.prototype.hasOwnProperty.call(raw, "__proto__") || Object.prototype.hasOwnProperty.call(raw, "constructor")) {
    throw new Error("Invalid project structure.");
  }
  const version = raw.schemaVersion;
  if (version !== 1 && version !== PROJECT_SCHEMA_VERSION) {
    throw new Error(`Unsupported DottNest project schema version (${version}).`);
  }
  if (typeof raw.id !== "string" || !Array.isArray(raw.parts) || !raw.sheet) {
    throw new Error("This is not a supported DottNest project file.");
  }
  const sheet = {
    ...DEFAULT_SHEET,
    ...raw.sheet,
    keepOuts: Array.isArray(raw.sheet.keepOuts) ? raw.sheet.keepOuts : [],
  };
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(raw.settings || {}),
    gapMm: raw.settings?.gapMm ?? sheet.gapMm ?? DEFAULT_SETTINGS.gapMm,
  };
  const parts = raw.parts.map((part) => ({
    holes: [],
    engravePaths: [],
    quantity: 1,
    included: true,
    operation: "cut",
    allowMirror: false,
    rotationPolicy: null,
    groupId: null,
    geometryRevision: 1,
    diagnostics: [],
    ...part,
  }));
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: raw.id,
    name: typeof raw.name === "string" ? raw.name : "Untitled project",
    sources: Array.isArray(raw.sources) ? raw.sources : [],
    parts,
    sheet,
    settings,
    placements: Array.isArray(raw.placements) ? raw.placements : [],
    unplaced: Array.isArray(raw.unplaced) ? raw.unplaced : [],
    lockedInstances: raw.lockedInstances && typeof raw.lockedInstances === "object" ? raw.lockedInstances : {},
    revision: Number.isFinite(raw.revision) ? raw.revision : 0,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
  };
}

export function parseProject(source) {
  const value = JSON.parse(source);
  return migrateProject(value);
}
