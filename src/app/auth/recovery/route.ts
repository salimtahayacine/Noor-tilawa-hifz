import type { NextRequest } from "next/server";
import { handleAuthCallback } from "@/lib/auth/callback";

/** Lien « mot de passe oublié » → page de saisie du nouveau mot de passe (destination non modifiable). */
export async function GET(request: NextRequest) {
  return handleAuthCallback(request, "/reset/nouveau", "/reset/nouveau");
}
