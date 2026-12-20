import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { safeNextPath } from "@/lib/auth/redirect";
import { getAuthUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Connexion" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getAuthUser()) redirect(next);

  return (
    <AuthShell eyebrow="Cercle privé" title="Bienvenue sur Noor." intro="Connectez-vous pour suivre votre tilawa et votre hifz avec vos amies.">
      <LoginForm next={next} initialError={params.error === "lien" ? "Ce lien de confirmation est invalide ou a expiré. Reconnectez-vous, ou recréez votre compte." : undefined} />
    </AuthShell>
  );
}
