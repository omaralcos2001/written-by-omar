"use client";
import { useActionState } from "react";
import { changePassword } from "@/app/admin/actions";

export function PasswordForm() {
  const [state, action, busy] = useActionState(changePassword, null);
  return (
    <form action={action} className="form">
      <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} required />
        <small>At least 12 characters.</small></label>
      <label>New password again<input name="again" type="password" autoComplete="new-password" minLength={12} required /></label>
      <FormMessage state={state} />
      <button className="button" disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
    </form>
  );
}

export function FormMessage({ state }: { state: { error?: string; ok?: string } | null }) {
  if (state?.error) return <p role="alert" className="error">{state.error}</p>;
  if (state?.ok) return <p role="status" className="ok">{state.ok}</p>;
  return null;
}
