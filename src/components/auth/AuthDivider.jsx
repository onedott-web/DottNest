import styles from "./AuthForm.module.css";

export default function AuthDivider({ label }) {
  return <div className={styles.divider}>{label}</div>;
}
