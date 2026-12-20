import type { MemberRole } from "@/db/schema";

export const MAX_MEMBERS = 8;

/** Garde-fou anti-spam : un compte ne peut pas créer plus de sessions que cela par 24 h. */
export const MAX_SESSIONS_PER_DAY = 50;

export type Actor = {
  /** members.id */
  id: number;
  /** auth.users.id (uuid Supabase) */
  userId: string;
  role: MemberRole;
  name: string;
};

/**
 * Règles d'autorisation, volontairement pures (sans base de données) pour être testées une à une.
 * Elles sont appelées par les routes API : le navigateur n'est jamais cru sur parole.
 */
export const isOwner = (actor: Actor) => actor.role === "owner";

/** Réglages du cercle, code d'invitation, exemples : propriétaire uniquement. */
export const canManageCircle = isOwner;

/** Supprimer une session : son auteur, ou le propriétaire (modération). */
export const canDeleteSession = (actor: Actor, session: { memberId: number }) =>
  isOwner(actor) || session.memberId === actor.id;

/** Modifier un profil : uniquement le sien. */
export const canEditMember = (actor: Actor, targetMemberId: number) => actor.id === targetMemberId;

/** Retirer un membre : propriétaire uniquement, jamais lui-même (il quitterait son propre cercle). */
export const canRemoveMember = (actor: Actor, targetMemberId: number) => isOwner(actor) && actor.id !== targetMemberId;
