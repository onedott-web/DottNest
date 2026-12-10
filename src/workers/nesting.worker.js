import { runNestingSearch } from "../features/nesting/engine.js";

let activeJobId = null;
let stopRequested = false;
let cancelled = false;

self.onmessage = (event) => {
  const { type, jobId, inputRevision, parts, sheet, settings } = event.data || {};

  if (type === "stopKeepBest") {
    if (jobId === activeJobId) stopRequested = true;
    return;
  }

  if (type === "cancelRestore") {
    if (jobId === activeJobId) {
      stopRequested = true;
      cancelled = true;
    }
    return;
  }

  if (type === "start") {
    activeJobId = jobId;
    stopRequested = false;
    cancelled = false;
    let lastProgressAt = 0;

    try {
      const result = runNestingSearch(parts, sheet, settings, {
        shouldStop: () => stopRequested || jobId !== activeJobId,
        onProgress: (info) => {
          const now = Date.now();
          if (now - lastProgressAt >= 120) {
            lastProgressAt = now;
            self.postMessage({ type: "progress", jobId, inputRevision, ...info });
          }
        },
        onBest: (bestLayout) => {
          self.postMessage({
            type: "best",
            jobId,
            inputRevision,
            placements: bestLayout.placements,
            unplaced: bestLayout.unplaced,
            usedSheets: bestLayout.usedSheets,
            score: bestLayout.score,
          });
        },
      });

      if (cancelled) {
        self.postMessage({ type: "cancelled", jobId, inputRevision });
      } else {
        self.postMessage({ type: "done", jobId, inputRevision, result });
      }
    } catch (error) {
      self.postMessage({
        type: "error",
        jobId,
        inputRevision,
        message: error instanceof Error ? error.message : "Nesting worker failed.",
      });
    } finally {
      if (activeJobId === jobId) activeJobId = null;
    }
  }
};
