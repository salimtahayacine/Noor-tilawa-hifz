import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId)) return Response.json({ error: "Session invalide." }, { status: 400 });
  const [deleted] = await db.delete(sessions).where(eq(sessions.id, sessionId)).returning({ id: sessions.id });
  if (!deleted) return Response.json({ error: "Session introuvable." }, { status: 404 });
  return Response.json({ ok: true });
}
