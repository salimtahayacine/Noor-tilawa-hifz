import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { getSurah } from "@/lib/quran";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const memberId = Number(body.memberId);
    const surah = Number(body.surah);
    const ayah = Number(body.ayah);
    const chapter = getSurah(surah);
    if (!Number.isInteger(memberId) || !chapter || !Number.isInteger(ayah) || ayah < 1 || ayah > chapter.verses) {
      return Response.json({ error: "Ce repère de verset est invalide." }, { status: 400 });
    }
    const [saved] = await db
      .insert(bookmarks)
      .values({ memberId, surah, ayah, label: String(body.label ?? "").trim().slice(0, 240) })
      .onConflictDoUpdate({
        target: [bookmarks.memberId, bookmarks.surah, bookmarks.ayah],
        set: { label: String(body.label ?? "").trim().slice(0, 240), updatedAt: new Date() },
      })
      .returning();
    return Response.json({ bookmark: saved }, { status: 201 });
  } catch (error) {
    console.error("Bookmark error", error);
    return Response.json({ error: "Le marque-page n’a pas pu être enregistré." }, { status: 500 });
  }
}
