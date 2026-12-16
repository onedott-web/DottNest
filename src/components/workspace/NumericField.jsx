"use client";

import { useState } from "react";

/**
 * Controlled numeric input that allows clearing the field completely while editing,
 * and restores the previous valid number on blur if left empty or invalid.
 */
export default function NumericField({
  value,
  onCommit,
  min = -Infinity,
  max = Infinity,
  step = "any",
  className = "",
  style = undefined,
  placeholder = "",
  ariaLabel = undefined,
  onKeyDown = undefined,
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");

  const displayText = value === "" || value === null || value === undefined ? "" : String(value);

  const commitDraft = (raw) => {
    const trimmed = String(raw).trim();
    if (trimmed === "") {
      // Empty on blur: revert to previous value
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    onCommit(clamped);
  };

  return (
    <input
      type="number"
      min={Number.isFinite(min) ? min : undefined}
      max={Number.isFinite(max) ? max : undefined}
      step={step}
      className={className}
      style={style}
      placeholder={placeholder}
      aria-label={ariaLabel}
      value={focused ? draft : displayText}
      onFocus={(e) => {
        setFocused(true);
        setDraft(displayText);
        e.target.select();
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        // Live-update only when non-empty valid number (so clearing stays empty!)
        if (next.trim() !== "") {
          const parsed = Number(next);
          if (Number.isFinite(parsed) && parsed >= min) {
            onCommit(Math.min(max, parsed));
          }
        }
      }}
      onBlur={() => {
        commitDraft(draft);
        setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          commitDraft(draft);
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          setDraft(displayText);
          setFocused(false);
        }
        onKeyDown?.(e);
      }}
    />
  );
}
