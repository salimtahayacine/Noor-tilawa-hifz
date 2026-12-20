import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { WorkspaceProvider } from "@/components/workspace-provider";
import { findActorByUserId } from "@/lib/auth/actor";
import { getAuthUser } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * Tout ce qui est dans (app) exige un compte ET d'appartenir au cercle.
 * Cette vérification serveur ne dépend pas du proxy : sans elle, aucune donnée n'est même chargée.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  const actor = await findActorByUserId(user.id);
  if (!actor) redirect("/rejoindre");

  const data = await getDashboardData(actor);
  return (
    <WorkspaceProvider initialData={data}>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}
