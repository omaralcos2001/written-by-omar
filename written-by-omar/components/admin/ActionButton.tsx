"use client";
import { useState, useTransition } from "react";

type Props = {
  action: () => Promise<void>;
  children: React.ReactNode;
  className?: string;
  label?: string;
  disabled?: boolean;
  confirm?: string;
  typeToConfirm?: string;
};

export function ActionButton({ action, children, className, label, disabled, confirm, typeToConfirm }: Props) {
  const [busy, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");

  function run() {
    if (confirm && !window.confirm(confirm)) return;
    setError("");
    start(async () => {
      try {
        await action();
      } catch (e) {
        if (String((e as { digest?: string })?.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError("That didn't work. Check your connection and try again.");
      }
    });
  }

  if (typeToConfirm && asking) {
    return (
      <div className="form">
        <label>
          Type “{typeToConfirm}” to confirm
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
        </label>
        <div className="row">
          <button className={className} disabled={busy || typed.trim() !== typeToConfirm} onClick={run}>{children}</button>
          <button className="button quiet" onClick={() => { setAsking(false); setTyped(""); }}>Keep it</button>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
      </div>
    );
  }
  return (
    <>
      <button type="button" className={className} aria-label={label} title={label} disabled={disabled || busy}
        onClick={typeToConfirm ? () => setAsking(true) : run}>
        {children}
      </button>
      {error && <span role="alert" className="error">{error}</span>}
    </>
  );
}
