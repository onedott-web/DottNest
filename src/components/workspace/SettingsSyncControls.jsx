"use client";

import {
  AlertCircle,
  CheckCircle2,
  CloudCheck,
  CloudOff,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
} from "lucide-react";
import { formatRelativeTime } from "@/features/settings/useWorkspaceSettingsSync";

function getStatusMeta(statusKey, lastSavedAt, syncError) {
  switch (statusKey) {
    case "saving":
      return {
        tone: "saving",
        Icon: Loader2,
        spin: true,
        label: "Saving settings…",
        detail: "Syncing with your account",
      };
    case "just_saved":
      return {
        tone: "saved",
        Icon: CheckCircle2,
        spin: false,
        label: "Settings saved",
        detail: lastSavedAt ? `Last saved ${formatRelativeTime(lastSavedAt)}` : "Synced to account",
      };
    case "saved":
      return {
        tone: "saved",
        Icon: CloudCheck,
        spin: false,
        label: "Saved to account",
        detail: lastSavedAt ? `Last saved ${formatRelativeTime(lastSavedAt)}` : "Synced across devices",
      };
    case "local":
      return {
        tone: "local",
        Icon: Save,
        spin: false,
        label: "Local changes",
        detail: "Save to sync across devices",
      };
    case "updated_elsewhere":
      return {
        tone: "local",
        Icon: RefreshCw,
        spin: false,
        label: "Updated on another device",
        detail: "Review remote changes above",
      };
    case "offline":
      return {
        tone: "muted",
        Icon: CloudOff,
        spin: false,
        label: "Offline",
        detail: "Changes stay saved locally",
      };
    case "error":
      return {
        tone: "error",
        Icon: AlertCircle,
        spin: false,
        label: "Unable to save",
        detail: syncError || "Local changes are kept on this device",
      };
    case "default":
    default:
      return {
        tone: "muted",
        Icon: CloudCheck,
        spin: false,
        label: "Using default settings",
        detail: "Save your preferences to your account",
      };
  }
}

export function SettingsSyncControls({ sync }) {
  const {
    statusKey,
    isSaving,
    hasSavedSettings,
    isUsingDefaults,
    canSave,
    lastSavedAt,
    syncError,
    remoteUpdatePending,
    saveSettings,
    requestRestoreSaved,
    requestResetToDefaults,
    loadRemoteUpdate,
    keepLocalChanges,
  } = sync;

  const status = getStatusMeta(statusKey, lastSavedAt, syncError);
  const StatusIcon = status.Icon;

  return (
    <div className="phase2-settings-sync">
      {remoteUpdatePending && (
        <div className="phase2-sync-remote-banner" role="status">
          <div className="phase2-sync-remote-copy">
            <strong>Your account settings were updated on another device.</strong>
          </div>
          <div className="phase2-sync-remote-actions">
            <button
              type="button"
              className="phase2-button phase2-quiet phase2-sync-mini-btn"
              onClick={loadRemoteUpdate}
            >
              Load saved settings
            </button>
            <button
              type="button"
              className="phase2-button phase2-quiet phase2-sync-mini-btn"
              onClick={keepLocalChanges}
            >
              Keep local changes
            </button>
          </div>
        </div>
      )}

      <div className={`phase2-sync-status is-${status.tone}`} aria-live="polite">
        <StatusIcon
          size={15}
          className={status.spin ? "phase2-spin" : undefined}
          aria-hidden="true"
        />
        <div className="phase2-sync-status-text">
          <strong>{status.label}</strong>
          <span>{status.detail}</span>
        </div>
        {statusKey === "error" && (
          <button
            type="button"
            className="phase2-sync-retry"
            onClick={() => saveSettings()}
            disabled={isSaving}
          >
            Retry
          </button>
        )}
      </div>

      <button
        type="button"
        className="phase2-button phase2-primary phase2-sync-save-btn"
        onClick={() => saveSettings()}
        disabled={!canSave}
      >
        {isSaving ? (
          <>
            <Loader2 size={15} className="phase2-spin" aria-hidden="true" />
            <span>Saving settings…</span>
          </>
        ) : (
          <>
            <Save size={15} aria-hidden="true" />
            <span>Save settings</span>
          </>
        )}
      </button>

      <div className="phase2-sync-secondary-row">
        <button
          type="button"
          className="phase2-button phase2-quiet phase2-sync-restore-btn"
          onClick={requestRestoreSaved}
          disabled={!hasSavedSettings || isSaving}
          title={hasSavedSettings ? "Replace local changes with your last saved account settings" : "No saved account settings yet"}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Restore saved settings</span>
        </button>
        <button
          type="button"
          className="phase2-sync-reset-btn"
          onClick={requestResetToDefaults}
          disabled={isSaving || isUsingDefaults}
          title="Restore DottNest factory defaults on this device"
        >
          <RefreshCw size={12} aria-hidden="true" />
          <span>Reset to defaults</span>
        </button>
      </div>
    </div>
  );
}

export function SettingsSyncModals({ sync }) {
  const {
    confirmAction,
    setConfirmAction,
    conflictModal,
    setConflictModal,
    performRestoreSaved,
    performResetToDefaults,
    saveSettings,
    isSaving,
  } = sync;

  if (!confirmAction && !conflictModal) return null;

  return (
    <div className="phase2-modal-backdrop" role="dialog" aria-modal="true">
      <div className="phase2-modal phase2-sync-modal">
        {confirmAction === "restore" && (
          <>
            <div className="phase2-modal-head">
              <h3>Restore saved settings?</h3>
            </div>
            <p className="phase2-sync-modal-desc">
              Your current local changes will be replaced with your last saved account settings.
            </p>
            <div className="phase2-sync-modal-actions">
              <button
                type="button"
                className="phase2-button phase2-quiet"
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="phase2-button phase2-primary"
                onClick={performRestoreSaved}
              >
                Restore settings
              </button>
            </div>
          </>
        )}

        {confirmAction === "reset" && (
          <>
            <div className="phase2-modal-head">
              <h3>Reset to defaults?</h3>
            </div>
            <p className="phase2-sync-modal-desc">
              This will restore DottNest&apos;s default settings on this device. Your saved account
              settings will remain unchanged.
            </p>
            <div className="phase2-sync-modal-actions">
              <button
                type="button"
                className="phase2-button phase2-quiet"
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="phase2-button phase2-primary"
                onClick={performResetToDefaults}
              >
                Reset to defaults
              </button>
            </div>
          </>
        )}

        {conflictModal && (
          <>
            <div className="phase2-modal-head">
              <h3>Settings updated elsewhere</h3>
            </div>
            <p className="phase2-sync-modal-desc">
              Your saved settings have changed on another device.
            </p>
            <div className="phase2-sync-modal-actions is-stacked">
              <button
                type="button"
                className="phase2-button phase2-primary"
                onClick={performRestoreSaved}
                disabled={isSaving}
              >
                Load latest settings
              </button>
              <button
                type="button"
                className="phase2-button phase2-quiet"
                onClick={() => setConflictModal(null)}
                disabled={isSaving}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="phase2-button phase2-quiet"
                onClick={() => saveSettings({ forceOverwrite: true })}
                disabled={isSaving}
              >
                Overwrite saved settings
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
