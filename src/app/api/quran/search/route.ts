import { requireActor } from "@/lib/auth/actor";

export const dynamic = "force-dynamic";

type SearchResult = {
  verse_key: string;
  text: string;
  highlighted?: string | null;
  translations?: Array<{ text: string; language_name?: string }>;
};

export async function GET(request: Request) {
  // Évite de transformer le site en proxy ouvert vers quran.com.
  const guard = await requireActor();
  if (!guard.ok) return guard.response;
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 100) {
    return Response.json({ results: [], total: 0 });
  }
  try {
    const direct = query.match(/^(\d{1,3})\s*[: ]\s*(\d{1,3})$/);
    if (direct) {
      const key = `${Number(direct[1])}:${Number(direct[2])}`;
      const response = await fetch(`https://api.quran.com/api/v4/verses/by_key/${key}?translations=136&fields=text_uthmani`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return Response.json({ results: [], total: 0 });
      const data = (await response.json()) as { verse: SearchResult & { text_uthmani: string } };
      return Response.json({
        results: [{ key, arabic: data.verse.text_uthmani, translation: data.verse.translations?.[0]?.text?.replace(/<[^>]+>/g, "") ?? null }],
        total: 1,
      });
    }

    const url = new URL("https://api.quran.com/api/v4/search");
    url.searchParams.set("q", query);
    url.searchParams.set("size", "12");
    url.searchParams.set("page", "0");
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`Search responded ${response.status}`);
    const data = (await response.json()) as {
      search: { total_results: number; results: SearchResult[] };
    };
    return Response.json({
      total: data.search.total_results,
      results: data.search.results.map((result) => ({
        key: result.verse_key,
        arabic: result.text,
        translation: result.translations?.find((translation) => translation.language_name === "french")?.text?.replace(/<[^>]+>/g, "") ?? null,
      })),
    });
  } catch (error) {
    console.error("Quran search error", error);
    return Response.json({ error: "La recherche dans les versets nécessite une connexion. La recherche de sourates reste disponible." }, { status: 503 });
  }
}
