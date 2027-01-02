import { ResumeView } from "@/components/ResumeView";
import { readResume } from "@/lib/resume";
import { requireAdmin } from "@/lib/supabase-server";

export default async function PreviewResume() {
  const { db } = await requireAdmin();
  const { data } = await db.from("resume").select("content").single();
  return <ResumeView resume={readResume(data?.content)} back={{ href: "/admin/resume", label: "Back to editing" }} />;
}
