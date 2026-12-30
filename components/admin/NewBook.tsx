"use client";
import { useActionState } from "react";
import { keep } from "./keep";
import { createBook } from "@/app/admin/actions";
import { FormMessage } from "./PasswordForm";

export function NewBook() {
  const [state, action, busy] = useActionState(createBook, null);
  return (
    <form onSubmit={keep(action)} className="new-book">
      <label>Title of a new book<input name="title" required maxLength={200} /></label>
      <button className="button" disabled={busy}>{busy ? "Creating…" : "Create book"}</button>
      <FormMessage state={state} />
    </form>
  );
}
