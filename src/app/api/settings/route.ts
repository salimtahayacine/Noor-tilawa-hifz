import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const circleName = String(body.circleName ?? "").trim().slice(0, 80);
    const weeklyGoal = Number(body.weeklyGoal);
    const tilawaRate = Number(body.tilawaRate);
    const hifzRate = Number(body.hifzRate);
    const masteryBonus = Number(body.masteryBonus);
    if (!circleName) return Response.json({ error: "Donnez un nom au cercle." }, { status: 400 });
    if (![weeklyGoal, tilawaRate, hifzRate, masteryBonus].every(Number.isInteger)) {
      return Response.json({ error: "Les réglages de score sont invalides." }, { status: 400 });
    }
    if (weeklyGoal < 1 || weeklyGoal > 6236 || tilawaRate < 1 || hifzRate < 1 || masteryBonus < 0 || masteryBonus > 100) {
      return Response.json({ error: "Une valeur dépasse les limites autorisées." }, { status: 400 });
    }
    if (hifzRate <= tilawaRate) {
      return Response.json({ error: "Le taux du hifz doit rester supérieur à celui de la tilawa." }, { status: 400 });
    }
    const [updated] = await db
      .update(settings)
      .set({ circleName, weeklyGoal, tilawaRate, hifzRate, masteryBonus, updatedAt: new Date() })
      .where(eq(settings.id, 1))
      .returning();
    return Response.json({ settings: updated });
  } catch (error) {
    console.error("Settings error", error);
    return Response.json({ error: "Les réglages n’ont pas pu être enregistrés." }, { status: 500 });
  }
}
