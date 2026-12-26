// Run at the top of every page. Null while the app is switched off (the layout
// then says so). Sends anyone not signed in to the sign in page.
import { redirect } from "next/navigation";
import { AccessError, requireAccount } from "./app";
import { sessionToken } from "./session-cookie";

export async function pageSession(): Promise<string | null> {
  const token = await sessionToken();
  try {
    requireAccount(token);
  } catch (error) {
    if (!(error instanceof AccessError)) throw error;
    if (error.reason === "off") return null;
    redirect("/sign-in");
  }
  return token!;
}
