"use client";

import { useState } from "react";
import styles from "./CopyButton.module.css";

/** Copies text to the clipboard. `label` tells screen readers what is being copied. */
export default function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button type="button" className={styles.copy} onClick={copy} aria-label={label}>
      {copied ? "Copied ✓" : "Copy"}
    </button>
  );
}
