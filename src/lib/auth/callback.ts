import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "./redirect";

const ALLOWED_OTP_TYPES: EmailOtpType[] = ["signup", "email", "recovery"];

/**
 * Retour d'un lien envoyé par e-mail :
 *  - ?code=…                   (flux PKCE, modèle d'e-mail par défaut de Supabase)
 *  - ?token_hash=…&type=…      (modèle d'e-mail personnalisé ; fonctionne aussi sur un autre appareil)
 * `fixedNext` impose la destination (récupération de mot de passe) ; sinon ?next= est accepté après contrôle.
 */
export async function handleAuthCallback(request: NextRequest, defaultNext: string, fixedNext?: string) {
  const { searchParams, origin } = request.nextUrl;
  const next = fixedNext ?? safeNextPath(searchParams.get("next"), defaultNext);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let failed = true;
  if (code) {
    failed = Boolean((await supabase.auth.exchangeCodeForSession(code)).error);
  } else if (tokenHash && type && ALLOWED_OTP_TYPES.includes(type)) {
    failed = Boolean((await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error);
  }
  return NextResponse.redirect(failed ? `${origin}/login?error=lien` : `${origin}${next}`);
}
