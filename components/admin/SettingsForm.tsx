"use client";
import { useActionState, useState } from "react";
import { keep } from "./keep";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";
import { FormMessage } from "./PasswordForm";
import { RichText } from "./RichText";

export function SettingsForm({ settings }: { settings: Settings }) {
  const [about, setAbout] = useState(settings.about_html);
  const [state, action, busy] = useActionState(saveSettings, null);
  return (
    <form onSubmit={keep(action)} className="form wide" key={JSON.stringify(settings)}>
      <label>Line under your name<input name="tagline" defaultValue={settings.tagline} maxLength={160} /></label>
      <div className="field">
        <span id="about-label">About you</span>
        <RichText html={settings.about_html} onChange={setAbout} folder="site" labelledBy="about-label" />
      </div>
      <input type="hidden" name="about" value={about} />
      <label>Public email address<input name="email" type="email" defaultValue={settings.email} />
        <small>Anyone can see this. Leave it empty to hide it.</small></label>
      <fieldset>
        <legend>Links in the footer</legend>
        {[0, 1, 2, 3].map((i) => (
          <div className="link-row" key={i}>
            <input name={`label${i}`} aria-label={`Link ${i + 1} name`} placeholder="Name" defaultValue={settings.links[i]?.label} maxLength={40} />
            <input name={`url${i}`} aria-label={`Link ${i + 1} address`} placeholder="https://" type="url" defaultValue={settings.links[i]?.url} />
          </div>
        ))}
      </fieldset>
      <FormMessage state={state} />
      <button className="button" disabled={busy}>{busy ? "Saving…" : "Save home page"}</button>
    </form>
  );
}
