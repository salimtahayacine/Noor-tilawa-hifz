import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const memberId = Number(id);
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name ?? "").trim().slice(0, 60);
    const weeklyGoal = Number(body.weeklyGoal);
    if (!Number.isInteger(memberId) || !Number.isInteger(weeklyGoal) || !name || weeklyGoal < 1 || weeklyGoal > 6236) {
      return Response.json({ error: "Les informations du participant sont invalides." }, { status: 400 });
    }
    const [updated] = await db
      .update(members)
      .set({ name, weeklyGoal: Math.round(weeklyGoal) })
      .where(eq(members.id, memberId))
      .returning();
    if (!updated) return Response.json({ error: "Participant introuvable." }, { status: 404 });
    return Response.json({ member: updated });
  } catch (error) {
    console.error("Member update error", error);
    return Response.json({ error: "Le participant n’a pas pu être modifié." }, { status: 500 });
  }
}
