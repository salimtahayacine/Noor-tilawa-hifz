import { describe, expect, it } from "vitest";
import { formatInviteCode, generateInviteCode, inviteCodesMatch, normalizeInviteCode } from "./circle";

describe("code d'invitation", () => {
  it("10 caractères sans ambiguïté (0/O/1/I/L)", () => {
    for (let index = 0; index < 200; index += 1) {
      const code = generateInviteCode();
      expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{10}$/);
    }
  });
  it("deux codes générés diffèrent", () => {
    expect(generateInviteCode()).not.toBe(generateInviteCode());
  });
  it("tolère casse, espaces et tirets à la saisie", () => {
    const code = "ABCDE23456";
    expect(formatInviteCode(code)).toBe("ABCDE-23456");
    expect(inviteCodesMatch("abcde-23456", code)).toBe(true);
    expect(inviteCodesMatch(" ABCDE 23456 ", code)).toBe(true);
    expect(normalizeInviteCode("ab-cd")).toBe("ABCD");
  });
  it("refuse un mauvais code, un code vide ou l'absence de code côté serveur", () => {
    expect(inviteCodesMatch("ZZZZZ-ZZZZZ", "ABCDE23456")).toBe(false);
    expect(inviteCodesMatch("", "ABCDE23456")).toBe(false);
    expect(inviteCodesMatch("", null)).toBe(false);
    expect(inviteCodesMatch("ABCDE23456", null)).toBe(false);
  });
});
