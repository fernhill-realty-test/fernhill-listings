# fernhill-listings

Code for Fernhill Realty. Work happens on a branch for each card, and reaches main only when Lachlan releases it.

A staff only listings app: sign in, search listings by address, open one, keep a note on it, and add or edit listings. It starts with 20 invented listings.

This version is for trying out on one computer. It keeps everything in a local file, which would not keep its changes on Vercel. Do not put it on the internet, and do not use it for real work, until it has moved to a database.

## Install

You need Node 24 or newer.

```
npm ci
```

## Set passwords

```
npm run set-password
```

It asks for a password for each of the five accounts, twice, without showing what you type. Leave one empty to skip that account. To set or change just one:

```
npm run set-password -- agent-1
```

The usernames are `managing-broker` and `office-admin` (admins), and `agent-1`, `agent-2` and `marketing-coordinator` (agents). Admins and agents can do the same things for now. An account with no password cannot sign in. There is no reset screen: run the command again. Changing a password does not sign out someone already signed in. A sign in lasts 12 hours, or until the person signs out.

## Run

```
npm run build
LISTINGS_ENABLED=on npm start
```

Then open http://127.0.0.1:3000 on the same computer. The app only listens on that computer. While working on the code, `LISTINGS_ENABLED=on npm run dev` reloads as you edit.

## Switch on and off

The app is on only when `LISTINGS_ENABLED` is exactly `on`. Anything else, or not set, is off.

To switch it off, stop the app (Ctrl and C) and start it again without the setting:

```
npm start
```

Every page then says the app is not switched on. The listings stay in the data file.

## The data file

Listings, notes, scrambled passwords and sign ins are kept in `data/listings.json`. It is never committed. To keep it somewhere else, set `LISTINGS_DATA_DIR` to a folder, the same way for `npm run set-password` and `npm start`.

To back it up, stop the app and copy the file. To go back to the 20 starting listings, stop the app, move the file away and start again. That also removes the passwords, so set them again.

If the app says the data file is locked and no copy of the app or the password command is running, delete `listings.json.lock` in the same folder.

## Undo

1. Quickest: switch the app off, as above.
2. Full undo: Lachlan runs `npm run undo -- FERN FERN-0001 --reason "why"` in the factory. This reverts the release, leaving main with the README and `.gitignore` it had before. Stop the running app too.
3. The data file is outside git, so neither step deletes it. Copy it first if anyone has made edits worth keeping.

## Tests

```
npm test
```

No server, browser, database or network is needed. `npm run typecheck` checks the types.
