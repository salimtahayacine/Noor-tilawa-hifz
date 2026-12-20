import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { jsonError, jsonOk, parseId } from "@/lib/api";
import { requireActor } from "@/lib/auth/actor";
import { canDeleteSession } from "@/lib/auth/policy";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  const sessionId = parseId((await params).id);
  if (sessionId === null) return jsonError("Session invalide.", 400);

  const [target] = await db.select({ id: sessions.id, memberId: sessions.memberId }).from(sessions).where(eq(sessions.id, sessionId)).limit(1);
  if (!target) return jsonError("Session introuvable.", 404);
  // Auteur ou propriétaire uniquement. On répond 404 (et non 403) aux autres : pas d'information sur les sessions d'autrui.
  if (!canDeleteSession(guard.actor, target)) return jsonError("Session introuvable.", 404);

  await db.delete(sessions).where(eq(sessions.id, sessionId));
  return jsonOk({ ok: true });
}
