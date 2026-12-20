import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { asInteger, asText, jsonError, jsonOk, readJson } from "@/lib/api";
import { requireActor } from "@/lib/auth/actor";
import { MAX_SESSIONS_PER_DAY } from "@/lib/auth/policy";
import { getSettingsRow } from "@/lib/data";
import { buildSessionValues, type SessionKind } from "@/lib/scoring";

export const dynamic = "force-dynamic";

const MAX_PAST_DAYS = 366;
const MAX_FUTURE_MS = 36 * 60 * 60 * 1000; // marge de fuseau horaire

export async function POST(request: Request) {
  const guard = await requireActor(request);
  if (!guard.ok) return guard.response;
  const { actor } = guard;

  try {
    const body = await readJson(request);
    if (!body) return jsonError("Requête invalide.", 400);

    // Tout identifiant de membre présent dans le corps est IGNORÉ : on n'écrit que pour le membre authentifié.
    const startSurah = asInteger(body.startSurah);
    const startAyah = asInteger(body.startAyah);
    const endSurah = asInteger(body.endSurah);
    const endAyah = asInteger(body.endAyah);
    const minutes = body.minutes === undefined ? 0 : asInteger(body.minutes);
    const kind = body.kind;

    if (kind !== "tilawa" && kind !== "hifz") return jsonError("Choisissez tilawa ou hifz.", 400);
    if (!startSurah || !startAyah || !endSurah || !endAyah) {
      return jsonError("Tous les repères de lecture sont requis.", 400);
    }
    if (minutes === null || minutes < 0 || minutes > 1440) {
      return jsonError("La durée doit être comprise entre 0 et 1 440 minutes.", 400);
    }
    const masteryInput = kind === "hifz" ? asInteger(body.mastery) : null;
    if (kind === "hifz" && (!masteryInput || masteryInput < 1 || masteryInput > 5)) {
      return jsonError("Évaluez la maîtrise du hifz de 1 à 5.", 400);
    }

    const occurredAt = body.occurredAt ? new Date(String(body.occurredAt)) : new Date();
    if (Number.isNaN(occurredAt.getTime())) return jsonError("La date de session est invalide.", 400);
    const now = Date.now();
    if (occurredAt.getTime() > now + MAX_FUTURE_MS) return jsonError("La date de session ne peut pas être dans le futur.", 400);
    if (occurredAt.getTime() < now - MAX_PAST_DAYS * 86_400_000) {
      return jsonError("La date de session est trop ancienne (un an maximum).", 400);
    }

    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(sessions)
      .where(and(eq(sessions.memberId, actor.id), gte(sessions.createdAt, new Date(now - 86_400_000))));
    if (recent >= MAX_SESSIONS_PER_DAY) {
      return jsonError("Trop de sessions enregistrées aujourd’hui. Réessayez demain.", 429);
    }

    // Les points sont calculés ICI avec les règles du cercle : le client ne les envoie jamais.
    const rules = await getSettingsRow();
    const values = buildSessionValues({
      kind: kind as SessionKind,
      startSurah,
      startAyah,
      endSurah,
      endAyah,
      mastery: masteryInput,
      rules,
    });
    if ("error" in values) return jsonError(values.error ?? "Plage de versets invalide.", 400);

    const [created] = await db
      .insert(sessions)
      .values({
        memberId: actor.id,
        kind,
        startSurah,
        startAyah,
        endSurah,
        endAyah,
        minutes,
        mastery: masteryInput,
        verseCount: values.verseCount,
        points: values.points,
        note: asText(body.note, 500),
        occurredAt,
        origin: "manual",
      })
      .returning();

    return jsonOk({ session: created }, 201);
  } catch (error) {
    console.error("Create session error", error);
    return jsonError("La session n’a pas pu être enregistrée.", 500);
  }
}
