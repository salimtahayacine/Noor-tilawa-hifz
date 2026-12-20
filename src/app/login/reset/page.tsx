import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { ResetRequestForm } from "@/components/password-forms";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ResetRequestPage() {
  return (
    <AuthShell eyebrow="Accès au compte" title="Mot de passe oublié." intro="Entrez votre adresse e-mail : nous vous envoyons un lien pour en choisir un nouveau.">
      <ResetRequestForm />
    </AuthShell>
  );
}
