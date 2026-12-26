// Sets staff passwords: `npm run set-password` for all five accounts, or
// `npm run set-password -- agent-1` for one. Passwords are typed, never passed
// on the command line, and never shown.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { text } from "node:stream/consumers";
import { ACCOUNTS, findAccount } from "../lib/accounts";
import { setPassword } from "../lib/auth";
import { appStore, dataFolder } from "../lib/config";

/** Asks one question at a time, hiding what is typed. */
async function prompter(): Promise<{ ask(question: string): Promise<string>; close(): void }> {
  if (!process.stdin.isTTY) {
    const lines = (await text(process.stdin)).split(/\r?\n/);
    return { ask: async () => lines.shift() ?? "", close: () => {} };
  }
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const reader = createInterface({ input: process.stdin, output: silent, terminal: true });
  reader.on("SIGINT", () => process.exit(130));
  return {
    ask: (question) =>
      new Promise((answer) => {
        process.stdout.write(question);
        reader.question("", (typed) => {
          process.stdout.write("\n");
          answer(typed);
        });
      }),
    close: () => reader.close(),
  };
}

async function main() {
  const only = process.argv[2];
  if (only && !findAccount(only)) {
    throw new Error(`Unknown username. Use one of: ${ACCOUNTS.map((a) => a.username).join(", ")}.`);
  }
  const usernames = only ? [only] : ACCOUNTS.map((a) => a.username);
  const prompt = await prompter();
  try {
    console.log(`Saving to ${dataFolder()}. Leave a password empty to skip that account.`);
    for (const username of usernames) {
      const password = await prompt.ask(`New password for ${username}: `);
      if (!password) {
        console.log(`Skipped ${username}.`);
        continue;
      }
      if ((await prompt.ask("Type it again: ")) !== password) {
        throw new Error(`The two did not match. ${username} was not changed.`);
      }
      setPassword(appStore(), username, password);
      console.log(`Password set for ${username}.`);
    }
  } finally {
    prompt.close();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
