// Card tests 8, 9 and 10: the starting listings, the local file and passwords.
import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { ACCOUNTS, app, auth, dataDir, goodListing, openStore, passwords, store, tokenFor } from "./helpers";

const { checkListing } = await import("../lib/listing-rules");
const { SEED_LISTINGS } = await import("../lib/seed");
const root = fileURLToPath(new URL("..", import.meta.url));
const folders: string[] = [];
const newFolder = () => {
  const folder = mkdtempSync(join(tmpdir(), "listings-test-"));
  folders.push(folder);
  return folder;
};
after(() => folders.forEach((f) => rmSync(f, { recursive: true, force: true })));

test("a new store has 20 listings on different streets, each passing the typed checks", () => {
  const listings = openStore(newFolder()).read().listings;
  assert.equal(listings.length, 20);
  assert.equal(new Set(listings.map((l) => l.id)).size, 20);
  assert.equal(new Set(listings.map((l) => l.address)).size, 20);
  for (const l of listings) {
    const result = checkListing({
      address: l.address, price: String(l.price), beds: String(l.beds),
      baths: String(l.baths), status: l.status, agent: l.agent,
    });
    assert.ok(result.ok, l.address);
  }
});

test("starting again after an edit keeps 20 listings and the edit", () => {
  const folder = newFolder();
  const first = openStore(folder);
  const id = first.read().listings[3]!.id;
  first.update((d) => void (d.listings[3]!.address = "1 Edited Way"));
  const again = openStore(folder).read().listings;
  assert.equal(again.length, 20);
  assert.equal(again.find((l) => l.id === id)!.address, "1 Edited Way");
});

test("a listing saved by one copy of the store is read by a new copy", () => {
  const added = app.addListing(tokenFor("agent-1"), goodListing);
  assert.ok(added.ok);
  assert.ok(openStore(dataDir).read().listings.some((l) => l.id === added.listing.id));
});

test("saves made at once by separate processes are all kept", async () => {
  const folder = newFolder();
  openStore(folder).read();
  const code = `
    const { openStore } = await import("./lib/store.ts");
    const store = openStore(process.argv[1]);
    for (let i = 0; i < 20; i++) store.update((d) => void d.listings.push({ ...d.listings[0], id: process.argv[2] + i }));
  `;
  await Promise.all(
    ["a", "b", "c"].map((name) =>
      promisify(execFile)(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code, folder, name], { cwd: root }),
    ),
  );
  assert.equal(openStore(folder).read().listings.length, 80);
  assert.deepEqual(readdirSync(folder), ["listings.json"]);
});

test("git ignores the data file", () => {
  for (const file of ["data/listings.json", "data/listings.json.tmp"]) {
    execFileSync("git", ["check-ignore", "-q", file], { cwd: root });
  }
});

test("the data file never holds a password as typed", () => {
  const raw = readFileSync(join(dataDir, "listings.json"), "utf8");
  for (const password of passwords.values()) assert.ok(!raw.includes(password));
  assert.equal(Object.keys(store.read().passwords).length, 5);
});

test("the committed accounts and seed data have no password field", () => {
  for (const record of [...ACCOUNTS, ...SEED_LISTINGS]) {
    assert.ok(!Object.keys(record).some((k) => /pass|hash|salt|secret/i.test(k)));
  }
});

test("the setup command stores typed passwords scrambled", () => {
  const folder = newFolder();
  const typed = randomUUID();
  const run = (input: string, ...args: string[]) =>
    spawnSync(process.execPath, ["--import", "tsx", "scripts/set-password.ts", ...args], {
      cwd: root, input, encoding: "utf8", env: { ...process.env, LISTINGS_DATA_DIR: folder },
    });
  const good = run(`${typed}\n${typed}\n`, "agent-1");
  assert.equal(good.status, 0, good.stderr);
  assert.ok(!(good.stdout + good.stderr).includes(typed));
  assert.ok(auth.signIn(openStore(folder), "agent-1", typed));
  assert.ok(!readFileSync(join(folder, "listings.json"), "utf8").includes(typed));

  assert.notEqual(run(`${typed}\n${randomUUID()}\n`, "agent-2").status, 0);
  assert.notEqual(run("", "nobody").status, 0);
  assert.deepEqual(Object.keys(openStore(folder).read().passwords), ["agent-1"]);

  const each = ACCOUNTS.map((a) => [a.username, randomUUID()] as const);
  const all = run(each.map(([, made]) => `${made}\n${made}\n`).join(""));
  assert.equal(all.status, 0, all.stderr);
  for (const [username, made] of each) assert.ok(auth.signIn(openStore(folder), username, made), username);
});
