import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { members, settings, type MemberRole } from "@/db/schema";
import { MAX_MEMBERS, type Actor } from "@/lib/auth/policy";

export const MEMBER_COLORS = ["#d8b36a", "#78bda2", "#b99be8", "#e68b72", "#73a9d8", "#d98fb3", "#9fc86a", "#c9b3a0"];

// Sans caractères ambigus (0/O, 1/I/L) : plus facile à recopier depuis un message.
const INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const INVITE_LENGTH = 10;
// Verrou applicatif : sérialise les inscriptions pour respecter « un seul propriétaire » et « 8 membres max ».
const JOIN_LOCK_KEY = 7_340_001;

export function generateInviteCode() {
  let code = "";
  for (let index = 0; index < INVITE_LENGTH; index += 1) code += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
  return code;
}

export const formatInviteCode = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;
export const normalizeInviteCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Comparaison en temps constant (hash des deux côtés : longueurs égales). */
export function inviteCodesMatch(provided: string, expected: string | null) {
  if (!expected) return false;
  const a = createHash("sha256").update(normalizeInviteCode(provided)).digest();
  const b = createHash("sha256").update(normalizeInviteCode(expected)).digest();
  return timingSafeEqual(a, b);
}

export type JoinResult =
  | { ok: true; actor: Actor; created: boolean }
  | { ok: false; status: number; error: string };

export type JoinInput = {
  userId: string;
  email: string | null;
  emailConfirmed: boolean;
  name: string;
  inviteCode: string;
  ownerEmail: string | null;
};

/**
 * Inscription d'un compte Supabase dans le cercle.
 * - Tant qu'il n'y a pas de propriétaire : seul le compte dont l'e-mail (confirmé) est OWNER_EMAIL peut le devenir.
 * - Ensuite : il faut le code d'invitation, et le cercle ne doit pas être plein.
 * Tout se passe dans une transaction verrouillée : deux inscriptions simultanées ne peuvent pas
 * créer deux propriétaires ni dépasser la limite.
 */
export async function joinCircle(input: JoinInput): Promise<JoinResult> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${JOIN_LOCK_KEY})`);

    const [existing] = await tx.select().from(members).where(eq(members.userId, input.userId)).limit(1);
    if (existing && existing.userId) {
      return { ok: true, created: false, actor: { id: existing.id, userId: existing.userId, role: existing.role, name: existing.name } } as const;
    }

    const [{ total }] = await tx.select({ total: count() }).from(members);
    const [owner] = await tx.select({ id: members.id }).from(members).where(eq(members.role, "owner")).limit(1);

    let role: MemberRole = "member";
    if (!owner) {
      const matchesOwner = Boolean(input.ownerEmail) && input.email === input.ownerEmail;
      if (!matchesOwner) {
        return { ok: false, status: 403, error: "Ce cercle n’est pas encore ouvert : le propriétaire doit d’abord s’inscrire." } as const;
      }
      if (!input.emailConfirmed) {
        return { ok: false, status: 403, error: "Confirmez d’abord votre adresse e-mail (lien reçu par courriel), puis réessayez." } as const;
      }
      role = "owner";
      await tx
        .insert(settings)
        .values({ id: 1, inviteCode: generateInviteCode() })
        .onConflictDoNothing();
    } else {
      const [row] = await tx.select({ inviteCode: settings.inviteCode }).from(settings).where(eq(settings.id, 1)).limit(1);
      if (!inviteCodesMatch(input.inviteCode, row?.inviteCode ?? null)) {
        return { ok: false, status: 403, error: "Code d’invitation incorrect. Demandez-le au propriétaire du cercle." } as const;
      }
      if (total >= MAX_MEMBERS) {
        return { ok: false, status: 409, error: `Un cercle peut contenir jusqu’à ${MAX_MEMBERS} participants.` } as const;
      }
    }

    const [created] = await tx
      .insert(members)
      .values({
        userId: input.userId,
        role,
        name: input.name,
        slug: `membre-${randomBytes(5).toString("hex")}`,
        color: MEMBER_COLORS[total % MEMBER_COLORS.length],
      })
      .returning();

    return { ok: true, created: true, actor: { id: created.id, userId: input.userId, role: created.role, name: created.name } } as const;
  });
}
