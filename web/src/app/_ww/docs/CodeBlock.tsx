"use client";
// A code box with a copy button: the one place a visitor copies code from. The box is focusable so the sideways scroll works from the keyboard.
import { useEffect, useRef, useState } from "react";
import "./docs.css";

export default function CodeBlock({ code, label, language }: { code: string; label: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="ww-code" data-testid="code-block">
      <pre tabIndex={0} aria-label={label}>
        <code className={language ? `language-${language}` : undefined}>{code}</code>
      </pre>
      <button type="button" className="ww-code__copy" onClick={copy} aria-label={`Copy ${label}`} data-copied={copied ? "1" : undefined}>
        {copied ? "copied" : "copy"}
      </button>
      <span className="ww-sr" role="status">
        {copied ? "Copied to the clipboard" : ""}
      </span>
    </div>
  );
}
