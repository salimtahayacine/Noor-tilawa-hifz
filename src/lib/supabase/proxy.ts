import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

const PUBLIC_PAGES = ["/login", "/auth"];

/**
 * Rafraîchit la session Supabase (cookies) à chaque requête et renvoie les visiteurs sans compte
 * vers /login. Ce n'est PAS la seule barrière : chaque route API et chaque page revérifient
 * l'utilisateur côté serveur (défense en profondeur).
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();

  // Ne jamais mettre ce client dans une variable globale (Fluid compute) : un client par requête.
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        // En-têtes anti-cache : empêchent un CDN de mettre en cache (et de fuiter) une session.
        Object.entries(headers).forEach(([name, value]) => supabaseResponse.headers.set(name, value));
      },
    },
  });

  // Aucun code entre createServerClient et getClaims() (doc Supabase) : sinon déconnexions aléatoires.
  // getClaims() vérifie la signature du JWT ; ne jamais se fier à getSession() côté serveur.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);

  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isPublicPage = PUBLIC_PAGES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  // Les routes API répondent elles-mêmes en JSON (401/403) : pas de redirection HTML pour elles.
  if (!isSignedIn && !isApi && !isPublicPage) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.search = "";
    if (pathname !== "/") redirectUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    const redirect = NextResponse.redirect(redirectUrl);
    // Conserve les cookies éventuellement rafraîchis (session expirée -> cookies supprimés).
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return supabaseResponse;
}
