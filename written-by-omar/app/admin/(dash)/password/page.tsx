import { PasswordForm } from "@/components/admin/PasswordForm";
import { requireAdmin } from "@/lib/supabase-server";

export default async function PasswordPage() {
  await requireAdmin();
  return (
    <>
      <h1>Change your password</h1>
      <PasswordForm />
    </>
  );
}
