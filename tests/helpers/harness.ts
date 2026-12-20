import type { PGlite } from "@electric-sql/pglite";
import { addAuthUser, createTestDatabase } from "./db";

export type TestUser = { id: string; email: string; emailConfirmed: boolean };

/** État partagé entre les mocks (vi.mock est remonté en haut du fichier : il lit ce conteneur). */
export const world = {
  db: null as unknown,
  user: null as TestUser | null,
};

export async function freshWorld() {
  const { client, db } = await createTestDatabase();
  world.db = db;
  world.user = null;
  return client;
}

export async function newUser(client: PGlite, email: string, emailConfirmed = true): Promise<TestUser> {
  return { id: await addAuthUser(client, email), email, emailConfirmed };
}

export const signInAs = (user: TestUser | null) => {
  world.user = user;
};

type CallOptions = {
  method?: string;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  url?: string;
};

/** Appelle directement un Route Handler Next.js comme le ferait le serveur. */
export async function call(
  // `context: never` accepte les handlers avec ou sans { params } typé.
  handler: (request: Request, context: never) => Promise<Response> | Response,
  options: CallOptions = {},
) {
  const method = options.method ?? "GET";
  const hasBody = options.body !== undefined || options.rawBody !== undefined;
  const request = new Request(options.url ?? "https://noor.test/api/x", {
    method,
    headers: { "content-type": "application/json", host: "noor.test", ...options.headers },
    body: hasBody ? (options.rawBody ?? JSON.stringify(options.body)) : undefined,
  });
  const response = await handler(request, { params: Promise.resolve(options.params ?? {}) } as never);
  const text = await response.text();
  let json: Record<string, any> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    /* corps non JSON (CSV) */
  }
  return { status: response.status, json, text, headers: response.headers };
}
