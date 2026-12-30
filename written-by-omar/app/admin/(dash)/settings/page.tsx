import { ImagePicker } from "@/components/admin/ImagePicker";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { imageUrl } from "@/lib/env";
import { requireAdmin } from "@/lib/supabase-server";
import type { Settings } from "@/lib/types";
import { setPhoto } from "../../actions";

export default async function SettingsPage() {
  const { db } = await requireAdmin();
  const { data, error } = await db.from("settings").select("*").single();
  if (error) throw new Error(error.message);
  const settings = data as Settings;
  return (
    <>
      <h1>Home and About</h1>
      <SettingsForm settings={settings} />
      <section>
        <h2>Your photo</h2>
        <ImagePicker
          current={settings.photo_path && imageUrl(settings.photo_path)}
          folder="site"
          save={setPhoto}
          name="photo"
          hint="Shown on your About page. Optional."
        />
      </section>
    </>
  );
}
