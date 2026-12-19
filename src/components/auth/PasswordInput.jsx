"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./AuthForm.module.css";

export default function PasswordInput({
  id,
  label,
  value,
  onChange,
  onBlur = undefined,
  placeholder = "",
  autoComplete = "current-password",
  required = false,
  disabled = false,
  error = "",
  success = "",
  rightLabel = null,
  describedBy = undefined,
}) {
  const [visible, setVisible] = useState(false);
  const errorId = error ? `${id}-error` : undefined;
  const successId = !error && success ? `${id}-success` : undefined;
  const ariaDescribedBy = [describedBy, errorId, successId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {rightLabel}
      </div>
      <div className={styles.inputWrap}>
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={ariaDescribedBy}
          className={`${styles.input} ${styles.inputPassword} ${error ? styles.inputError : ""}`}
        />
        <button
          type="button"
          className={styles.eyeBtn}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          disabled={disabled}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error ? (
        <span id={errorId} className={styles.fieldError} role="alert">
          {error}
        </span>
      ) : null}
      {!error && success ? (
        <span id={successId} className={styles.fieldSuccess}>
          {success}
        </span>
      ) : null}
    </div>
  );
}
