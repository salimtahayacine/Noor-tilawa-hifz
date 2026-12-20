import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { jsonError, jsonOk } from "@/lib/api";
import { requireOwner } from "@/lib/auth/actor";
import { formatInviteCode, generateInviteCode } from "@/lib/circle";
import { getSettingsRow } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Code d'invitation : visible et régénérable par le propriétaire uniquement. */
export async function GET(request: Request) {
  const guard = await requireOwner(request);
  if (!guard.ok) return guard.response;
  try {
    let { inviteCode } = await getSettingsRow();
    if (!inviteCode) {
      inviteCode = generateInviteCode();
      await db.update(settings).set({ inviteCode }).where(eq(settings.id, 1));
    }
    return jsonOk({ inviteCode, formatted: formatInviteCode(inviteCode) });
  } catch (error) {
    console.error("Invite read error", error);
    return jsonError("Le code d’invitation est indisponible.", 500);
  }
}

/** Régénère le code : l'ancien cesse immédiatement de fonctionner. */
export async function POST(request: Request) {
  const guard = await requireOwner(request);
  if (!guard.ok) return guard.response;
  try {
    await getSettingsRow();
    const inviteCode = generateInviteCode();
    await db.update(settings).set({ inviteCode, updatedAt: new Date() }).where(eq(settings.id, 1));
    return jsonOk({ inviteCode, formatted: formatInviteCode(inviteCode) });
  } catch (error) {
    console.error("Invite regenerate error", error);
    return jsonError("Le code d’invitation n’a pas pu être régénéré.", 500);
  }
}
