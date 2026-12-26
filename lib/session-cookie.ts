// The cookie holding a person's session token.
import { cookies } from "next/headers";

export const SESSION_COOKIE = "listings_session";

export async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
