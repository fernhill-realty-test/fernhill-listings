// Settings read from the computer each time they are needed.
import { resolve } from "node:path";
import { openStore } from "./store";

/** The feature switch. Off unless LISTINGS_ENABLED is exactly "on". */
export const listingsEnabled = () => process.env.LISTINGS_ENABLED === "on";

export const dataFolder = () => resolve(process.env.LISTINGS_DATA_DIR || "data");

export const appStore = () => openStore(dataFolder());
