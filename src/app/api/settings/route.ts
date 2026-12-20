import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { asInteger, asText, jsonError, jsonOk, readJson } from "@/lib/api";
import { requireOwner } from "@/lib/auth/actor";
import { getSettingsRow } from "@/lib/data";

export async function PATCH(request: Request) {
  const guard = await requireOwner(request);
  if (!guard.ok) return guard.response;
  try {
    const body = await readJson(request);
    if (!body) return jsonError("Requête invalide.", 400);
    const circleName = asText(body.circleName, 80);
    const weeklyGoal = asInteger(body.weeklyGoal);
    const tilawaRate = asInteger(body.tilawaRate);
    const hifzRate = asInteger(body.hifzRate);
    const masteryBonus = asInteger(body.masteryBonus);
    if (!circleName) return jsonError("Donnez un nom au cercle.", 400);
    if (weeklyGoal === null || tilawaRate === null || hifzRate === null || masteryBonus === null) {
      return jsonError("Les réglages de score sont invalides.", 400);
    }
    if (weeklyGoal < 1 || weeklyGoal > 6236 || tilawaRate < 1 || tilawaRate > 100 || hifzRate < 1 || hifzRate > 100 || masteryBonus < 0 || masteryBonus > 100) {
      return jsonError("Une valeur dépasse les limites autorisées.", 400);
    }
    if (hifzRate <= tilawaRate) {
      return jsonError("Le taux du hifz doit rester supérieur à celui de la tilawa.", 400);
    }
    await getSettingsRow();
    const [updated] = await db
      .update(settings)
      .set({ circleName, weeklyGoal, tilawaRate, hifzRate, masteryBonus, updatedAt: new Date() })
      .where(eq(settings.id, 1))
      .returning({
        circleName: settings.circleName,
        weeklyGoal: settings.weeklyGoal,
        tilawaRate: settings.tilawaRate,
        hifzRate: settings.hifzRate,
        masteryBonus: settings.masteryBonus,
      });
    return jsonOk({ settings: updated });
  } catch (error) {
    console.error("Settings error", error);
    return jsonError("Les réglages n’ont pas pu être enregistrés.", 500);
  }
}
