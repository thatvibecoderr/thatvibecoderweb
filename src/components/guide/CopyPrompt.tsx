import CopyButton from "./CopyButton";
import styles from "./CopyPrompt.module.css";

/** A prompt in a box with a Copy button, so people can paste it straight into Claude. */
export default function CopyPrompt({ text }: { text: string }) {
  return (
    <div className={styles.prompt}>
      <code className={styles.text}>{text}</code>
      <CopyButton text={text} label={`Copy prompt: ${text}`} />
    </div>
  );
}
