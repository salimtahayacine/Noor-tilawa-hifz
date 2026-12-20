import { requireActor } from "@/lib/auth/actor";
import { getLocalChapter } from "@/lib/quran-fallback";
import type { QuranChapterPayload, QuranVerse } from "@/lib/types";

export const dynamic = "force-dynamic";

type ApiVerse = {
  verse_number: number;
  verse_key: string;
  text_uthmani: string;
  page_number?: number;
  juz_number?: number;
  translations?: Array<{ text: string }>;
};

type ApiPage = {
  verses: ApiVerse[];
  pagination: { total_pages: number };
};

function cleanTranslation(value: string) {
  return value
    .replace(/<sup[^>]*>/g, " [")
    .replace(/<\/sup>/g, "] ")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "’")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchPage(surah: number, page: number): Promise<ApiPage> {
  const url = new URL(`https://api.quran.com/api/v4/verses/by_chapter/${surah}`);
  url.searchParams.set("language", "fr");
  url.searchParams.set("words", "false");
  url.searchParams.set("translations", "136");
  url.searchParams.set("fields", "text_uthmani,page_number,juz_number");
  url.searchParams.set("per_page", "50");
  url.searchParams.set("page", String(page));
  const response = await fetch(url, {
    next: { revalidate: 2592000 },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Quran.com responded ${response.status}`);
  return (await response.json()) as ApiPage;
}

async function getAudio(surah: number) {
  try {
    const response = await fetch(`https://api.quran.com/api/v4/chapter_recitations/7/${surah}`, {
      next: { revalidate: 2592000 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { audio_file?: { audio_url?: string } };
    return data.audio_file?.audio_url ?? null;
  } catch {
    return null;
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ surah: string }> }) {
  const guard = await requireActor();
  if (!guard.ok) return guard.response;
  const { surah: rawSurah } = await params;
  const surah = Number(rawSurah);
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    return Response.json({ error: "La sourate doit être comprise entre 1 et 114." }, { status: 400 });
  }

  try {
    const first = await fetchPage(surah, 1);
    const remaining = await Promise.all(
      Array.from({ length: Math.max(0, first.pagination.total_pages - 1) }, (_, index) => fetchPage(surah, index + 2)),
    );
    const audioUrl = await getAudio(surah);
    const apiVerses = [first, ...remaining].flatMap((page) => page.verses);
    const verses: QuranVerse[] = apiVerses.map((verse) => ({
      number: verse.verse_number,
      key: verse.verse_key,
      arabic: verse.text_uthmani,
      translation: verse.translations?.[0]?.text ? cleanTranslation(verse.translations[0].text) : null,
      page: verse.page_number ?? null,
      juz: verse.juz_number ?? null,
    }));
    if (verses.length === 0) throw new Error("Empty chapter");
    const payload: QuranChapterPayload = {
      surah,
      verses,
      audioUrl,
      reciter: audioUrl ? "Mishari Rashid Alafasy" : null,
      source: "quran.com",
      translation: "Français · Montada Islamic Foundation",
    };
    return Response.json(payload);
  } catch (error) {
    console.error(`Quran chapter ${surah} error`, error);
    const localVerses = getLocalChapter(surah);
    if (localVerses) {
      const payload: QuranChapterPayload = {
        surah,
        verses: localVerses,
        audioUrl: null,
        reciter: null,
        source: "local",
        translation: "Texte arabe local · traduction disponible en ligne",
      };
      return Response.json(payload, { headers: { "X-Quran-Fallback": "local" } });
    }
    return Response.json(
      { error: "Le texte n’est pas accessible pour le moment. Réessayez ou ouvrez une sourate déjà consultée hors ligne." },
      { status: 503 },
    );
  }
}
