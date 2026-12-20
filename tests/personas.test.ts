/**
 * TESTS PERSONAS — on joue l'application comme quatre (cinq) personnes réelles, sur une vraie base
 * Postgres (PGlite) créée avec les vraies migrations, en appelant les vrais Route Handlers.
 * Seule l'authentification Supabase est simulée : « qui est connecté » est décidé par le test.
 *
 *   Sara    : propriétaire du cercle (OWNER_EMAIL)
 *   Amina   : amie légitime, a reçu le code d'invitation
 *   Mal     : membre malveillant (a le code, mais veut tricher / nuire)
 *   Visiteur: aucune session
 *   Intruse : a un compte Supabase mais pas le code d'invitation
 */
import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { call, freshWorld, newUser, signInAs, world, type TestUser } from "./helpers/harness";

vi.mock("@/db", () => ({
  db: new Proxy({}, {
    get(_target, property) {
      const real = world.db as Record<string | symbol, unknown>;
      const value = real[property];
      return typeof value === "function" ? value.bind(real) : value;
    },
  }),
}));
vi.mock("@/lib/auth/session", () => ({
  getAuthUser: async () => (world.user ? { id: world.user.id, email: world.user.email } : null),
  getVerifiedUser: async () => world.user,
}));

import * as dashboardRoute from "@/app/api/dashboard/route";
import * as exportRoute from "@/app/api/export/route";
import * as inviteRoute from "@/app/api/circle/invite/route";
import * as joinRoute from "@/app/api/join/route";
import * as bookmarksRoute from "@/app/api/bookmarks/route";
import * as bookmarkItemRoute from "@/app/api/bookmarks/[id]/route";
import * as memberItemRoute from "@/app/api/members/[id]/route";
import * as progressRoute from "@/app/api/progress/route";
import * as quranSearchRoute from "@/app/api/quran/search/route";
import * as sessionsRoute from "@/app/api/sessions/route";
import * as sessionItemRoute from "@/app/api/sessions/[id]/route";
import * as samplesRoute from "@/app/api/sessions/samples/route";
import * as settingsRoute from "@/app/api/settings/route";
import { db } from "@/db";
import { members, sessions, settings } from "@/db/schema";
import { MAX_MEMBERS, MAX_SESSIONS_PER_DAY } from "@/lib/auth/policy";

process.env.OWNER_EMAIL = "Sara@Noor.test"; // casse volontairement différente

let client: PGlite;
let sara: TestUser;
let amina: TestUser;
let mal: TestUser;
let intruse: TestUser;
let inviteCode = "";
const ids = { sara: 0, amina: 0, mal: 0 };

const hifz = { kind: "hifz", startSurah: 1, startAyah: 1, endSurah: 1, endAyah: 7, mastery: 4, minutes: 20, note: "Fatiha" };
const tilawa = { kind: "tilawa", startSurah: 18, startAyah: 1, endSurah: 18, endAyah: 10, minutes: 10 };

async function memberIdOf(user: TestUser) {
  const [row] = await db.select({ id: members.id }).from(members).where(eq(members.userId, user.id));
  return row.id;
}

beforeAll(async () => {
  client = await freshWorld();
  sara = await newUser(client, "sara@noor.test");
  amina = await newUser(client, "amina@noor.test");
  mal = await newUser(client, "mal@noor.test");
  intruse = await newUser(client, "intruse@noor.test");
});

describe("Visiteur sans compte", () => {
  it("n'accède à aucune donnée ni action : 401 partout", async () => {
    signInAs(null);
    const attempts = [
      call(dashboardRoute.GET),
      call(exportRoute.GET),
      call(sessionsRoute.POST, { method: "POST", body: tilawa }),
      call(bookmarksRoute.POST, { method: "POST", body: { surah: 1, ayah: 1 } }),
      call(bookmarkItemRoute.DELETE, { method: "DELETE", params: { id: "1" } }),
      call(progressRoute.POST, { method: "POST", body: { surah: 1, ayah: 1 } }),
      call(settingsRoute.PATCH, { method: "PATCH", body: { circleName: "Pirate" } }),
      call(memberItemRoute.PATCH, { method: "PATCH", params: { id: "1" }, body: { name: "X", weeklyGoal: 1 } }),
      call(memberItemRoute.DELETE, { method: "DELETE", params: { id: "1" } }),
      call(sessionItemRoute.DELETE, { method: "DELETE", params: { id: "1" } }),
      call(samplesRoute.DELETE, { method: "DELETE" }),
      call(inviteRoute.GET),
      call(inviteRoute.POST, { method: "POST" }),
      call(joinRoute.POST, { method: "POST", body: { name: "Moi", inviteCode: "x" } }),
      call(quranSearchRoute.GET, { url: "https://noor.test/api/quran/search?q=lumiere" }),
    ];
    for (const result of await Promise.all(attempts)) expect(result.status).toBe(401);
  });
});

describe("Sara, propriétaire : création du cercle", () => {
  it("un compte quelconque ne peut pas ouvrir le cercle tant qu'il n'a pas de propriétaire", async () => {
    signInAs(mal);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "Mal", inviteCode: "" } });
    expect(result.status).toBe(403);
    expect(await db.select().from(members)).toHaveLength(0);
  });

  it("même avec OWNER_EMAIL, l'e-mail doit être confirmé (anti-usurpation)", async () => {
    const unconfirmed = await newUser(client, "sara@noor.test.fake", false);
    process.env.OWNER_EMAIL = unconfirmed.email;
    signInAs(unconfirmed);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "Fausse Sara" } });
    expect(result.status).toBe(403);
    expect(result.json.error).toMatch(/Confirmez/);
    process.env.OWNER_EMAIL = "Sara@Noor.test";
  });

  it("Sara (e-mail OWNER_EMAIL confirmé) crée le cercle et devient propriétaire", async () => {
    signInAs(sara);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "  Sara  " } });
    expect(result.status).toBe(201);
    expect(result.json.role).toBe("owner");
    const [row] = await db.select().from(settings);
    expect(row.inviteCode).toMatch(/^[A-Z2-9]{10}$/);
    ids.sara = await memberIdOf(sara);
  });

  it("rejouer l'inscription est sans effet (idempotent)", async () => {
    signInAs(sara);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "Sara" } });
    expect(result.status).toBe(200);
    expect(await db.select().from(members)).toHaveLength(1);
  });

  it("Sara lit le code d'invitation et le partage à Amina et Mal", async () => {
    signInAs(sara);
    const result = await call(inviteRoute.GET);
    expect(result.status).toBe(200);
    inviteCode = result.json.formatted;
    expect(inviteCode).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  });
});

describe("Intruse : compte Supabase sans code", () => {
  it("ne peut pas rejoindre avec un mauvais code, ni sans code", async () => {
    signInAs(intruse);
    for (const code of ["AAAAA-AAAAA", "", "' OR 1=1 --"]) {
      const result = await call(joinRoute.POST, { method: "POST", body: { name: "Intruse", inviteCode: code } });
      expect(result.status).toBe(403);
    }
    expect(await db.select().from(members)).toHaveLength(1);
  });

  it("n'est pas membre : dashboard, sessions et export refusés (403)", async () => {
    signInAs(intruse);
    expect((await call(dashboardRoute.GET)).status).toBe(403);
    expect((await call(exportRoute.GET)).status).toBe(403);
    expect((await call(sessionsRoute.POST, { method: "POST", body: tilawa })).status).toBe(403);
    expect((await call(quranSearchRoute.GET, { url: "https://noor.test/api/quran/search?q=lumiere" })).status).toBe(403);
  });

  it("tentative d'usurper le propriétaire après sa création : OWNER_EMAIL ne suffit plus", async () => {
    const clone = await newUser(client, "sara@noor.test.clone");
    process.env.OWNER_EMAIL = clone.email;
    signInAs(clone);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "Sara bis" } });
    expect(result.status).toBe(403); // pas de code => refus ; jamais un second propriétaire
    process.env.OWNER_EMAIL = "Sara@Noor.test";
  });
});

describe("Amina, amie légitime", () => {
  it("rejoint avec le code (casse et tiret tolérés)", async () => {
    signInAs(amina);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "Amina", inviteCode: inviteCode.toLowerCase().replace("-", " ") } });
    expect(result.status).toBe(201);
    expect(result.json.role).toBe("member");
    ids.amina = await memberIdOf(amina);
  });

  it("enregistre une session : les points sont calculés par le serveur avec les règles du cercle", async () => {
    signInAs(amina);
    const result = await call(sessionsRoute.POST, { method: "POST", body: hifz });
    expect(result.status).toBe(201);
    expect(result.json.session.memberId).toBe(ids.amina);
    expect(result.json.session.verseCount).toBe(7);
    expect(result.json.session.points).toBe(7 * 25 + 4 * 5); // 195
    expect(result.json.session.origin).toBe("manual");
  });

  it("voit le tableau de bord du cercle, sans e-mail, identifiant Supabase ni code d'invitation", async () => {
    signInAs(amina);
    const result = await call(dashboardRoute.GET);
    expect(result.status).toBe(200);
    expect(result.json.viewer).toEqual({ memberId: ids.amina, role: "member" });
    expect(result.json.members.map((member: { name: string }) => member.name).sort()).toEqual(["Amina", "Sara"]);
    const raw = result.text;
    for (const secret of [inviteCode.replace("-", ""), amina.id, sara.id, "sara@noor.test", "amina@noor.test", "inviteCode", "userId"]) {
      expect(raw).not.toContain(secret);
    }
    expect(result.headers.get("cache-control")).toContain("no-store");
  });

  it("gère ses repères et sa reprise de lecture", async () => {
    signInAs(amina);
    const created = await call(bookmarksRoute.POST, { method: "POST", body: { surah: 18, ayah: 10, label: "À relire" } });
    expect(created.status).toBe(201);
    const id = String(created.json.bookmark.id);
    expect((await call(bookmarkItemRoute.PATCH, { method: "PATCH", params: { id }, body: { label: "Revu" } })).status).toBe(200);
    expect((await call(progressRoute.POST, { method: "POST", body: { surah: 55, ayah: 16 } })).status).toBe(200);
    expect((await call(bookmarkItemRoute.DELETE, { method: "DELETE", params: { id } })).status).toBe(200);
  });

  it("modifie son propre profil", async () => {
    signInAs(amina);
    const result = await call(memberItemRoute.PATCH, { method: "PATCH", params: { id: String(ids.amina) }, body: { name: "Amina B.", weeklyGoal: 300 } });
    expect(result.status).toBe(200);
    expect(result.json.member.name).toBe("Amina B.");
  });

  it("ne peut PAS régler le cercle, voir le code, ni effacer les exemples (403)", async () => {
    signInAs(amina);
    const body = { circleName: "Coup d'État", weeklyGoal: 1, tilawaRate: 1, hifzRate: 99, masteryBonus: 0 };
    expect((await call(settingsRoute.PATCH, { method: "PATCH", body })).status).toBe(403);
    expect((await call(inviteRoute.GET)).status).toBe(403);
    expect((await call(inviteRoute.POST, { method: "POST" })).status).toBe(403);
    expect((await call(samplesRoute.DELETE, { method: "DELETE" })).status).toBe(403);
    const [row] = await db.select().from(settings);
    expect(row.circleName).toBe("Cercle Noor");
  });
});

describe("Mal, membre malveillant", () => {
  it("rejoint avec le code comme tout le monde", async () => {
    signInAs(mal);
    const result = await call(joinRoute.POST, { method: "POST", body: { name: "Mal", inviteCode } });
    expect(result.status).toBe(201);
    ids.mal = await memberIdOf(mal);
  });

  it("usurpation : memberId, points, origine et id envoyés dans le corps sont ignorés", async () => {
    signInAs(mal);
    const result = await call(sessionsRoute.POST, {
      method: "POST",
      body: { ...tilawa, memberId: ids.sara, points: 999_999, verseCount: 5000, origin: "sample", id: 1, userId: sara.id },
    });
    expect(result.status).toBe(201);
    expect(result.json.session.memberId).toBe(ids.mal); // jamais Sara
    expect(result.json.session.points).toBe(10 * 10); // 10 versets x 10 pts
    expect(result.json.session.verseCount).toBe(10);
    expect(result.json.session.origin).toBe("manual");
  });

  it("repères et progression : toujours écrits pour Mal même avec le memberId d'une autre", async () => {
    signInAs(mal);
    const bookmark = await call(bookmarksRoute.POST, { method: "POST", body: { memberId: ids.sara, surah: 2, ayah: 255, label: "x" } });
    expect(bookmark.json.bookmark.memberId).toBe(ids.mal);
    const progress = await call(progressRoute.POST, { method: "POST", body: { memberId: ids.sara, surah: 3, ayah: 1 } });
    expect(progress.json.progress.memberId).toBe(ids.mal);
  });

  it("ne peut pas modifier ni supprimer les marque-pages d'autrui (404, comme s'ils n'existaient pas)", async () => {
    signInAs(amina);
    const created = await call(bookmarksRoute.POST, { method: "POST", body: { surah: 36, ayah: 1, label: "Amina" } });
    const id = String(created.json.bookmark.id);
    signInAs(mal);
    expect((await call(bookmarkItemRoute.PATCH, { method: "PATCH", params: { id }, body: { label: "piraté" } })).status).toBe(404);
    expect((await call(bookmarkItemRoute.DELETE, { method: "DELETE", params: { id } })).status).toBe(404);
    signInAs(sara); // même le propriétaire : un repère est personnel
    expect((await call(bookmarkItemRoute.DELETE, { method: "DELETE", params: { id } })).status).toBe(404);
  });

  it("ne peut pas supprimer la session d'une autre personne, mais peut supprimer la sienne", async () => {
    signInAs(amina);
    const [aminaSession] = await db.select().from(sessions).where(eq(sessions.memberId, ids.amina));
    signInAs(mal);
    const refused = await call(sessionItemRoute.DELETE, { method: "DELETE", params: { id: String(aminaSession.id) } });
    expect(refused.status).toBe(404);
    expect(await db.select().from(sessions).where(eq(sessions.id, aminaSession.id))).toHaveLength(1);
    const [malSession] = await db.select().from(sessions).where(eq(sessions.memberId, ids.mal));
    expect((await call(sessionItemRoute.DELETE, { method: "DELETE", params: { id: String(malSession.id) } })).status).toBe(200);
  });

  it("ne peut pas modifier ni retirer un autre membre, ni le propriétaire", async () => {
    signInAs(mal);
    expect((await call(memberItemRoute.PATCH, { method: "PATCH", params: { id: String(ids.sara) }, body: { name: "Sara pirate", weeklyGoal: 1 } })).status).toBe(403);
    expect((await call(memberItemRoute.PATCH, { method: "PATCH", params: { id: String(ids.amina) }, body: { name: "Amina pirate", weeklyGoal: 1 } })).status).toBe(403);
    expect((await call(memberItemRoute.DELETE, { method: "DELETE", params: { id: String(ids.sara) } })).status).toBe(403);
    expect((await call(memberItemRoute.DELETE, { method: "DELETE", params: { id: String(ids.amina) } })).status).toBe(403);
    const names = (await db.select({ name: members.name }).from(members)).map((row) => row.name).sort();
    expect(names).toEqual(["Amina B.", "Mal", "Sara"]);
  });

  it("requête venue d'un autre site (CSRF) : refusée même avec une session valide", async () => {
    signInAs(mal);
    const result = await call(sessionsRoute.POST, { method: "POST", body: tilawa, headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" } });
    expect(result.status).toBe(403);
  });

  it("données invalides : toutes rejetées proprement (400), jamais d'erreur 500", async () => {
    signInAs(mal);
    const bad = [
      { ...tilawa, startSurah: 0 },
      { ...tilawa, startSurah: 115, endSurah: 115 },
      { ...tilawa, endAyah: 9999 },
      { ...tilawa, startAyah: 10, endAyah: 2 },
      { ...tilawa, kind: "admin" },
      { ...tilawa, kind: undefined },
      { ...tilawa, minutes: -5 },
      { ...tilawa, minutes: 100_000 },
      { ...tilawa, minutes: "abc" },
      { ...hifz, mastery: 9 },
      { ...hifz, mastery: undefined },
      { ...tilawa, startSurah: 2, startAyah: 1, endSurah: 7, endAyah: 206 }, // > 1000 versets
      { ...tilawa, startSurah: "1; DROP TABLE sessions" },
      { ...tilawa, occurredAt: "pas une date" },
      { ...tilawa, occurredAt: new Date(Date.now() + 30 * 86_400_000).toISOString() },
      { ...tilawa, occurredAt: new Date(Date.now() - 800 * 86_400_000).toISOString() },
    ];
    for (const body of bad) {
      const result = await call(sessionsRoute.POST, { method: "POST", body });
      expect(result.status, JSON.stringify(body)).toBe(400);
    }
    expect((await call(sessionsRoute.POST, { method: "POST", rawBody: "{pas du json" })).status).toBe(400);
    expect((await call(sessionsRoute.POST, { method: "POST", rawBody: "[1,2,3]" })).status).toBe(400);
    expect((await call(bookmarksRoute.POST, { method: "POST", body: { surah: 1, ayah: 8 } })).status).toBe(400);
    expect((await call(progressRoute.POST, { method: "POST", body: { surah: "x", ayah: 1 } })).status).toBe(400);
    expect((await call(bookmarkItemRoute.DELETE, { method: "DELETE", params: { id: "1 OR 1=1" } })).status).toBe(400);
    expect((await call(sessionItemRoute.DELETE, { method: "DELETE", params: { id: "-4" } })).status).toBe(400);
  });

  it("texte hostile : stocké tel quel (jamais interprété), tronqué à 500 caractères ; l'export CSV neutralise les formules", async () => {
    signInAs(mal);
    const note = `=HYPERLINK("http://evil","clic")${"x".repeat(600)}`;
    const created = await call(sessionsRoute.POST, { method: "POST", body: { ...tilawa, note } });
    expect(created.status).toBe(201);
    expect(created.json.session.note).toHaveLength(500);
    const csv = await call(exportRoute.GET);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain(`"'=HYPERLINK(""http://evil"",""clic"")`);
    expect(csv.text).not.toContain(`,"=HYPERLINK`);
    expect(csv.headers.get("content-disposition")).toMatch(/filename="[^"]+\.csv"$/);
  });

  it("spam : au plus MAX_SESSIONS_PER_DAY sessions par 24 h (429 ensuite)", async () => {
    signInAs(mal);
    const [{ count }] = (await client.query<{ count: number }>("select count(*)::int as count from sessions where member_id = $1", [ids.mal])).rows;
    let created = count;
    let status = 201;
    while (created < MAX_SESSIONS_PER_DAY) {
      status = (await call(sessionsRoute.POST, { method: "POST", body: tilawa })).status;
      expect(status).toBe(201);
      created += 1;
    }
    expect((await call(sessionsRoute.POST, { method: "POST", body: tilawa })).status).toBe(429);
    // Amina n'est pas pénalisée par le quota de Mal.
    signInAs(amina);
    expect((await call(sessionsRoute.POST, { method: "POST", body: tilawa })).status).toBe(201);
  });
});

describe("Sara, propriétaire : modération et règles", () => {
  it("supprime la session d'un autre membre (modération)", async () => {
    signInAs(sara);
    const [target] = await db.select().from(sessions).where(eq(sessions.memberId, ids.mal)).limit(1);
    expect((await call(sessionItemRoute.DELETE, { method: "DELETE", params: { id: String(target.id) } })).status).toBe(200);
  });

  it("change les règles : les nouvelles sessions les utilisent, les anciennes gardent leurs points", async () => {
    signInAs(amina);
    const before = await db.select().from(sessions).where(eq(sessions.memberId, ids.amina));
    signInAs(sara);
    const update = await call(settingsRoute.PATCH, {
      method: "PATCH",
      body: { circleName: "Cercle des Lumières", weeklyGoal: 700, tilawaRate: 20, hifzRate: 40, masteryBonus: 10 },
    });
    expect(update.status).toBe(200);
    expect(update.json.settings.inviteCode).toBeUndefined(); // le code ne fuit jamais dans la réponse
    signInAs(amina);
    // quota Mal épuisé mais pas celui d'Amina
    const created = await call(sessionsRoute.POST, { method: "POST", body: hifz });
    expect(created.json.session.points).toBe(7 * 40 + 4 * 10);
    const after = await db.select().from(sessions).where(eq(sessions.id, before[0].id));
    expect(after[0].points).toBe(before[0].points);
  });

  it("refuse des règles incohérentes (hifz <= tilawa, valeurs hors limites ou non entières)", async () => {
    signInAs(sara);
    const base = { circleName: "Cercle", weeklyGoal: 500, tilawaRate: 10, hifzRate: 25, masteryBonus: 5 };
    for (const patch of [{ hifzRate: 10 }, { hifzRate: 5 }, { weeklyGoal: 0 }, { weeklyGoal: 7000 }, { tilawaRate: 500, hifzRate: 600 }, { masteryBonus: -1 }, { masteryBonus: "abc" }, { circleName: "   " }, { weeklyGoal: 1.5 }]) {
      const result = await call(settingsRoute.PATCH, { method: "PATCH", body: { ...base, ...patch } });
      expect(result.status, JSON.stringify(patch)).toBe(400);
    }
  });

  it("n'édite pas le profil d'un autre membre (chacun le sien), ni ne se retire elle-même", async () => {
    signInAs(sara);
    expect((await call(memberItemRoute.PATCH, { method: "PATCH", params: { id: String(ids.amina) }, body: { name: "Renommée", weeklyGoal: 5 } })).status).toBe(403);
    expect((await call(memberItemRoute.DELETE, { method: "DELETE", params: { id: String(ids.sara) } })).status).toBe(400);
  });

  it("régénère le code : l'ancien ne marche plus", async () => {
    signInAs(sara);
    const rotated = await call(inviteRoute.POST, { method: "POST" });
    expect(rotated.status).toBe(200);
    expect(rotated.json.formatted).not.toBe(inviteCode);
    const late = await newUser(client, "retardataire@noor.test");
    signInAs(late);
    expect((await call(joinRoute.POST, { method: "POST", body: { name: "Retard", inviteCode } })).status).toBe(403);
    expect((await call(joinRoute.POST, { method: "POST", body: { name: "Retard", inviteCode: rotated.json.formatted } })).status).toBe(201);
    inviteCode = rotated.json.formatted;
  });

  it("le cercle est limité à 8 membres (le 9e reçoit 409)", async () => {
    const [{ count }] = (await client.query<{ count: number }>("select count(*)::int as count from members")).rows;
    for (let index = count; index < MAX_MEMBERS; index += 1) {
      const friend = await newUser(client, `ami${index}@noor.test`);
      signInAs(friend);
      expect((await call(joinRoute.POST, { method: "POST", body: { name: `Ami ${index}`, inviteCode } })).status).toBe(201);
    }
    const ninth = await newUser(client, "neuvieme@noor.test");
    signInAs(ninth);
    expect((await call(joinRoute.POST, { method: "POST", body: { name: "Neuvième", inviteCode } })).status).toBe(409);
  });

  it("retire Mal : ses données partent avec lui (cascade) ; Amina garde les siennes", async () => {
    signInAs(sara);
    const removed = await call(memberItemRoute.DELETE, { method: "DELETE", params: { id: String(ids.mal) } });
    expect(removed.status).toBe(200);
    expect(await db.select().from(sessions).where(eq(sessions.memberId, ids.mal))).toHaveLength(0);
    expect((await db.select().from(sessions).where(eq(sessions.memberId, ids.amina))).length).toBeGreaterThan(0);
    // Mal, toujours connecté à Supabase, n'est plus membre : plus aucun accès.
    signInAs(mal);
    expect((await call(dashboardRoute.GET)).status).toBe(403);
    expect((await call(sessionsRoute.POST, { method: "POST", body: tilawa })).status).toBe(403);
  });

  it("efface les sessions d'exemple d'un ancien cercle (et seulement elles)", async () => {
    await db.insert(sessions).values({ memberId: ids.amina, kind: "tilawa", startSurah: 1, startAyah: 1, endSurah: 1, endAyah: 3, verseCount: 3, points: 30, origin: "sample" });
    signInAs(sara);
    const before = (await db.select().from(sessions)).length;
    const result = await call(samplesRoute.DELETE, { method: "DELETE" });
    expect(result.status).toBe(200);
    expect(result.json.deleted).toBe(1);
    expect((await db.select().from(sessions)).length).toBe(before - 1);
  });
});

describe("Concurrence : un seul propriétaire", () => {
  it("deux comptes qui se déclarent propriétaire en même temps : un seul gagne", async () => {
    const race = await freshWorld();
    const first = await newUser(race, "p1@noor.test");
    const second = await newUser(race, "p2@noor.test");
    process.env.OWNER_EMAIL = "p1@noor.test";
    const { joinCircle } = await import("@/lib/circle");
    const attempt = (user: TestUser) =>
      joinCircle({ userId: user.id, email: user.email, emailConfirmed: true, name: user.email, inviteCode: "", ownerEmail: "p1@noor.test" });
    const [a, b] = await Promise.all([attempt(first), attempt(second)]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const owners = await db.select().from(members).where(eq(members.role, "owner"));
    expect(owners).toHaveLength(1);
    process.env.OWNER_EMAIL = "Sara@Noor.test";
  });

  it("la base elle-même refuse un second propriétaire (index unique partiel)", async () => {
    const solo = await freshWorld();
    const user = await newUser(solo, "o1@noor.test");
    const user2 = await newUser(solo, "o2@noor.test");
    await db.insert(members).values({ userId: user.id, role: "owner", name: "A", slug: "a" });
    await expect(db.insert(members).values({ userId: user2.id, role: "owner", name: "B", slug: "b" })).rejects.toThrow();
  });
});
