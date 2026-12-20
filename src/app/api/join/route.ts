import { asText, jsonError, jsonOk, readJson } from "@/lib/api";
import { isSameOrigin } from "@/lib/auth/origin";
import { getVerifiedUser } from "@/lib/auth/session";
import { joinCircle } from "@/lib/circle";

export const dynamic = "force-dynamic";

/** Un compte connecté rejoint le cercle (code d'invitation) ou, pour OWNER_EMAIL, le crée. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Requête refusée : origine inattendue.", 403);
  const user = await getVerifiedUser();
  if (!user) return jsonError("Connexion requise.", 401);

  const body = await readJson(request);
  if (!body) return jsonError("Requête invalide.", 400);
  const name = asText(body.name, 60);
  if (!name) return jsonError("Le prénom est requis.", 400);

  try {
    const result = await joinCircle({
      userId: user.id,
      email: user.email,
      emailConfirmed: user.emailConfirmed,
      name,
      inviteCode: asText(body.inviteCode, 40),
      ownerEmail: process.env.OWNER_EMAIL?.trim().toLowerCase() || null,
    });
    if (!result.ok) return jsonError(result.error, result.status);
    return jsonOk({ ok: true, role: result.actor.role, created: result.created }, result.created ? 201 : 200);
  } catch (error) {
    console.error("Join error", error);
    return jsonError("Impossible de rejoindre le cercle pour le moment.", 500);
  }
}
