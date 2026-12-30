"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/lib/upload";

type Props = {
  current: string | null;
  folder: string;
  name: string;
  hint: string;
  save: (path: string | null) => Promise<void>;
};

export function ImagePicker({ current, folder, name, hint, save }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The image didn't save. Try again.");
    }
    setBusy(false);
  }

  return (
    <div className="picker">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {current && <img src={current} alt={`Current ${name}`} />}
      <div>
        <p className="muted">{hint}</p>
        <div className="row">
          <label className={busy ? "button quiet busy" : "button quiet"}>
            {busy ? "Uploading…" : current ? `Replace ${name}` : `Upload ${name}`}
            <input
              type="file"
              className="visually-hidden"
              accept="image/*"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) run(async () => save((await uploadImage(file, folder)).path));
              }}
            />
          </label>
          {current && !busy && (
            <button type="button" className="link" onClick={() => confirm(`Remove this ${name}?`) && run(() => save(null))}>
              Remove {name}
            </button>
          )}
        </div>
        {error && <p role="alert" className="error">{error}</p>}
      </div>
    </div>
  );
}
