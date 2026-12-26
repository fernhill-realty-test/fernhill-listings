// Card tests 3 and 11: signed out, and switched off.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { SESSION_COOKIE, actions, app, form, goodListing, jar, redirectOf, render, signInAs, store } from "./helpers";

const { default: ListPage } = await import("../app/page");
const { default: ListingPage } = await import("../app/listings/[id]/page");
const { default: NewPage } = await import("../app/listings/new/page");
const { default: EditPage } = await import("../app/listings/[id]/edit/page");
const { default: SignInPage } = await import("../app/sign-in/page");
const { default: Layout } = await import("../app/layout");

const id = store.read().listings[0]!.id;
const params = Promise.resolve({ id });
const search = Promise.resolve({});

async function everythingRefused(token: string | undefined, to: string) {
  const before = JSON.stringify(store.read().listings);
  const calls: (() => unknown)[] = [
    () => app.listListings(token, ""),
    () => app.listListings(token, "a"),
    () => app.getListing(token, id),
    () => app.addListing(token, goodListing),
    () => app.editListing(token, id, goodListing),
    () => app.saveNote(token, id, "changed"),
  ];
  for (const call of calls) assert.throws(call, app.AccessError);

  const pages = [
    () => ListPage({ searchParams: Promise.resolve({ q: "a" }) }),
    () => ListingPage({ params, searchParams: search }),
    () => NewPage(),
    () => EditPage({ params }),
    () => actions.addListingAction({}, form(goodListing)),
    () => actions.editListingAction(id, {}, form(goodListing)),
    () => actions.saveNoteAction(id, form({ note: "changed" })),
  ];
  for (const page of pages) assert.equal(await redirectOf(async () => page()), to);
  assert.equal(JSON.stringify(store.read().listings), before);
}

test("with no session every page and action is refused", async () => {
  jar.clear();
  await everythingRefused(undefined, "/sign-in");
});

test("with a made up session every page and action is refused", async () => {
  jar.set(SESSION_COOKIE, "made-up-session");
  await everythingRefused("made-up-session", "/sign-in");
});

for (const value of ["off", undefined, "", "yes please"]) {
  test(`with LISTINGS_ENABLED ${JSON.stringify(value)} a signed in admin is refused`, async () => {
    process.env.LISTINGS_ENABLED = "on";
    const token = signInAs("office-admin");
    if (value === undefined) delete process.env.LISTINGS_ENABLED;
    else process.env.LISTINGS_ENABLED = value;
    try {
      // The list page has nowhere else to send people, so it shows nothing.
      const list = await render(ListPage({ searchParams: search }));
      assert.equal(list, "");
      for (const page of [ListingPage({ params, searchParams: search }), NewPage(), EditPage({ params }), SignInPage()]) {
        assert.equal(await render(page), "");
      }
      const layout = await render(Layout({ children: "LISTING-CONTENT" }));
      assert.match(layout, /not switched on/);
      assert.doesNotMatch(layout, /LISTING-CONTENT/);

      const before = JSON.stringify(store.read().listings);
      assert.throws(() => app.listListings(token, ""), app.AccessError);
      assert.throws(() => app.getListing(token, id), app.AccessError);
      assert.throws(() => app.addListing(token, goodListing), app.AccessError);
      assert.throws(() => app.editListing(token, id, goodListing), app.AccessError);
      assert.throws(() => app.saveNote(token, id, "changed"), app.AccessError);
      assert.equal(await redirectOf(() => actions.addListingAction({}, form(goodListing))), "/");
      assert.equal(await redirectOf(() => actions.editListingAction(id, {}, form(goodListing))), "/");
      assert.equal(await redirectOf(() => actions.saveNoteAction(id, form({ note: "changed" }))), "/");
      assert.equal(await redirectOf(() => actions.signInAction({}, form({ username: "x", password: randomUUID() }))), "/");
      assert.equal(JSON.stringify(store.read().listings), before);
    } finally {
      process.env.LISTINGS_ENABLED = "on";
    }
  });
}

test("with the switch on, a signed in admin can use every page and action", async () => {
  process.env.LISTINGS_ENABLED = "on";
  signInAs("office-admin");
  assert.match(await render(ListPage({ searchParams: search })), /Listings/);
  assert.match(await render(ListingPage({ params, searchParams: search })), /Notes/);
  assert.match(await render(NewPage()), /<form/);
  assert.match(await render(EditPage({ params })), /<form/);
  assert.match(await redirectOf(() => actions.addListingAction({}, form(goodListing))), /^\/listings\//);
  assert.equal(await redirectOf(() => actions.editListingAction(id, {}, form(goodListing))), `/listings/${id}`);
  assert.equal(await redirectOf(() => actions.saveNoteAction(id, form({ note: "hello" }))), `/listings/${id}?saved=1`);
  assert.match(await render(Layout({ children: "LISTING-CONTENT" })), /LISTING-CONTENT/);
});
