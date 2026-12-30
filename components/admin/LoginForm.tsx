"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { keep } from "./keep";
import { sendReset, signIn } from "@/app/admin/actions";

export function LoginForm() {
  const [forgot, setForgot] = useState(false);
  const [expired, setExpired] = useState(false);
  const [login, loginAction, signingIn] = useActionState(signIn, null);
  const [reset, resetAction, sending] = useActionState(sendReset, null);
  useEffect(() => setExpired(new URLSearchParams(location.search).get("link") === "expired"), []);

  return (
    <main className="login">
      <Link href="/" className="wordmark">Written by Omar</Link>
      {forgot ? (
        <form onSubmit={keep(resetAction)} className="form">
          <h1>Reset your password</h1>
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          {reset?.ok && <p role="status" className="ok">{reset.ok}</p>}
          <button className="button" disabled={sending}>{sending ? "Sending…" : "Email me a reset link"}</button>
          <button type="button" className="link" onClick={() => setForgot(false)}>Back to sign in</button>
        </form>
      ) : (
        <form onSubmit={keep(loginAction)} className="form">
          <h1>Sign in to write</h1>
          {expired && !login && <p className="error">That reset link has expired or was opened in another browser. Ask for a new one below.</p>}
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          {login?.error && <p role="alert" className="error">{login.error}</p>}
          <button className="button" disabled={signingIn}>{signingIn ? "Signing in…" : "Sign in"}</button>
          <button type="button" className="link" onClick={() => setForgot(true)}>Forgot your password?</button>
        </form>
      )}
    </main>
  );
}
