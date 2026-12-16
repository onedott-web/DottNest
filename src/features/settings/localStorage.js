import {
  WORKSPACE_SETTINGS_SCHEMA_VERSION,
  migrateWorkspaceSettings,
} from "./schema.js";

export const WORKSPACE_SETTINGS_CHANNEL = "dottnest-workspace-settings-sync";

export function getWorkspaceSettingsStorageKey(userId) {
  if (!userId || typeof userId !== "string") return "";
  return `dottnest:workspace-settings:v1:${userId.trim()}`;
}

export function readLocalWorkspaceSettings(userId) {
  if (typeof window === "undefined") return { available: false, record: null };
  const key = getWorkspaceSettingsStorageKey(userId);
  if (!key) return { available: false, record: null };

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { available: true, record: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { available: true, record: null };
    }
    if (parsed.userId && parsed.userId !== userId) {
      return { available: true, record: null };
    }
    return {
      available: true,
      record: {
        schemaVersion: Number(parsed.schemaVersion) || WORKSPACE_SETTINGS_SCHEMA_VERSION,
        userId,
        config: migrateWorkspaceSettings(parsed.config),
        dirty: Boolean(parsed.dirty),
        syncedRevision: Number.isInteger(parsed.syncedRevision) ? parsed.syncedRevision : null,
        localUpdatedAt: typeof parsed.localUpdatedAt === "string" ? parsed.localUpdatedAt : new Date().toISOString(),
        lastSavedAt: typeof parsed.lastSavedAt === "string" ? parsed.lastSavedAt : null,
      },
    };
  } catch {
    return { available: false, record: null };
  }
}

export function writeLocalWorkspaceSettings(
  userId,
  { config, dirty = false, syncedRevision = null, lastSavedAt = null },
) {
  if (typeof window === "undefined") return false;
  const key = getWorkspaceSettingsStorageKey(userId);
  if (!key) return false;

  try {
    const payload = {
      schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
      userId,
      config: migrateWorkspaceSettings(config),
      dirty: Boolean(dirty),
      syncedRevision: Number.isInteger(syncedRevision) ? syncedRevision : null,
      localUpdatedAt: new Date().toISOString(),
      lastSavedAt: typeof lastSavedAt === "string" ? lastSavedAt : null,
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function broadcastWorkspaceSettingsUpdate(userId, detail) {
  if (typeof window === "undefined" || !userId) return;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(WORKSPACE_SETTINGS_CHANNEL);
      ch.postMessage({ userId, ...detail, sentAt: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
}
