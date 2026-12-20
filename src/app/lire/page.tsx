import type { Metadata } from "next";
import { QuranReader } from "@/components/quran-reader";

export const metadata: Metadata = { title: "Lire le Coran" };

export default async function ReadPage({ searchParams }: { searchParams: Promise<{ surah?: string; verse?: string }> }) {
  const params = await searchParams;
  const parsedSurah = Number(params.surah ?? 1);
  const parsedVerse = Number(params.verse ?? 1);
  const surah = Number.isInteger(parsedSurah) && parsedSurah >= 1 && parsedSurah <= 114 ? parsedSurah : 1;
  const verse = Number.isInteger(parsedVerse) && parsedVerse >= 1 ? parsedVerse : 1;
  return <QuranReader initialSurah={surah} initialAyah={verse} />;
}
