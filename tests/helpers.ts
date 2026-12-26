// Shared set up: a pretend cookie jar in place of next/headers, a throwaway
// data folder and throwaway passwords. No server, browser or database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, mock } from "node:test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

export const jar = new Map<string, string>();

mock.module("next/headers", {
  namedExports: {
    cookies: async () => ({
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
      set: (name: string, value: string) => void jar.set(name, value),
      delete: (name: string) => void jar.delete(name),
    }),
  },
});

export const dataDir = mkdtempSync(join(tmpdir(), "listings-test-"));
process.env.LISTINGS_DATA_DIR = dataDir;
process.env.LISTINGS_ENABLED = "on";
after(() => rmSync(dataDir, { recursive: true, force: true }));

export const { ACCOUNTS } = await import("../lib/accounts");
export const { openStore } = await import("../lib/store");
export const auth = await import("../lib/auth");
export const app = await import("../lib/app");
export const actions = await import("../app/actions");
export const { SESSION_COOKIE } = await import("../lib/session-cookie");

export const store = openStore(dataDir);

export const passwords = new Map<string, string>(ACCOUNTS.map((a) => [a.username, randomUUID()]));
for (const [username, password] of passwords) auth.setPassword(store, username, password);

export function tokenFor(username: string): string {
  const token = auth.signIn(store, username, passwords.get(username)!);
  assert.ok(token, `${username} could not sign in`);
  return token;
}

export function signInAs(username: string): string {
  const token = tokenFor(username);
  jar.set(SESSION_COOKIE, token);
  return token;
}

export function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

export const goodListing = {
  address: "7 Pretend Pickle Lane",
  price: "450000",
  beds: "3",
  baths: "1.5",
  status: "active",
  agent: "agent-1",
};

/** The path a page or action redirected to, or fails if it did not redirect. */
export async function redirectOf(run: () => Promise<unknown>): Promise<string> {
  try {
    await run();
  } catch (error) {
    const digest = (error as { digest?: string }).digest ?? "";
    if (digest.startsWith("NEXT_REDIRECT")) return digest.split(";")[2]!;
    throw error;
  }
  assert.fail("expected a redirect");
}

export async function render(page: ReactNode | Promise<ReactNode>): Promise<string> {
  return renderToStaticMarkup(await page);
}
