import type { NextRequest } from "next/server";
import { handleAuthCallback } from "@/lib/auth/callback";

/** Confirmation d'inscription par e-mail → page « rejoindre le cercle ». */
export async function GET(request: NextRequest) {
  return handleAuthCallback(request, "/rejoindre");
}
