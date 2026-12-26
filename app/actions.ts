"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AccessError, addListing, editListing, requireAccount, saveNote } from "../lib/app";
import { SESSION_MS, signIn, signOut } from "../lib/auth";
import { appStore, listingsEnabled } from "../lib/config";
import { FIELDS, type ListingInput } from "../lib/listing-rules";
import { SESSION_COOKIE, sessionToken } from "../lib/session-cookie";

export type SignInState = { error?: string };
export type ListingState = { error?: string; values?: ListingInput };

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

const listingInput = (form: FormData) =>
  Object.fromEntries(FIELDS.map((name) => [name, text(form, name)])) as ListingInput;

/** The session token, once the switch and the session have both been checked. */
async function allowedToken(): Promise<string> {
  const token = await sessionToken();
  try {
    requireAccount(token);
  } catch (error) {
    if (!(error instanceof AccessError)) throw error;
    redirect(error.reason === "off" ? "/" : "/sign-in");
  }
  return token!;
}

export async function signInAction(_previous: SignInState, form: FormData): Promise<SignInState> {
  if (!listingsEnabled()) redirect("/");
  const token = signIn(appStore(), text(form, "username").trim(), text(form, "password"));
  if (!token) return { error: "That username or password is not right." };
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
  redirect("/");
}

export async function signOutAction(): Promise<void> {
  const token = await sessionToken();
  if (token) signOut(appStore(), token);
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/sign-in");
}

export async function addListingAction(_previous: ListingState, form: FormData): Promise<ListingState> {
  const token = await allowedToken();
  const values = listingInput(form);
  const saved = addListing(token, values);
  if (!saved.ok) return { error: saved.error, values };
  redirect(`/listings/${saved.listing.id}`);
}

export async function editListingAction(id: string, _previous: ListingState, form: FormData): Promise<ListingState> {
  const token = await allowedToken();
  const values = listingInput(form);
  const saved = editListing(token, id, values);
  if (!saved.ok) return { error: saved.error, values };
  redirect(`/listings/${saved.listing.id}`);
}

export async function saveNoteAction(id: string, form: FormData): Promise<void> {
  const token = await allowedToken();
  const saved = saveNote(token, id, text(form, "note"));
  redirect(saved.ok ? `/listings/${saved.listing.id}?saved=1` : "/");
}
