import styles from "./PageHeader.module.css";

/** Título de cada pantalla del panel, con una línea de explicación en lenguaje simple. */
export default function PageHeader({ title, text }: { title: string; text?: string }) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {text && <p className={styles.text}>{text}</p>}
    </header>
  );
}
