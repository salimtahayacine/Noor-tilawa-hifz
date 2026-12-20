import { jsonError, jsonOk } from "@/lib/api";
import { requireActor } from "@/lib/auth/actor";
import { getDashboardData } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireActor();
  if (!guard.ok) return guard.response;
  try {
    return jsonOk(await getDashboardData(guard.actor));
  } catch (error) {
    console.error("Dashboard error", error);
    return jsonError("Impossible de charger les données du cercle.", 500);
  }
}
