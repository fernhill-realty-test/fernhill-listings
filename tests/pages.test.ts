// Card tests 4, 5 and 6: the listings page, search and the listing page.
import assert from "node:assert/strict";
import { test } from "node:test";
import { actions, app, form, redirectOf, render, signInAs, store } from "./helpers";

const { default: ListPage } = await import("../app/page");
const { default: ListingPage } = await import("../app/listings/[id]/page");

const known = [
  { id: "k1", address: "12 Marmalade Fox Lane", price: 525000, beds: 3, baths: 2, status: "active", agent: "managing-broker", note: "" },
  { id: "k2", address: "48 Teacup Heron Road", price: 1250000, beds: 4, baths: 2.5, status: "pending", agent: "agent-1", note: "" },
  { id: "k3", address: "9 Button Moss Court", price: 99000, beds: 0, baths: 1, status: "sold", agent: "agent-2", note: "" },
] as const;
store.update((data) => void (data.listings = known.map((l) => ({ ...l }))));
const token = signInAs("agent-1");

const list = (q?: string) => render(ListPage({ searchParams: Promise.resolve(q === undefined ? {} : { q }) }));
const page = (id: string) => render(ListingPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) }));
const sixDetails = [
  ["12 Marmalade Fox Lane", "$525,000", "3", "2", "Active", "Managing broker"],
  ["48 Teacup Heron Road", "$1,250,000", "4", "2.5", "Pending", "Agent 1"],
  ["9 Button Moss Court", "$99,000", "0", "1", "Sold", "Agent 2"],
];

test("the listings page shows all six details of every listing", async () => {
  const html = await list();
  const rows = html.split("<tr").slice(2);
  assert.equal(rows.length, 3);
  sixDetails.forEach((details, i) => {
    const cells = [...rows[i]!.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, ""));
    assert.deepEqual(cells, details);
  });
});

test("search finds any part of the address, in capitals or not", () => {
  const found = (q: string) => app.listListings(token, q).map((l) => l.id);
  assert.deepEqual(found("teacup"), ["k2"]);
  assert.deepEqual(found("mOsS cOuRt"), ["k3"]);
  assert.deepEqual(found("   FOX   "), ["k1"]);
  assert.deepEqual(found("o"), ["k1", "k2", "k3"]);
  assert.deepEqual(found(""), ["k1", "k2", "k3"]);
  assert.deepEqual(found("   "), ["k1", "k2", "k3"]);
  assert.deepEqual(found("zebra"), []);
});

test("the listings page shows the search result, or says there is none", async () => {
  const one = await list("  HERON ");
  assert.match(one, /48 Teacup Heron Road/);
  assert.doesNotMatch(one, /Marmalade|Button Moss/);
  assert.match(await list("zebra"), /No listings match/);
  assert.doesNotMatch(await list(""), /No listings match/);
});

test("the listing page shows the six details and a notes box", async () => {
  const html = await page("k2");
  for (const detail of sixDetails[1]!) assert.ok(html.includes(detail), detail);
  assert.match(html, /<textarea[^>]*name="note"/);
  assert.match(html, /Do not enter client or seller details/);
});

test("a saved note is there when read again, and HTML in it does not run", async () => {
  const note = "Roof done.\n<script>alert(1)</script></textarea><img src=x onerror=alert(2)>";
  assert.equal(await redirectOf(() => actions.saveNoteAction("k1", form({ note }))), "/listings/k1?saved=1");
  assert.equal(app.getListing(token, "k1")!.note, note);
  const html = await page("k1");
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert|<img src=x/);
});

test("an unknown listing is not found", async () => {
  await assert.rejects(page("nope"), (e: { digest?: string }) => /404/.test(e.digest ?? ""));
});
