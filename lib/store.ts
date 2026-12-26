// The one local file that keeps the listings, the scrambled passwords and the
// sign in sessions. It is read afresh every time, so every copy of the app sees
// the same thing.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Listing } from "./listing-rules";
import { SEED_LISTINGS } from "./seed";

export type Data = {
  listings: Listing[];
  passwords: Record<string, string>;
  sessions: Record<string, { username: string; expiresAt: number }>;
};

export type Store = {
  read(): Data;
  /** Changes the data and saves it, one change at a time. */
  update<T>(change: (data: Data) => T): T;
};

const WAIT_MS = 5000;
const pause = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function openStore(folder: string): Store {
  const file = join(folder, "listings.json");
  const lock = `${file}.lock`;

  /** Runs `work` while no other copy of the app is saving. */
  function locked<T>(work: () => T): T {
    mkdirSync(folder, { recursive: true });
    const giveUp = Date.now() + WAIT_MS;
    for (;;) {
      try {
        closeSync(openSync(lock, "wx"));
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        if (Date.now() > giveUp) {
          throw new Error(`The data file is locked. If the app is not running, delete ${lock} and try again.`);
        }
        pause(10);
      }
    }
    try {
      return work();
    } finally {
      rmSync(lock, { force: true });
    }
  }

  // Written beside the file and then swapped in, so a stop part way through
  // never leaves half a file. Only this computer's user can read it.
  function write(data: Data): void {
    writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2), { mode: 0o600 });
    renameSync(`${file}.tmp`, file);
  }

  const load = () => JSON.parse(readFileSync(file, "utf8")) as Data;

  // A new store starts with the invented listings. An existing file is left alone.
  function start(): void {
    if (existsSync(file)) return;
    write({ listings: SEED_LISTINGS.map((l) => ({ ...l })), passwords: {}, sessions: {} });
  }

  return {
    read() {
      if (!existsSync(file)) locked(start);
      return load();
    },
    update(change) {
      return locked(() => {
        start();
        const data = load();
        const result = change(data);
        write(data);
        return result;
      });
    },
  };
}
