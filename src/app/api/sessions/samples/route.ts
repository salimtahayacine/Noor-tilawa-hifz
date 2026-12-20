import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";

export async function DELETE() {
  const deleted = await db.delete(sessions).where(eq(sessions.origin, "sample")).returning({ id: sessions.id });
  return Response.json({ ok: true, deleted: deleted.length });
}
