// Passwords and sign in sessions. Passwords are kept only as salted scrypt
// hashes, and sessions only as a hash of the token in the person's cookie.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { findAccount, type Account } from "./accounts";
import type { Store } from "./store";

export const SESSION_MS = 12 * 60 * 60 * 1000;

const scramble = (password: string, salt: Buffer) => scryptSync(password, salt, 32);
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

// Checked when there is no stored password, so both refusals take as long.
const NOBODY = `${randomBytes(16).toString("hex")}:${randomBytes(32).toString("hex")}`;

export function setPassword(store: Store, username: string, password: string): void {
  if (!findAccount(username)) throw new Error("There is no account with that username.");
  if (!password) throw new Error("A password cannot be empty.");
  const salt = randomBytes(16);
  const stored = `${salt.toString("hex")}:${scramble(password, salt).toString("hex")}`;
  store.update((data) => void (data.passwords[username] = stored));
}

/** A new session token, or null if the username or password is wrong. */
export function signIn(store: Store, username: string, password: string, now = Date.now()): string | null {
  const known = findAccount(username) ? store.read().passwords[username] : undefined;
  const [salt, hash] = (known ?? NOBODY).split(":");
  const matches = timingSafeEqual(scramble(password, Buffer.from(salt!, "hex")), Buffer.from(hash!, "hex"));
  if (!known || !matches) return null;

  const token = randomBytes(32).toString("hex");
  store.update((data) => {
    for (const [key, session] of Object.entries(data.sessions)) {
      if (session.expiresAt <= now) delete data.sessions[key];
    }
    data.sessions[tokenHash(token)] = { username, expiresAt: now + SESSION_MS };
  });
  return token;
}

/** Who is signed in with this token, or null. */
export function accountFor(store: Store, token: string | undefined, now = Date.now()): Account | null {
  if (!token) return null;
  const session = store.read().sessions[tokenHash(token)];
  if (!session || session.expiresAt <= now) return null;
  return findAccount(session.username) ?? null;
}

export function signOut(store: Store, token: string): void {
  store.update((data) => void delete data.sessions[tokenHash(token)]);
}
