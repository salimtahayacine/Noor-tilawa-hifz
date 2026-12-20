import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { asInteger, asText, jsonError, jsonOk, readJson } from "@/lib/api";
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
      return jsonError("Ce repère de verset est invalide.", 400);
    }
    const label = asText(body.label, 240);
    // memberId vient de la session, pas du corps de la requête.
    const [saved] = await db
      .insert(bookmarks)
      .values({ memberId: guard.actor.id, surah: surah as number, ayah, label })
      .onConflictDoUpdate({
        target: [bookmarks.memberId, bookmarks.surah, bookmarks.ayah],
        set: { label, updatedAt: new Date() },
      })
      .returning();
    return jsonOk({ bookmark: saved }, 201);
  } catch (error) {
    console.error("Bookmark error", error);
    return jsonError("Le marque-page n’a pas pu être enregistré.", 500);
  }
}
