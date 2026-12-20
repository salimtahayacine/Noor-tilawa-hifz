/**
 * Cellule CSV sûre : guillemets doublés + neutralisation de l'injection de formules.
 * Excel/Sheets exécutent une cellule de texte qui commence par = + - @ (ex. une note « =HYPERLINK(…) »
 * saisie par un membre malveillant) : on la préfixe d'une apostrophe.
 */
export function csvCell(value: string | number | null): string {
  let text = value === null ? "" : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
