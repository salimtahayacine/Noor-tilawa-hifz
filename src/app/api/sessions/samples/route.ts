import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { jsonOk } from "@/lib/api";
import { requireOwner } from "@/lib/auth/actor";

/** Supprime les sessions d'exemple d'un ancien cercle (propriétaire uniquement). */
export async function DELETE(request: Request) {
  const guard = await requireOwner(request);
  if (!guard.ok) return guard.response;
  const deleted = await db.delete(sessions).where(eq(sessions.origin, "sample")).returning({ id: sessions.id });
  return jsonOk({ ok: true, deleted: deleted.length });
}
