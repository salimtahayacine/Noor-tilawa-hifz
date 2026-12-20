import { databaseReady } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Sonde publique minimale : ne révèle aucune donnée, seulement « la base répond ». */
export async function GET() {
  try {
    await databaseReady();
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
