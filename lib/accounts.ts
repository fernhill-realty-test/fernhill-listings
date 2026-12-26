// The five staff accounts. Usernames are roles, not names. No passwords here.
export type Role = "admin" | "agent";
export type Account = { username: string; label: string; role: Role };

export const ACCOUNTS: readonly Account[] = [
  { username: "managing-broker", label: "Managing broker", role: "admin" },
  { username: "office-admin", label: "Office admin", role: "admin" },
  { username: "agent-1", label: "Agent 1", role: "agent" },
  { username: "agent-2", label: "Agent 2", role: "agent" },
  { username: "marketing-coordinator", label: "Marketing coordinator", role: "agent" },
];

export function findAccount(username: string): Account | undefined {
  return ACCOUNTS.find((a) => a.username === username);
}
