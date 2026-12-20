import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

/** Client navigateur : sert uniquement à l'authentification (connexion, inscription, déconnexion). */
export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
}
