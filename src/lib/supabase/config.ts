/**
 * Variables publiques Supabase. Les références `process.env.NEXT_PUBLIC_*` doivent rester écrites
 * en toutes lettres : Next.js les remplace à la compilation pour le code navigateur.
 * La clé « publishable » (sb_publishable_…) est faite pour être publique ; l'ancienne clé `anon`
 * est acceptée en repli. Ne mettez JAMAIS la clé `service_role` / `secret` ici.
 */
export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY sont requises (voir .env.example).",
    );
  }
  return { url, key };
}
