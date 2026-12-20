import { db } from "@/db";
import { readingProgress } from "@/db/schema";
import { asInteger, jsonError, jsonOk, readJson } from "@/lib/api";
import { requireActor } from "@/lib/auth/actor";
import { getSurah } from "@/lib/quran";

export async function POST(request: Request) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  try {
    const body = await readJson(request);
    if (!body) return jsonError("Requête invalide.", 400);
    const surah = asInteger(body.surah);
    const ayah = asInteger(body.ayah);
    const chapter = surah === null ? undefined : getSurah(surah);
    if (!chapter || ayah === null || ayah < 1 || ayah > chapter.verses) {
      return jsonError("Cette position de lecture est invalide.", 400);
    }
    const [saved] = await db
      .insert(readingProgress)
      .values({ memberId: guard.actor.id, surah: surah as number, ayah, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: readingProgress.memberId,
        set: { surah: surah as number, ayah, updatedAt: new Date() },
      })
      .returning();
    return jsonOk({ progress: saved });
  } catch (error) {
    console.error("Progress error", error);
    return jsonError("La reprise de lecture n’a pas pu être enregistrée.", 500);
  }
}
