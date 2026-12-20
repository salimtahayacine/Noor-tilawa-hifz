export const NO_STORE = { "Cache-Control": "private, no-store" } as const;

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

export function jsonOk(body: unknown, status = 200) {
  return Response.json(body, { status, headers: NO_STORE });
}

/** Lit le corps JSON sans jamais lever : un corps absent ou invalide donne `null`. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Entier strict : refuse "12abc", "", null, 1.5, NaN… (Number("") vaut 0 : piège classique). */
export function asInteger(value: unknown): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  if (typeof value === "string" && /^-?\d{1,9}$/.test(value.trim())) return Number(value.trim());
  return null;
}

export function asText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function parseId(raw: string): number | null {
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
}
