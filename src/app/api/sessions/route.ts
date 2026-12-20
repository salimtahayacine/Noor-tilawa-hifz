import { db } from "@/db";
import { sessions } from "@/db/schema";
import { getSettingsRow } from "@/lib/data";
import { buildSessionValues, type SessionKind } from "@/lib/scoring";

export const dynamic = "force-dynamic";

function asInteger(value: unknown) {
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const memberId = asInteger(body.memberId);
    const startSurah = asInteger(body.startSurah);
    const startAyah = asInteger(body.startAyah);
    const endSurah = asInteger(body.endSurah);
    const endAyah = asInteger(body.endAyah);
    const minutes = asInteger(body.minutes) ?? 0;
    const mastery = body.kind === "hifz" ? asInteger(body.mastery) : null;
    const kind = body.kind as SessionKind;

    if (!memberId || !startSurah || !startAyah || !endSurah || !endAyah) {
      return Response.json({ error: "Tous les repères de lecture sont requis." }, { status: 400 });
    }
    if (kind !== "tilawa" && kind !== "hifz") {
      return Response.json({ error: "Choisissez tilawa ou hifz." }, { status: 400 });
    }
    if (minutes < 0 || minutes > 1440) {
      return Response.json({ error: "La durée doit être comprise entre 0 et 1 440 minutes." }, { status: 400 });
    }
    if (kind === "hifz" && (!mastery || mastery < 1 || mastery > 5)) {
      return Response.json({ error: "Évaluez la maîtrise du hifz de 1 à 5." }, { status: 400 });
    }
    const occurredAt = body.occurredAt ? new Date(String(body.occurredAt)) : new Date();
    if (Number.isNaN(occurredAt.getTime())) {
      return Response.json({ error: "La date de session est invalide." }, { status: 400 });
    }

    const rules = await getSettingsRow();
    const values = buildSessionValues({
      kind,
      startSurah,
      startAyah,
      endSurah,
      endAyah,
      mastery,
      rules,
    });
    if ("error" in values) return Response.json({ error: values.error }, { status: 400 });

    const [created] = await db
      .insert(sessions)
      .values({
        memberId,
        kind,
        startSurah,
        startAyah,
        endSurah,
        endAyah,
        minutes,
        mastery,
        verseCount: values.verseCount,
        points: values.points,
        note: String(body.note ?? "").trim().slice(0, 500),
        occurredAt,
        origin: "manual",
      })
      .returning();

    return Response.json({ session: created }, { status: 201 });
  } catch (error) {
    console.error("Create session error", error);
    return Response.json({ error: "La session n’a pas pu être enregistrée. Vérifiez le participant." }, { status: 500 });
  }
}
