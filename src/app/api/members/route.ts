import { db } from "@/db";
import { members } from "@/db/schema";

const colors = ["#d8b36a", "#78bda2", "#b99be8", "#e68b72", "#73a9d8"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name ?? "").trim().slice(0, 60);
    const weeklyGoal = Number(body.weeklyGoal ?? 250);
    if (!name) return Response.json({ error: "Le prénom est requis." }, { status: 400 });
    if (!Number.isInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 6236) {
      return Response.json({ error: "L’objectif hebdomadaire est invalide." }, { status: 400 });
    }
    const count = (await db.select({ id: members.id }).from(members)).length;
    if (count >= 8) return Response.json({ error: "Un cercle peut contenir jusqu’à 8 participants." }, { status: 400 });
    const [created] = await db
      .insert(members)
      .values({
        name,
        slug: `membre-${Date.now()}-${count}`,
        weeklyGoal: Math.round(weeklyGoal),
        color: colors[count % colors.length],
      })
      .returning();
    return Response.json({ member: created }, { status: 201 });
  } catch (error) {
    console.error("Member error", error);
    return Response.json({ error: "Le participant n’a pas pu être ajouté." }, { status: 500 });
  }
}
