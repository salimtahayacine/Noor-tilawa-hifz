import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { JoinForm } from "@/components/join-form";
import { SignOutButton } from "@/components/sign-out-button";
import { db } from "@/db";
import { members } from "@/db/schema";
import { findActorByUserId } from "@/lib/auth/actor";
import { getAuthUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Rejoindre le cercle" };
export const dynamic = "force-dynamic";

export default async function JoinPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/rejoindre");
  if (await findActorByUserId(user.id)) redirect("/");

  const [owner] = await db.select({ id: members.id }).from(members).where(eq(members.role, "owner")).limit(1);
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const canCreate = !owner && Boolean(ownerEmail) && user.email === ownerEmail;
  const closed = !owner && !canCreate;

  return (
    <AuthShell
      eyebrow={canCreate ? "Première étape" : "Dernière étape"}
      title={canCreate ? "Créez votre cercle." : closed ? "Cercle pas encore ouvert." : "Rejoignez le cercle."}
      intro={
        closed
          ? "Le propriétaire doit d’abord créer le cercle. Revenez un peu plus tard."
          : canCreate
            ? "Vous serez le propriétaire : vous réglerez les objectifs et inviterez vos amies avec un code."
            : "Entrez votre prénom et le code d’invitation reçu du propriétaire."
      }
    >
      {closed ? null : <JoinForm mode={canCreate ? "owner" : "invite"} />}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-5 text-[11px] text-white/35">
        <span className="min-w-0 truncate">Connexion avec {user.email ?? "votre compte"}</span>
        <SignOutButton className="shrink-0 rounded-lg px-2 py-1.5 text-[11px] text-white/55 underline-offset-2 hover:bg-white/10 hover:text-white" label="Changer de compte" />
      </div>
    </AuthShell>
  );
}
