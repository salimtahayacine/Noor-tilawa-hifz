import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bookmarkId = Number(id);
  const body = (await request.json()) as { label?: unknown };
  if (!Number.isInteger(bookmarkId)) return Response.json({ error: "Marque-page invalide." }, { status: 400 });
  const [updated] = await db
    .update(bookmarks)
    .set({ label: String(body.label ?? "").trim().slice(0, 240), updatedAt: new Date() })
    .where(eq(bookmarks.id, bookmarkId))
    .returning();
  if (!updated) return Response.json({ error: "Marque-page introuvable." }, { status: 404 });
  return Response.json({ bookmark: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bookmarkId = Number(id);
  if (!Number.isInteger(bookmarkId)) return Response.json({ error: "Marque-page invalide." }, { status: 400 });
  const [deleted] = await db.delete(bookmarks).where(eq(bookmarks.id, bookmarkId)).returning({ id: bookmarks.id });
  if (!deleted) return Response.json({ error: "Marque-page introuvable." }, { status: 404 });
  return Response.json({ ok: true });
}
