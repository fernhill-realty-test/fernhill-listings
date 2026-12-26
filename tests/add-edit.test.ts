// Card test 7: adding and editing.
import assert from "node:assert/strict";
import { test } from "node:test";
import { actions, app, form, goodListing, redirectOf, render, signInAs, store } from "./helpers";

const { default: NewPage } = await import("../app/listings/new/page");
const { default: EditPage } = await import("../app/listings/[id]/edit/page");

const listings = () => JSON.stringify(store.read().listings);

for (const [user, othersAgent] of [["office-admin", "agent-2"], ["agent-1", "agent-2"]] as const) {
  test(`${user} adds a listing and edits one that is not theirs`, async () => {
    const token = signInAs(user);
    const to = await redirectOf(() => actions.addListingAction({}, form(goodListing)));
    const added = app.getListing(token, to.split("/")[2]!)!;
    assert.equal(added.address, goodListing.address);
    assert.equal(added.price, 450000);
    assert.equal(added.baths, 1.5);

    const theirs = app.listListings(token, "").find((l) => l.agent === othersAgent)!;
    app.saveNote(token, theirs.id, "keep me");
    await redirectOf(() => actions.editListingAction(theirs.id, {}, form({ ...goodListing, status: "sold", agent: othersAgent })));
    const edited = app.getListing(token, theirs.id)!;
    assert.equal(edited.status, "sold");
    assert.equal(edited.address, goodListing.address);
    assert.equal(edited.note, "keep me");
  });
}

const bad: [keyof typeof goodListing, string][] = [
  ["address", ""], ["address", "   "],
  ["price", ""], ["price", "0"], ["price", "-5"], ["price", "100.5"], ["price", "lots"], ["price", "1e6"], ["price", "99999999999999999999"],
  ["beds", ""], ["beds", "-1"], ["beds", "many"],
  ["baths", ""], ["baths", "-0.5"], ["baths", "NaN"], ["baths", "Infinity"],
  ["status", ""], ["status", "rented"],
  ["agent", ""], ["agent", "office-admin"], ["agent", "marketing-coordinator"], ["agent", "nobody"],
];

test("each bad value is refused with a message and nothing is saved", async () => {
  signInAs("agent-2");
  const id = store.read().listings[0]!.id;
  for (const [field, value] of bad) {
    const fields = { ...goodListing, [field]: value };
    const before = listings();
    for (const run of [
      () => actions.addListingAction({}, form(fields)),
      () => actions.editListingAction(id, {}, form(fields)),
    ]) {
      const state = await run();
      assert.ok(state.error, `${field}=${JSON.stringify(value)} was accepted`);
      assert.deepEqual(state.values, fields, "what was typed is kept in the form");
    }
    assert.equal(listings(), before);
  }
});

test("the managing broker, agent-1 and agent-2 are each accepted as listing agent", async () => {
  signInAs("agent-2");
  const id = store.read().listings[0]!.id;
  for (const agent of ["managing-broker", "agent-1", "agent-2"]) {
    await redirectOf(() => actions.addListingAction({}, form({ ...goodListing, agent })));
    await redirectOf(() => actions.editListingAction(id, {}, form({ ...goodListing, agent })));
    assert.equal(store.read().listings[0]!.agent, agent);
  }
});

test("the add and edit forms offer exactly the three listing agents", async () => {
  signInAs("office-admin");
  const id = store.read().listings[0]!.id;
  for (const html of [await render(NewPage()), await render(EditPage({ params: Promise.resolve({ id }) }))]) {
    const select = html.match(/<select[^>]*name="agent"[^>]*>(.*?)<\/select>/)![1]!;
    const offered = [...select.matchAll(/<option[^>]*value="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(offered, ["managing-broker", "agent-1", "agent-2"]);
  }
});

test("editing a listing that does not exist saves nothing", async () => {
  signInAs("agent-2");
  const before = listings();
  const state = await actions.editListingAction("nope", {}, form(goodListing));
  assert.ok(state.error);
  assert.equal(listings(), before);
});
