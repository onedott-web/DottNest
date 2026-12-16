import styles from "./AuthForm.module.css";

export default function AuthFormHeader({ title, description }) {
  return (
    <div className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {description ? <p className={styles.subtitle}>{description}</p> : null}
    </div>
  );
}
