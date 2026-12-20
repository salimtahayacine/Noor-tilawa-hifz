import { describe, expect, it } from "vitest";
import { canDeleteSession, canEditMember, canManageCircle, canRemoveMember, type Actor } from "./policy";

const owner: Actor = { id: 1, userId: "u1", role: "owner", name: "Sara" };
const friend: Actor = { id: 2, userId: "u2", role: "member", name: "Amina" };

describe("politique d'autorisation", () => {
  it("seul le propriétaire gère le cercle", () => {
    expect(canManageCircle(owner)).toBe(true);
    expect(canManageCircle(friend)).toBe(false);
  });
  it("une session est supprimable par son auteur ou le propriétaire, pas par un autre membre", () => {
    expect(canDeleteSession(friend, { memberId: 2 })).toBe(true);
    expect(canDeleteSession(owner, { memberId: 2 })).toBe(true);
    expect(canDeleteSession(friend, { memberId: 1 })).toBe(false);
  });
  it("chacun ne modifie que son profil (même le propriétaire)", () => {
    expect(canEditMember(friend, 2)).toBe(true);
    expect(canEditMember(friend, 1)).toBe(false);
    expect(canEditMember(owner, 2)).toBe(false);
  });
  it("seul le propriétaire retire un membre, jamais lui-même", () => {
    expect(canRemoveMember(owner, 2)).toBe(true);
    expect(canRemoveMember(owner, 1)).toBe(false);
    expect(canRemoveMember(friend, 1)).toBe(false);
    expect(canRemoveMember(friend, 3)).toBe(false);
  });
});
