import { createClient } from "@/lib/supabase/server";

export type AuthUser = { id: string; email: string | null };

/**
 * Utilisateur authentifié, déduit du JWT vérifié par `getClaims()` (signature contrôlée).
 * Ne jamais utiliser `getSession()` côté serveur : il lit le cookie sans le vérifier.
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || claims.role === "anon") return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email.toLowerCase() : null };
}

/**
 * Variante qui interroge le serveur Auth (appel réseau) : indique si l'adresse e-mail a été confirmée.
 * Réservée aux actions sensibles (devenir propriétaire).
 */
export async function getVerifiedUser(): Promise<(AuthUser & { emailConfirmed: boolean }) | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return {
    id: data.user.id,
    email: data.user.email?.toLowerCase() ?? null,
    emailConfirmed: Boolean(data.user.email_confirmed_at),
  };
}
