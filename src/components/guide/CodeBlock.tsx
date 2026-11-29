import CopyButton from "./CopyButton";
import styles from "./CodeBlock.module.css";

/** A script or command with its name on top and a Copy button. Long ones scroll inside the box. */
export default function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className={styles.block}>
      <div className={styles.bar}>
        <span className={styles.label}>{label}</span>
        <CopyButton text={code} label={`Copy ${label}`} />
      </div>
      <pre className={styles.code} tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
