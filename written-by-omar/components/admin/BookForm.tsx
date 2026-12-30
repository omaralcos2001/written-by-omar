"use client";
import { useActionState } from "react";
import { keep } from "./keep";
import { saveBook } from "@/app/admin/actions";
import { COLORS } from "@/lib/format";
import type { Book } from "@/lib/types";
import { FormMessage } from "./PasswordForm";

export function BookForm({ book }: { book: Book }) {
  const [state, action, busy] = useActionState(saveBook.bind(null, book.id), null);
  // The key resets the fields to what was stored after each save.
  return (
    <form onSubmit={keep(action)} className="form" key={book.updated_at}>
      <label>Title<input name="title" defaultValue={book.title} required maxLength={200} /></label>
      <label>Subtitle<input name="subtitle" defaultValue={book.subtitle} maxLength={300} /></label>
      <label>Description<textarea name="description" defaultValue={book.description} rows={7} />
        <small>Shown on the book’s page and in search results. Leave a blank line between paragraphs.</small></label>
      <label>Genre<input name="genre" defaultValue={book.genre} maxLength={60} /></label>
      <label>Status
        <select name="status" defaultValue={book.status}>
          <option value="ongoing">Still being written</option>
          <option value="complete">Complete</option>
        </select></label>
      <fieldset>
        <legend>Spine colour</legend>
        <div className="swatches">
          {Object.entries(COLORS).map(([key, c]) => (
            <label key={key} title={c.label}>
              <input type="radio" name="color" value={key} defaultChecked={key === book.color} />
              <span style={{ background: c.bg }} />
              <span className="visually-hidden">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>Web address<span className="prefix"><span>/book/</span><input name="slug" defaultValue={book.slug} required maxLength={80} /></span>
        <small>{book.published ? "Changing this breaks links people have already shared." : "Used in links to the book and its chapters."}</small></label>
      <FormMessage state={state} />
      <button className="button" disabled={busy}>{busy ? "Saving…" : "Save book"}</button>
    </form>
  );
}
