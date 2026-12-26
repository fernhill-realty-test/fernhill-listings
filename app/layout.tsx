import type { ReactNode } from "react";
import { accountFor } from "../lib/auth";
import { appStore, listingsEnabled } from "../lib/config";
import { sessionToken } from "../lib/session-cookie";
import { signOutAction } from "./actions";

// Never built ahead of time: the switch and the listings are read on each visit.
export const dynamic = "force-dynamic";

export const metadata = { title: "Fernhill Listings" };

export default async function Layout({ children }: { children: ReactNode }) {
  const enabled = listingsEnabled();
  const account = enabled ? accountFor(appStore(), await sessionToken()) : null;
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: "60rem", margin: "2rem auto", padding: "0 1rem" }}>
        {account && (
          <form action={signOutAction} style={{ textAlign: "right" }}>
            Signed in as {account.label} <button type="submit">Sign out</button>
          </form>
        )}
        <main>{enabled ? children : <p>The app is not switched on.</p>}</main>
      </body>
    </html>
  );
}
