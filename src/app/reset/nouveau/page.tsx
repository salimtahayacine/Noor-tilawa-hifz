import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { NewPasswordForm } from "@/components/password-forms";
import { getAuthUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Nouveau mot de passe" };
export const dynamic = "force-dynamic";

export default async function NewPasswordPage() {
  // On n'arrive ici qu'avec la session créée par le lien de récupération.
  if (!(await getAuthUser())) redirect("/login?error=lien");
  return (
    <AuthShell eyebrow="Accès au compte" title="Nouveau mot de passe." intro="Choisissez un mot de passe d’au moins 8 caractères.">
      <NewPasswordForm />
    </AuthShell>
  );
}
