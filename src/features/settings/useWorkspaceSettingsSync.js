"use client";

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FACTORY_WORKSPACE_SETTINGS,
  areWorkspaceSettingsEqual,
  cloneWorkspaceSettings,
  migrateWorkspaceSettings,
  validateWorkspaceSettingsPayload,
} from "./schema.js";
import {
  WORKSPACE_SETTINGS_CHANNEL,
  broadcastWorkspaceSettingsUpdate,
  getWorkspaceSettingsStorageKey,
  readLocalWorkspaceSettings,
  writeLocalWorkspaceSettings,
} from "./localStorage.js";

const FOCUS_REVALIDATE_THROTTLE_MS = 30_000;

export function formatRelativeTime(isoString) {
  if (!isoString) return "";
  const ts = new Date(isoString).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function useWorkspaceSettingsSync({
  userId,
  hydrated,
  currentSettings,
  onApplySettings,
  showMessage,
}) {
  const [initialized, setInitialized] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [savedRevision, setSavedRevision] = useState(0);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [isOffline, setIsOffline] = useState(false);
  const [remoteUpdatePending, setRemoteUpdatePending] = useState(null);
  const [conflictModal, setConflictModal] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // "restore" | "reset" | null

  const currentSettingsRef = useRef(currentSettings);
  const savedSnapshotRef = useRef(savedSnapshot);
  const savedRevisionRef = useRef(savedRevision);
  const lastSavedAtRef = useRef(lastSavedAt);
  const localDirtyRef = useRef(false);
  const lastFetchAtRef = useRef(0);
  const initialConfigRef = useRef(null);
  const localStorageOkRef = useRef(true);
  const justSavedTimerRef = useRef(null);

  useEffect(() => {
    currentSettingsRef.current = currentSettings;
  }, [currentSettings]);

  useEffect(() => {
    savedSnapshotRef.current = savedSnapshot;
  }, [savedSnapshot]);

  useEffect(() => {
    savedRevisionRef.current = savedRevision;
  }, [savedRevision]);

  useEffect(() => {
    lastSavedAtRef.current = lastSavedAt;
  }, [lastSavedAt]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    startTransition(() => {
      setIsOffline(!window.navigator.onLine);
    });
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      if (justSavedTimerRef.current) window.clearTimeout(justSavedTimerRef.current);
    };
  }, []);

  const currentValidation = useMemo(
    () => validateWorkspaceSettingsPayload(currentSettings, { strict: true }),
    [currentSettings],
  );

  const hasSavedSettings = savedSnapshot !== null;

  const isDirty = useMemo(() => {
    const baseline = savedSnapshot ?? FACTORY_WORKSPACE_SETTINGS;
    return !areWorkspaceSettingsEqual(currentSettings, baseline);
  }, [currentSettings, savedSnapshot]);

  const isUsingDefaults = useMemo(
    () => !hasSavedSettings && areWorkspaceSettingsEqual(currentSettings, FACTORY_WORKSPACE_SETTINGS),
    [hasSavedSettings, currentSettings],
  );

  // Sync localDirtyRef for async callbacks
  useEffect(() => {
    localDirtyRef.current = isDirty;
  }, [isDirty]);

  // Step 1-4: Initialize local settings & fetch account settings once project hydration completes
  useEffect(() => {
    if (!hydrated) return;
    let active = true;

    const localResult = userId ? readLocalWorkspaceSettings(userId) : { available: false, record: null };
    localStorageOkRef.current = localResult.available;
    const localRecord = localResult.record;

    // Track the initial config before async DB fetch returns
    const baselineBeforeFetch = localRecord?.config
      ? cloneWorkspaceSettings(localRecord.config)
      : cloneWorkspaceSettings(currentSettingsRef.current);
    initialConfigRef.current = baselineBeforeFetch;

    if (localRecord?.config) {
      startTransition(() => {
        onApplySettings(localRecord.config);
        if (localRecord.lastSavedAt) setLastSavedAt(localRecord.lastSavedAt);
        if (Number.isInteger(localRecord.syncedRevision) && localRecord.syncedRevision > 0) {
          setSavedRevision(localRecord.syncedRevision);
        }
      });
    }

    async function loadFromAccount() {
      if (!userId) {
        if (active) setInitialized(true);
        return;
      }
      lastFetchAtRef.current = Date.now();
      try {
        const res = await fetch("/api/workspace/settings", {
          method: "GET",
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!active) return;

        if (!res.ok || !json?.ok) {
          setSyncError("Could not sync account settings.");
          setInitialized(true);
          return;
        }

        setSyncError("");
        const data = json.data;
        const userEditedDuringFetch = !areWorkspaceSettingsEqual(
          currentSettingsRef.current,
          baselineBeforeFetch,
        );
        const hasLocalChanges = Boolean(localRecord?.dirty) || userEditedDuringFetch;

        if (!data?.exists || !data?.settings) {
          // Case A: New user without saved account settings
          setSavedSnapshot(null);
          setSavedRevision(0);
          setLastSavedAt(null);
          setInitialized(true);
          return;
        }

        const remoteConfig = migrateWorkspaceSettings(data.settings);
        const remoteRev = Number(data.revision) || 1;
        const remoteUpdatedAt = data.updatedAt || null;

        setSavedSnapshot(remoteConfig);
        setSavedRevision(remoteRev);
        setLastSavedAt(remoteUpdatedAt);

        if (!hasLocalChanges) {
          // Case B / D: Load latest account settings cleanly
          onApplySettings(remoteConfig);
          writeLocalWorkspaceSettings(userId, {
            config: remoteConfig,
            dirty: false,
            syncedRevision: remoteRev,
            lastSavedAt: remoteUpdatedAt,
          });
        } else {
          // Case C / E: Preserve unsaved local changes
          const localSyncedRev = localRecord?.syncedRevision ?? 0;
          const differsFromRemote = !areWorkspaceSettingsEqual(currentSettingsRef.current, remoteConfig);
          if (differsFromRemote && remoteRev > localSyncedRev) {
            setRemoteUpdatePending({
              settings: remoteConfig,
              revision: remoteRev,
              updatedAt: remoteUpdatedAt,
            });
          }
        }
        setInitialized(true);
      } catch {
        if (!active) return;
        setSyncError("Could not reach account settings.");
        setInitialized(true);
      }
    }

    loadFromAccount();
    return () => {
      active = false;
    };
    // Run once after initial workspace hydration for the active userId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, userId]);

  // Automatic debounced local persistence on every valid setting change
  useEffect(() => {
    if (!initialized || !userId) return;
    if (!currentValidation.valid || !currentValidation.value) return;

    const timer = window.setTimeout(() => {
      const ok = writeLocalWorkspaceSettings(userId, {
        config: currentValidation.value,
        dirty: localDirtyRef.current,
        syncedRevision: savedRevisionRef.current || null,
        lastSavedAt: lastSavedAtRef.current,
      });
      localStorageOkRef.current = ok;
    }, 180);

    return () => window.clearTimeout(timer);
  }, [initialized, userId, currentSettings, currentValidation]);

  // Revalidate on window focus (throttled) and listen for cross-tab updates
  useEffect(() => {
    if (!initialized || !userId || typeof window === "undefined") return;

    async function revalidateOnFocus() {
      if (Date.now() - lastFetchAtRef.current < FOCUS_REVALIDATE_THROTTLE_MS) return;
      if (!window.navigator.onLine) return;
      lastFetchAtRef.current = Date.now();
      try {
        const res = await fetch("/api/workspace/settings", { method: "GET", cache: "no-store" });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok || !json.data?.exists || !json.data?.settings) return;

        const remoteConfig = migrateWorkspaceSettings(json.data.settings);
        const remoteRev = Number(json.data.revision) || 1;
        const remoteUpdatedAt = json.data.updatedAt || null;

        if (remoteRev <= savedRevisionRef.current) return;

        setSavedSnapshot(remoteConfig);
        setSavedRevision(remoteRev);
        setLastSavedAt(remoteUpdatedAt);

        if (!localDirtyRef.current) {
          onApplySettings(remoteConfig);
          writeLocalWorkspaceSettings(userId, {
            config: remoteConfig,
            dirty: false,
            syncedRevision: remoteRev,
            lastSavedAt: remoteUpdatedAt,
          });
        } else if (!areWorkspaceSettingsEqual(currentSettingsRef.current, remoteConfig)) {
          setRemoteUpdatePending({
            settings: remoteConfig,
            revision: remoteRev,
            updatedAt: remoteUpdatedAt,
          });
        }
      } catch {
        // Silent background revalidation failure
      }
    }

    const storageKey = getWorkspaceSettingsStorageKey(userId);
    function handleStorage(event) {
      if (event.key !== storageKey || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (!parsed || parsed.userId !== userId) return;
        if (!localDirtyRef.current && parsed.config && !parsed.dirty) {
          const next = migrateWorkspaceSettings(parsed.config);
          onApplySettings(next);
          if (Number.isInteger(parsed.syncedRevision)) setSavedRevision(parsed.syncedRevision);
          if (parsed.lastSavedAt) setLastSavedAt(parsed.lastSavedAt);
        }
      } catch {
        // Ignore malformed storage events
      }
    }

    let channel = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(WORKSPACE_SETTINGS_CHANNEL);
        channel.onmessage = (event) => {
          const msg = event.data;
          if (!msg || msg.userId !== userId || msg.type !== "SAVED") return;
          const remoteConfig = migrateWorkspaceSettings(msg.settings);
          setSavedSnapshot(remoteConfig);
          setSavedRevision(msg.revision || savedRevisionRef.current);
          setLastSavedAt(msg.updatedAt || null);
          if (!localDirtyRef.current) {
            onApplySettings(remoteConfig);
          } else if (!areWorkspaceSettingsEqual(currentSettingsRef.current, remoteConfig)) {
            setRemoteUpdatePending({
              settings: remoteConfig,
              revision: msg.revision,
              updatedAt: msg.updatedAt,
            });
          }
        };
      }
    } catch {
      channel = null;
    }

    window.addEventListener("focus", revalidateOnFocus);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", revalidateOnFocus);
      window.removeEventListener("storage", handleStorage);
      channel?.close?.();
    };
  }, [initialized, userId, onApplySettings]);

  const saveSettings = useCallback(
    async ({ forceOverwrite = false } = {}) => {
      if (isSaving || !userId) return;

      const snapshotToSave = cloneWorkspaceSettings(currentSettingsRef.current);
      const validation = validateWorkspaceSettingsPayload(snapshotToSave, { strict: true });
      if (!validation.valid || !validation.value) {
        setSyncError(validation.errors[0] || "Invalid settings configuration.");
        showMessage(validation.errors[0] || "Please fix invalid settings before saving.", "error");
        return;
      }

      setIsSaving(true);
      setSyncError("");

      try {
        const res = await fetch("/api/workspace/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            settings: validation.value,
            expectedRevision: savedRevisionRef.current,
            forceOverwrite,
          }),
        });
        const json = await res.json().catch(() => null);

        if (res.status === 409) {
          setIsSaving(false);
          setConflictModal({
            latest: json?.error?.details?.latest || null,
          });
          return;
        }

        if (!res.ok || !json?.ok || !json?.data) {
          throw new Error(json?.error?.message || "Could not save settings.");
        }

        const savedConfig = migrateWorkspaceSettings(json.data.settings);
        const newRevision = Number(json.data.revision) || 1;
        const newUpdatedAt = json.data.updatedAt || new Date().toISOString();

        setSavedSnapshot(savedConfig);
        setSavedRevision(newRevision);
        setLastSavedAt(newUpdatedAt);
        setRemoteUpdatePending(null);
        setConflictModal(null);

        const modifiedWhileSaving = !areWorkspaceSettingsEqual(currentSettingsRef.current, savedConfig);
        writeLocalWorkspaceSettings(userId, {
          config: modifiedWhileSaving ? currentSettingsRef.current : savedConfig,
          dirty: modifiedWhileSaving,
          syncedRevision: newRevision,
          lastSavedAt: newUpdatedAt,
        });

        broadcastWorkspaceSettingsUpdate(userId, {
          type: "SAVED",
          settings: savedConfig,
          revision: newRevision,
          updatedAt: newUpdatedAt,
        });

        setIsSaving(false);
        setJustSaved(!modifiedWhileSaving);
        if (justSavedTimerRef.current) window.clearTimeout(justSavedTimerRef.current);
        justSavedTimerRef.current = window.setTimeout(() => setJustSaved(false), 3200);

        showMessage(
          "Settings saved to your account. Your preferences are available across your devices.",
          "success",
        );
      } catch {
        setIsSaving(false);
        setSyncError("Unable to save settings.");
        showMessage(
          localStorageOkRef.current
            ? "Couldn't save settings. Your local changes are safe."
            : "Couldn't save settings.",
          "error",
        );
      }
    },
    [isSaving, userId, showMessage],
  );

  const performRestoreSaved = useCallback(async () => {
    if (!userId) return;
    setConfirmAction(null);
    setSyncError("");

    try {
      const res = await fetch("/api/workspace/settings", { method: "GET", cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok && json.data?.exists && json.data?.settings) {
        const remoteConfig = migrateWorkspaceSettings(json.data.settings);
        const remoteRev = Number(json.data.revision) || 1;
        const remoteUpdatedAt = json.data.updatedAt || null;
        setSavedSnapshot(remoteConfig);
        setSavedRevision(remoteRev);
        setLastSavedAt(remoteUpdatedAt);
        setRemoteUpdatePending(null);
        setConflictModal(null);
        onApplySettings(remoteConfig);
        writeLocalWorkspaceSettings(userId, {
          config: remoteConfig,
          dirty: false,
          syncedRevision: remoteRev,
          lastSavedAt: remoteUpdatedAt,
        });
        showMessage("Restored your last saved account settings.", "info");
        return;
      }
    } catch {
      // Fall back to cached savedSnapshot if offline
    }

    if (savedSnapshotRef.current) {
      const fallback = cloneWorkspaceSettings(savedSnapshotRef.current);
      setRemoteUpdatePending(null);
      setConflictModal(null);
      onApplySettings(fallback);
      writeLocalWorkspaceSettings(userId, {
        config: fallback,
        dirty: false,
        syncedRevision: savedRevisionRef.current || null,
        lastSavedAt: lastSavedAtRef.current,
      });
      showMessage("Restored your last saved account settings.", "info");
    }
  }, [userId, onApplySettings, showMessage]);

  const requestRestoreSaved = useCallback(() => {
    if (!hasSavedSettings || isSaving) return;
    if (isDirty) {
      setConfirmAction("restore");
    } else {
      performRestoreSaved();
    }
  }, [hasSavedSettings, isSaving, isDirty, performRestoreSaved]);

  const performResetToDefaults = useCallback(() => {
    setConfirmAction(null);
    setSyncError("");
    const defaults = cloneWorkspaceSettings(FACTORY_WORKSPACE_SETTINGS);
    onApplySettings(defaults);
    if (userId) {
      const dirtyVsSaved = savedSnapshotRef.current
        ? !areWorkspaceSettingsEqual(defaults, savedSnapshotRef.current)
        : false;
      writeLocalWorkspaceSettings(userId, {
        config: defaults,
        dirty: dirtyVsSaved,
        syncedRevision: savedRevisionRef.current || null,
        lastSavedAt: lastSavedAtRef.current,
      });
    }
    showMessage("Restored DottNest factory default settings locally.", "info");
  }, [userId, onApplySettings, showMessage]);

  const requestResetToDefaults = useCallback(() => {
    if (isSaving) return;
    if (isDirty || hasSavedSettings) {
      setConfirmAction("reset");
    } else {
      performResetToDefaults();
    }
  }, [isSaving, isDirty, hasSavedSettings, performResetToDefaults]);

  const keepLocalChanges = useCallback(() => {
    setRemoteUpdatePending(null);
  }, []);

  const loadRemoteUpdate = useCallback(() => {
    if (!remoteUpdatePending?.settings) return;
    const remoteConfig = migrateWorkspaceSettings(remoteUpdatePending.settings);
    const remoteRev = Number(remoteUpdatePending.revision) || savedRevisionRef.current;
    const remoteUpdatedAt = remoteUpdatePending.updatedAt || lastSavedAtRef.current;
    setSavedSnapshot(remoteConfig);
    setSavedRevision(remoteRev);
    setLastSavedAt(remoteUpdatedAt);
    setRemoteUpdatePending(null);
    onApplySettings(remoteConfig);
    if (userId) {
      writeLocalWorkspaceSettings(userId, {
        config: remoteConfig,
        dirty: false,
        syncedRevision: remoteRev,
        lastSavedAt: remoteUpdatedAt,
      });
    }
    showMessage("Loaded latest account settings.", "info");
  }, [remoteUpdatePending, userId, onApplySettings, showMessage]);

  const statusKey = useMemo(() => {
    if (isSaving) return "saving";
    if (isOffline) return "offline";
    if (syncError) return "error";
    if (remoteUpdatePending) return "updated_elsewhere";
    if (justSaved && !isDirty) return "just_saved";
    if (hasSavedSettings && !isDirty) return "saved";
    if (isDirty) return "local";
    return "default";
  }, [isSaving, isOffline, syncError, remoteUpdatePending, justSaved, isDirty, hasSavedSettings]);

  const canSave = Boolean(
    userId &&
      !isSaving &&
      currentValidation.valid &&
      (hasSavedSettings ? isDirty : true),
  );

  return {
    initialized,
    statusKey,
    isSaving,
    isDirty,
    hasSavedSettings,
    isUsingDefaults,
    canSave,
    lastSavedAt,
    syncError,
    remoteUpdatePending,
    conflictModal,
    confirmAction,
    setConfirmAction,
    setConflictModal,
    saveSettings,
    requestRestoreSaved,
    performRestoreSaved,
    requestResetToDefaults,
    performResetToDefaults,
    keepLocalChanges,
    loadRemoteUpdate,
  };
}
