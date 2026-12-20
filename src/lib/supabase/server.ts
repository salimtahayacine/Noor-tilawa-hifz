import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

/** Client serveur (Server Components, Route Handlers) lié aux cookies de la requête. À créer à chaque requête. */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = getSupabaseConfig();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Appelé depuis un Server Component : impossible d'écrire des cookies.
          // Sans importance, car le proxy (src/proxy.ts) rafraîchit la session à chaque requête.
        }
      },
    },
  });
}
