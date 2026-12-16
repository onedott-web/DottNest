"use client";

import { Circle, CircleCheck } from "lucide-react";
import { getPasswordRules } from "@/lib/auth/password";
import styles from "./AuthForm.module.css";

export default function PasswordRequirements({ password = "", id = "password-requirements" }) {
  const rules = getPasswordRules(password);
  const items = [
    { key: "minLength", label: "At least 6 characters", met: rules.minLength },
    { key: "startsWithCapital", label: "Starts with a capital letter", met: rules.startsWithCapital },
    { key: "hasNumber", label: "Contains at least one number", met: rules.hasNumber },
  ];

  return (
    <ul id={id} className={styles.reqList} aria-live="polite">
      {items.map((item) => (
        <li key={item.key} className={`${styles.reqItem} ${item.met ? styles.reqMet : ""}`}>
          {item.met ? (
            <CircleCheck size={15} className={styles.reqIcon} aria-hidden="true" />
          ) : (
            <Circle size={15} className={styles.reqIcon} aria-hidden="true" />
          )}
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
