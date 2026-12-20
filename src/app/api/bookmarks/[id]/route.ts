import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { asText, jsonError, jsonOk, parseId, readJson } from "@/lib/api";
import { requireActor } from "@/lib/auth/actor";

// Un marque-page est personnel : la clause `member_id = acteur` fait office de contrôle d'accès.
// Celui d'un autre membre répond 404, comme s'il n'existait pas (le propriétaire n'a pas de passe-droit ici).

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  const bookmarkId = parseId((await params).id);
  if (bookmarkId === null) return jsonError("Marque-page invalide.", 400);
  const body = await readJson(request);
  if (!body) return jsonError("Requête invalide.", 400);

  const [updated] = await db
    .update(bookmarks)
    .set({ label: asText(body.label, 240), updatedAt: new Date() })
    .where(and(eq(bookmarks.id, bookmarkId), eq(bookmarks.memberId, guard.actor.id)))
    .returning();
  if (!updated) return jsonError("Marque-page introuvable.", 404);
  return jsonOk({ bookmark: updated });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  const bookmarkId = parseId((await params).id);
  if (bookmarkId === null) return jsonError("Marque-page invalide.", 400);

  const [deleted] = await db
    .delete(bookmarks)
    .where(and(eq(bookmarks.id, bookmarkId), eq(bookmarks.memberId, guard.actor.id)))
    .returning({ id: bookmarks.id });
  if (!deleted) return jsonError("Marque-page introuvable.", 404);
  return jsonOk({ ok: true });
}
