import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";
import { asInteger, asText, jsonError, jsonOk, parseId, readJson } from "@/lib/api";
import { requireActor } from "@/lib/auth/actor";
import { canEditMember, canRemoveMember } from "@/lib/auth/policy";

/** Modifier son propre profil (prénom, objectif). Personne, pas même le propriétaire, ne modifie celui d'un autre. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  try {
    const memberId = parseId((await params).id);
    if (memberId === null) return jsonError("Participant invalide.", 400);
    if (!canEditMember(guard.actor, memberId)) return jsonError("Vous ne pouvez modifier que votre propre profil.", 403);

    const body = await readJson(request);
    if (!body) return jsonError("Requête invalide.", 400);
    const name = asText(body.name, 60);
    const weeklyGoal = asInteger(body.weeklyGoal);
    if (!name || weeklyGoal === null || weeklyGoal < 1 || weeklyGoal > 6236) {
      return jsonError("Les informations du participant sont invalides.", 400);
    }
    const [updated] = await db
      .update(members)
      .set({ name, weeklyGoal })
      .where(eq(members.id, memberId))
      .returning({ id: members.id, name: members.name, weeklyGoal: members.weeklyGoal, color: members.color, role: members.role });
    if (!updated) return jsonError("Participant introuvable.", 404);
    return jsonOk({ member: updated });
  } catch (error) {
    console.error("Member update error", error);
    return jsonError("Le participant n’a pas pu être modifié.", 500);
  }
}

/** Retirer un participant du cercle (propriétaire uniquement). Ses sessions et repères sont supprimés avec lui. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  const memberId = parseId((await params).id);
  if (memberId === null) return jsonError("Participant invalide.", 400);
  if (guard.actor.role !== "owner") return jsonError("Seul le propriétaire du cercle peut retirer un participant.", 403);
  if (!canRemoveMember(guard.actor, memberId)) return jsonError("Le propriétaire ne peut pas se retirer lui-même.", 400);

  const [deleted] = await db.delete(members).where(eq(members.id, memberId)).returning({ id: members.id });
  if (!deleted) return jsonError("Participant introuvable.", 404);
  return jsonOk({ ok: true });
}
