"use client";

import styles from "./AuthForm.module.css";

export default function AuthInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder = "",
  autoComplete = undefined,
  required = false,
  disabled = false,
  error = "",
  rightLabel = null,
  className = "",
  ...inputProps
}) {
  const errorId = error ? `${id}-error` : undefined;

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
          {...inputProps}
          id={id}
          name={inputProps.name || id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={errorId}
          className={`${styles.input} ${error ? styles.inputError : ""} ${className}`}
        />
      </div>
      {error ? (
        <span id={errorId} className={styles.fieldError} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
