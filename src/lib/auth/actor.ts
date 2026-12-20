import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { isSameOrigin, SAFE_METHODS } from "./origin";
import type { Actor } from "./policy";
import { getAuthUser } from "./session";

export async function findActorByUserId(userId: string): Promise<Actor | null> {
  const [row] = await db
    .select({ id: members.id, userId: members.userId, role: members.role, name: members.name })
    .from(members)
    .where(eq(members.userId, userId))
    .limit(1);
  if (!row || !row.userId) return null;
  return { id: row.id, userId: row.userId, role: row.role, name: row.name };
}

/** Membre connecté pour les Server Components (null = pas de compte, ou compte sans cercle). */
export async function getActor(): Promise<Actor | null> {
  const user = await getAuthUser();
  return user ? findActorByUserId(user.id) : null;
}

export type GuardResult = { ok: true; actor: Actor } | { ok: false; response: Response };

/**
 * Point d'entrée de CHAQUE route API : identifie l'appelant à partir de la session vérifiée.
 * 401 = pas connecté, 403 = connecté mais pas membre du cercle (ou requête venue d'un autre site).
 * L'identité ne vient jamais du corps de la requête.
 */
export async function requireActor(request?: Request): Promise<GuardResult> {
  if (request && !SAFE_METHODS.has(request.method) && !isSameOrigin(request)) {
    return { ok: false, response: jsonError("Requête refusée : origine inattendue.", 403) };
  }
  const user = await getAuthUser();
  if (!user) return { ok: false, response: jsonError("Connexion requise.", 401) };
  const actor = await findActorByUserId(user.id);
  if (!actor) return { ok: false, response: jsonError("Vous n’avez pas encore rejoint le cercle.", 403) };
  return { ok: true, actor };
}

/** Comme requireActor, mais réservé au propriétaire du cercle. */
export async function requireOwner(request?: Request): Promise<GuardResult> {
  const guard = await requireActor(request);
  if (!guard.ok) return guard;
  if (guard.actor.role !== "owner") {
    return { ok: false, response: jsonError("Seul le propriétaire du cercle peut faire cela.", 403) };
  }
  return guard;
}
