import {
  DEFAULT_SETTINGS,
  DEFAULT_SHEET,
  MAX_SHEET_LONG_MM,
  MAX_SHEET_SHORT_MM,
} from "../contracts.js";

export const WORKSPACE_SETTINGS_SCHEMA_VERSION = 1;
export const MAX_SETTINGS_PAYLOAD_BYTES = 32 * 1024; // 32 KB

const DISPLAY_UNITS = new Set(["mm", "in"]);
const CLEARANCE_MODES = new Set(["gap", "conservative"]);
const ROTATION_POLICIES = new Set(["auto", "none", "orthogonal", "45deg", "15deg"]);
const GRAIN_DIRECTIONS = new Set(["none", "x", "y"]);
const BUDGET_MODES = new Set(["fast", "balanced", "thorough"]);
const OBJECTIVES = new Set(["strip", "compact"]);
const SHEET_MODES = new Set(["auto", "manual"]);
const SVG_PPIS = new Set([96, 72, 90]);
const DXF_UNITS = new Set(["mm", "in", "cm"]);
const EXPORT_FORMATS = new Set(["svg", "dxf"]);

export const FACTORY_WORKSPACE_SETTINGS = Object.freeze({
  schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
  settings: Object.freeze({ ...DEFAULT_SETTINGS }),
  sheet: Object.freeze({
    widthMm: DEFAULT_SHEET.widthMm,
    heightMm: DEFAULT_SHEET.heightMm,
    marginMm: DEFAULT_SHEET.marginMm,
    gapMm: DEFAULT_SHEET.gapMm,
    materialLabel: DEFAULT_SHEET.materialLabel,
    countLimit: DEFAULT_SHEET.countLimit,
  }),
  preferences: Object.freeze({
    grid: true,
    exportFormat: "svg",
    exportIncludeRef: false,
  }),
});

const ALLOWED_TOP_KEYS = new Set(["schemaVersion", "settings", "sheet", "preferences"]);
const ALLOWED_SETTINGS_KEYS = new Set(Object.keys(DEFAULT_SETTINGS));
const ALLOWED_SHEET_KEYS = new Set(["widthMm", "heightMm", "marginMm", "gapMm", "materialLabel", "countLimit"]);
const ALLOWED_PREF_KEYS = new Set(["grid", "exportFormat", "exportIncludeRef"]);

function hasForbiddenKeys(obj) {
  if (!obj || typeof obj !== "object") return false;
  return (
    Object.prototype.hasOwnProperty.call(obj, "__proto__") ||
    Object.prototype.hasOwnProperty.call(obj, "constructor") ||
    Object.prototype.hasOwnProperty.call(obj, "prototype")
  );
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function roundNum(value, decimals = 6) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function checkNumber(value, { min = -Infinity, max = Infinity, integer = false, field, errors }) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    errors.push(`${field} must be a finite number.`);
    return null;
  }
  const normalized = integer ? Math.round(value) : roundNum(value, 6);
  if (integer && normalized !== value) {
    errors.push(`${field} must be an integer.`);
    return null;
  }
  if (normalized < min || normalized > max) {
    errors.push(`${field} must be between ${min} and ${max}.`);
    return null;
  }
  return normalized;
}

function checkBoolean(value, { field, errors }) {
  if (typeof value !== "boolean") {
    errors.push(`${field} must be a boolean.`);
    return null;
  }
  return value;
}

function checkEnum(value, allowed, { field, errors }) {
  if (!allowed.has(value)) {
    errors.push(`${field} has an unsupported value.`);
    return null;
  }
  return value;
}

/**
 * Validates and normalizes a complete or partial workspace settings payload.
 * In strict mode (API PUT), unknown keys and invalid field values are rejected.
 */
export function validateWorkspaceSettingsPayload(raw, { strict = true } = {}) {
  const errors = [];

  if (!isPlainObject(raw) || hasForbiddenKeys(raw)) {
    return { valid: false, value: null, errors: ["Settings payload must be a plain object."] };
  }

  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_TOP_KEYS.has(key)) {
        errors.push(`Unrecognized top-level key "${key}".`);
      }
    }
  }

  const rawSettings = raw.settings !== undefined ? raw.settings : {};
  const rawSheet = raw.sheet !== undefined ? raw.sheet : {};
  const rawPrefs = raw.preferences !== undefined ? raw.preferences : {};

  if (!isPlainObject(rawSettings) || hasForbiddenKeys(rawSettings)) {
    errors.push("settings must be an object.");
  }
  if (!isPlainObject(rawSheet) || hasForbiddenKeys(rawSheet)) {
    errors.push("sheet must be an object.");
  }
  if (!isPlainObject(rawPrefs) || hasForbiddenKeys(rawPrefs)) {
    errors.push("preferences must be an object.");
  }
  if (errors.length) {
    return { valid: false, value: null, errors };
  }

  if (strict) {
    for (const key of Object.keys(rawSettings)) {
      if (!ALLOWED_SETTINGS_KEYS.has(key)) errors.push(`Unrecognized setting "${key}".`);
    }
    for (const key of Object.keys(rawSheet)) {
      if (!ALLOWED_SHEET_KEYS.has(key)) errors.push(`Unrecognized sheet setting "${key}".`);
    }
    for (const key of Object.keys(rawPrefs)) {
      if (!ALLOWED_PREF_KEYS.has(key)) errors.push(`Unrecognized preference "${key}".`);
    }
  }

  const pick = (obj, key, fallback) => (Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : fallback);

  const defS = FACTORY_WORKSPACE_SETTINGS.settings;
  const defSh = FACTORY_WORKSPACE_SETTINGS.sheet;
  const defP = FACTORY_WORKSPACE_SETTINGS.preferences;

  const kerfMm = checkNumber(pick(rawSettings, "kerfMm", defS.kerfMm), {
    min: 0,
    max: 50,
    field: "settings.kerfMm",
    errors,
  });
  const gapMm = checkNumber(pick(rawSettings, "gapMm", defS.gapMm), {
    min: 0,
    max: 500,
    field: "settings.gapMm",
    errors,
  });

  const normalizedSettings = {
    displayUnit: checkEnum(pick(rawSettings, "displayUnit", defS.displayUnit), DISPLAY_UNITS, {
      field: "settings.displayUnit",
      errors,
    }),
    gapMm: gapMm ?? defS.gapMm,
    kerfMm: kerfMm ?? defS.kerfMm,
    clearanceMode: checkEnum(pick(rawSettings, "clearanceMode", defS.clearanceMode), CLEARANCE_MODES, {
      field: "settings.clearanceMode",
      errors,
    }),
    rotationPolicy: checkEnum(pick(rawSettings, "rotationPolicy", defS.rotationPolicy), ROTATION_POLICIES, {
      field: "settings.rotationPolicy",
      errors,
    }),
    allowMirror: checkBoolean(pick(rawSettings, "allowMirror", defS.allowMirror), {
      field: "settings.allowMirror",
      errors,
    }),
    holePacking: checkBoolean(pick(rawSettings, "holePacking", defS.holePacking), {
      field: "settings.holePacking",
      errors,
    }),
    grainDirection: checkEnum(pick(rawSettings, "grainDirection", defS.grainDirection), GRAIN_DIRECTIONS, {
      field: "settings.grainDirection",
      errors,
    }),
    budgetMode: checkEnum(pick(rawSettings, "budgetMode", defS.budgetMode), BUDGET_MODES, {
      field: "settings.budgetMode",
      errors,
    }),
    seed: checkNumber(pick(rawSettings, "seed", defS.seed), {
      min: -2147483648,
      max: 2147483647,
      integer: true,
      field: "settings.seed",
      errors,
    }),
    gaPopulation: checkNumber(pick(rawSettings, "gaPopulation", defS.gaPopulation), {
      min: 4,
      max: 40,
      integer: true,
      field: "settings.gaPopulation",
      errors,
    }),
    gaMutationRate: checkNumber(pick(rawSettings, "gaMutationRate", defS.gaMutationRate), {
      min: 0,
      max: 100,
      integer: true,
      field: "settings.gaMutationRate",
      errors,
    }),
    objective: checkEnum(pick(rawSettings, "objective", defS.objective), OBJECTIVES, {
      field: "settings.objective",
      errors,
    }),
    sheetMode: checkEnum(pick(rawSettings, "sheetMode", defS.sheetMode), SHEET_MODES, {
      field: "settings.sheetMode",
      errors,
    }),
    maxSheets: checkNumber(pick(rawSettings, "maxSheets", defS.maxSheets), {
      min: 1,
      max: 100,
      integer: true,
      field: "settings.maxSheets",
      errors,
    }),
    toleranceMm: checkNumber(pick(rawSettings, "toleranceMm", defS.toleranceMm), {
      min: 0.01,
      max: 2,
      field: "settings.toleranceMm",
      errors,
    }),
    defaultSvgPpi: checkEnum(pick(rawSettings, "defaultSvgPpi", defS.defaultSvgPpi), SVG_PPIS, {
      field: "settings.defaultSvgPpi",
      errors,
    }),
    stitchToleranceMm: checkNumber(pick(rawSettings, "stitchToleranceMm", defS.stitchToleranceMm), {
      min: 0.001,
      max: 2,
      field: "settings.stitchToleranceMm",
      errors,
    }),
    dxfExportUnit: checkEnum(pick(rawSettings, "dxfExportUnit", defS.dxfExportUnit), DXF_UNITS, {
      field: "settings.dxfExportUnit",
      errors,
    }),
  };

  const sheetGapRaw = pick(rawSheet, "gapMm", normalizedSettings.gapMm);
  const sheetMaterialRaw = pick(rawSheet, "materialLabel", defSh.materialLabel);
  if (typeof sheetMaterialRaw !== "string" || sheetMaterialRaw.length > 80) {
    errors.push("sheet.materialLabel must be a string up to 80 characters.");
  }

  const normalizedSheet = {
    widthMm: checkNumber(pick(rawSheet, "widthMm", defSh.widthMm), {
      min: 1,
      max: MAX_SHEET_SHORT_MM,
      field: "sheet.widthMm",
      errors,
    }),
    heightMm: checkNumber(pick(rawSheet, "heightMm", defSh.heightMm), {
      min: 1,
      max: MAX_SHEET_LONG_MM,
      field: "sheet.heightMm",
      errors,
    }),
    marginMm: checkNumber(pick(rawSheet, "marginMm", defSh.marginMm), {
      min: 0,
      max: 500,
      field: "sheet.marginMm",
      errors,
    }),
    gapMm: checkNumber(sheetGapRaw, {
      min: 0,
      max: 500,
      field: "sheet.gapMm",
      errors,
    }),
    materialLabel: typeof sheetMaterialRaw === "string" ? sheetMaterialRaw.trim().slice(0, 80) : defSh.materialLabel,
    countLimit: checkNumber(pick(rawSheet, "countLimit", defSh.countLimit), {
      min: 1,
      max: 100,
      integer: true,
      field: "sheet.countLimit",
      errors,
    }),
  };

  const normalizedPrefs = {
    grid: checkBoolean(pick(rawPrefs, "grid", defP.grid), {
      field: "preferences.grid",
      errors,
    }),
    exportFormat: checkEnum(pick(rawPrefs, "exportFormat", defP.exportFormat), EXPORT_FORMATS, {
      field: "preferences.exportFormat",
      errors,
    }),
    exportIncludeRef: checkBoolean(pick(rawPrefs, "exportIncludeRef", defP.exportIncludeRef), {
      field: "preferences.exportIncludeRef",
      errors,
    }),
  };

  if (errors.length > 0) {
    return { valid: false, value: null, errors };
  }

  return {
    valid: true,
    value: {
      schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
      settings: normalizedSettings,
      sheet: normalizedSheet,
      preferences: normalizedPrefs,
    },
    errors: [],
  };
}

/**
 * Migrates older/partial saved settings in memory without crashing or mutating the database.
 * Invalid individual fields fall back to factory defaults while valid fields are preserved.
 */
export function migrateWorkspaceSettings(raw) {
  if (!isPlainObject(raw) || hasForbiddenKeys(raw)) {
    return cloneWorkspaceSettings(FACTORY_WORKSPACE_SETTINGS);
  }

  const strictCheck = validateWorkspaceSettingsPayload(raw, { strict: false });
  if (strictCheck.valid && strictCheck.value) {
    return strictCheck.value;
  }

  const next = cloneWorkspaceSettings(FACTORY_WORKSPACE_SETTINGS);

  if (isPlainObject(raw.settings)) {
    for (const key of ALLOWED_SETTINGS_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(raw.settings, key)) continue;
      const candidate = {
        ...next,
        settings: { ...next.settings, [key]: raw.settings[key] },
      };
      const checked = validateWorkspaceSettingsPayload(candidate, { strict: false });
      if (checked.valid && checked.value) {
        next.settings[key] = checked.value.settings[key];
      }
    }
  }

  if (isPlainObject(raw.sheet)) {
    for (const key of ALLOWED_SHEET_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(raw.sheet, key)) continue;
      const candidate = {
        ...next,
        sheet: { ...next.sheet, [key]: raw.sheet[key] },
      };
      const checked = validateWorkspaceSettingsPayload(candidate, { strict: false });
      if (checked.valid && checked.value) {
        next.sheet[key] = checked.value.sheet[key];
      }
    }
  }

  if (isPlainObject(raw.preferences)) {
    for (const key of ALLOWED_PREF_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(raw.preferences, key)) continue;
      const candidate = {
        ...next,
        preferences: { ...next.preferences, [key]: raw.preferences[key] },
      };
      const checked = validateWorkspaceSettingsPayload(candidate, { strict: false });
      if (checked.valid && checked.value) {
        next.preferences[key] = checked.value.preferences[key];
      }
    }
  }

  return next;
}

export function cloneWorkspaceSettings(value = FACTORY_WORKSPACE_SETTINGS) {
  const safe = migrateWorkspaceSettings(value);
  return {
    schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
    settings: { ...safe.settings },
    sheet: { ...safe.sheet },
    preferences: { ...safe.preferences },
  };
}

export function extractWorkspaceSettingsFromState({
  project,
  grid = true,
  exportFormat = "svg",
  exportIncludeRef = false,
}) {
  const raw = {
    schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
    settings: {
      ...FACTORY_WORKSPACE_SETTINGS.settings,
      ...(project?.settings || {}),
    },
    sheet: {
      widthMm: project?.sheet?.widthMm ?? FACTORY_WORKSPACE_SETTINGS.sheet.widthMm,
      heightMm: project?.sheet?.heightMm ?? FACTORY_WORKSPACE_SETTINGS.sheet.heightMm,
      marginMm: project?.sheet?.marginMm ?? FACTORY_WORKSPACE_SETTINGS.sheet.marginMm,
      gapMm: project?.sheet?.gapMm ?? project?.settings?.gapMm ?? FACTORY_WORKSPACE_SETTINGS.sheet.gapMm,
      materialLabel: project?.sheet?.materialLabel ?? FACTORY_WORKSPACE_SETTINGS.sheet.materialLabel,
      countLimit: project?.sheet?.countLimit ?? FACTORY_WORKSPACE_SETTINGS.sheet.countLimit,
    },
    preferences: {
      grid: Boolean(grid),
      exportFormat: EXPORT_FORMATS.has(exportFormat) ? exportFormat : "svg",
      exportIncludeRef: Boolean(exportIncludeRef),
    },
  };
  return migrateWorkspaceSettings(raw);
}

function stableDeepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) < 1e-6;
  }
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, idx) => stableDeepEqual(item, b[idx]));
  }
  if (typeof a === "object") {
    const keysA = Object.keys(a).sort();
    const keysB = Object.keys(b).sort();
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key, idx) => key === keysB[idx] && stableDeepEqual(a[key], b[key]));
  }
  return false;
}

export function areWorkspaceSettingsEqual(a, b) {
  if (!a || !b) return false;
  const normA = migrateWorkspaceSettings(a);
  const normB = migrateWorkspaceSettings(b);
  return stableDeepEqual(normA, normB);
}
