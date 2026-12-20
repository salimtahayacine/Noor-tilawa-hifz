import { db } from "@/db";
import { readingProgress } from "@/db/schema";
import { getSurah } from "@/lib/quran";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const memberId = Number(body.memberId);
    const surah = Number(body.surah);
    const ayah = Number(body.ayah);
    const chapter = getSurah(surah);
    if (!Number.isInteger(memberId) || !chapter || !Number.isInteger(ayah) || ayah < 1 || ayah > chapter.verses) {
      return Response.json({ error: "Cette position de lecture est invalide." }, { status: 400 });
    }
    const [saved] = await db
      .insert(readingProgress)
      .values({ memberId, surah, ayah, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: readingProgress.memberId,
        set: { surah, ayah, updatedAt: new Date() },
      })
      .returning();
    return Response.json({ progress: saved });
  } catch (error) {
    console.error("Progress error", error);
    return Response.json({ error: "La reprise de lecture n’a pas pu être enregistrée." }, { status: 500 });
  }
}
