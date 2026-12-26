// Every way to see or change a listing. Each one checks the feature switch and
// the session first, so the server refuses even if a screen forgets to.
import { randomUUID } from "node:crypto";
import type { Account, Role } from "./accounts";
import { accountFor } from "./auth";
import { appStore, listingsEnabled } from "./config";
import { checkListing, type Listing, type ListingInput } from "./listing-rules";

export class AccessError extends Error {
  constructor(readonly reason: "off" | "signed_out") {
    super(reason === "off" ? "The app is not switched on." : "Sign in first.");
  }
}

// Both roles can do the same things for now (card decision 1).
const MAY_VIEW_AND_EDIT: readonly Role[] = ["admin", "agent"];

export function requireAccount(token: string | undefined): Account {
  if (!listingsEnabled()) throw new AccessError("off");
  const account = accountFor(appStore(), token);
  if (!account || !MAY_VIEW_AND_EDIT.includes(account.role)) throw new AccessError("signed_out");
  return account;
}

export type Saved = { ok: true; listing: Listing } | { ok: false; error: string };
const GONE: Saved = { ok: false, error: "That listing does not exist." };

export function listListings(token: string | undefined, search: string): Listing[] {
  requireAccount(token);
  const wanted = search.trim().toLowerCase();
  return appStore().read().listings.filter((l) => l.address.toLowerCase().includes(wanted));
}

export function getListing(token: string | undefined, id: string): Listing | undefined {
  requireAccount(token);
  return appStore().read().listings.find((l) => l.id === id);
}

export function addListing(token: string | undefined, input: ListingInput): Saved {
  requireAccount(token);
  const checked = checkListing(input);
  if (!checked.ok) return checked;
  const listing: Listing = { ...checked.value, id: randomUUID(), note: "" };
  appStore().update((data) => void data.listings.push(listing));
  return { ok: true, listing };
}

export function editListing(token: string | undefined, id: string, input: ListingInput): Saved {
  requireAccount(token);
  const checked = checkListing(input);
  if (!checked.ok) return checked;
  return appStore().update((data): Saved => {
    const listing = data.listings.find((l) => l.id === id);
    if (!listing) return GONE;
    Object.assign(listing, checked.value);
    return { ok: true, listing };
  });
}

export function saveNote(token: string | undefined, id: string, note: string): Saved {
  requireAccount(token);
  return appStore().update((data): Saved => {
    const listing = data.listings.find((l) => l.id === id);
    if (!listing) return GONE;
    // Forms send line breaks as two characters; keep them as one.
    listing.note = note.replace(/\r\n/g, "\n");
    return { ok: true, listing };
  });
}
