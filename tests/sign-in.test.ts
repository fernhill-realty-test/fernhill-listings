// Card tests 1 and 2.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { ACCOUNTS, SESSION_COOKIE, actions, app, auth, form, jar, passwords, redirectOf, store } from "./helpers";

test("each of the five accounts signs in with its password and can sign out", async () => {
  for (const [username, password] of passwords) {
    jar.clear();
    assert.equal(await redirectOf(() => actions.signInAction({}, form({ username, password }))), "/");
    const token = jar.get(SESSION_COOKIE)!;
    assert.equal(app.listListings(token, "").length, 20);
    assert.equal(await redirectOf(() => actions.signOutAction()), "/sign-in");
    assert.equal(jar.has(SESSION_COOKIE), false);
    assert.throws(() => app.listListings(token, ""), app.AccessError);
  }
});

test("a wrong password and an unknown username give the same message", async () => {
  jar.clear();
  const wrong = await actions.signInAction({}, form({ username: "agent-1", password: randomUUID() }));
  const unknown = await actions.signInAction({}, form({ username: "nobody", password: randomUUID() }));
  const otherUsers = await actions.signInAction({}, form({ username: "agent-1", password: passwords.get("agent-2")! }));
  assert.ok(wrong.error);
  assert.equal(unknown.error, wrong.error);
  assert.equal(otherUsers.error, wrong.error);
  assert.equal(jar.size, 0);
});

test("a session older than 12 hours is refused", () => {
  const start = Date.now();
  const token = auth.signIn(store, "agent-1", passwords.get("agent-1")!, start)!;
  const hour = 60 * 60 * 1000;
  assert.equal(auth.accountFor(store, token, start + 12 * hour - 1000)?.username, "agent-1");
  assert.equal(auth.accountFor(store, token, start + 12 * hour), null);
});

test("exactly five accounts, two admins and three agents", () => {
  const byRole = (role: string) => ACCOUNTS.filter((a) => a.role === role).map((a) => a.username).sort();
  assert.equal(ACCOUNTS.length, 5);
  assert.deepEqual(byRole("admin"), ["managing-broker", "office-admin"]);
  assert.deepEqual(byRole("agent"), ["agent-1", "agent-2", "marketing-coordinator"]);
});
