import { ResumeForm } from "@/components/admin/ResumeForm";
import { readResume } from "@/lib/resume";
import { requireAdmin } from "@/lib/supabase-server";

export default async function ResumeAdmin() {
  const { db } = await requireAdmin();
  const { data, error } = await db.from("resume").select("published, content").single();
  if (error) {
    return (
      <>
        <h1>Resume</h1>
        <p className="notice">
          The resume isn’t set up in the database yet. In Supabase, open SQL Editor, paste all of
          supabase/resume.sql, and run it. Then reload this page.
        </p>
      </>
    );
  }
  return (
    <>
      <h1>Resume</h1>
      <ResumeForm initial={readResume(data.content)} published={data.published} />
    </>
  );
}
