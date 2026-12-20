/**
 * Chemin de redirection sûr après connexion : uniquement un chemin interne du site.
 * Refuse https://evil.com, //evil.com, /\evil.com, javascript:… (redirection ouverte / open redirect).
 */
export function safeNextPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  // Caractères de contrôle ou schéma déguisé (ex. "/%0d%0a", "/\t/evil.com").
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const url = new URL(value, "http://noor.local");
    if (url.origin !== "http://noor.local") return fallback;
    // `new URL` normalise « /.//evil.com » en « //evil.com » : on revérifie APRÈS normalisation.
    const path = `${url.pathname}${url.search}`;
    if (path.startsWith("//")) return fallback;
    // Évite les boucles « /login?next=/login » pour un utilisateur déjà connecté.
    if (/^\/(login|auth)(\/|$|\?)/.test(path)) return fallback;
    return path;
  } catch {
    return fallback;
  }
}
