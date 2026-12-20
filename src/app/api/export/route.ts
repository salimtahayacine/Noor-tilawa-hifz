import { desc } from "drizzle-orm";
import { db } from "@/db";
import { members, sessions } from "@/db/schema";
import { requireActor } from "@/lib/auth/actor";
import { csvCell } from "@/lib/csv";
import { formatRange } from "@/lib/quran";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireActor();
  if (!guard.ok) return guard.response;
  const [rows, memberRows] = await Promise.all([
    db.select().from(sessions).orderBy(desc(sessions.occurredAt)),
    db.select().from(members),
  ]);
  const memberMap = new Map(memberRows.map((member) => [member.id, member.name]));
  const header = ["Date", "Participant", "Type", "Passage", "Versets", "Minutes", "Maîtrise /5", "Points", "Note", "Origine"];
  const lines = rows.map((row) => [
    row.occurredAt.toISOString(),
    memberMap.get(row.memberId) ?? "Participant",
    row.kind,
    formatRange(row.startSurah, row.startAyah, row.endSurah, row.endAyah),
    row.verseCount,
    row.minutes,
    row.mastery,
    row.points,
    row.note,
    row.origin,
  ]);
  const csv = [header, ...lines].map((line) => line.map(csvCell).join(",")).join("\r\n");
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cercle-noor-sessions-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
