/**
 * Navigation « dure » (rechargement complet) : nécessaire après connexion/déconnexion pour que le serveur
 * relise les cookies de session et que le routeur Next.js oublie les données du cercle en mémoire.
 */
export function hardNavigate(path: string) {
  window.location.href = path;
}
