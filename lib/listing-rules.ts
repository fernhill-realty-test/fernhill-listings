// What a listing is, and the checks every typed listing must pass.
import { findAccount } from "./accounts";

export const STATUSES = ["active", "pending", "sold"] as const;
export type Status = (typeof STATUSES)[number];

export const LISTING_AGENTS = ["managing-broker", "agent-1", "agent-2"] as const;
export type ListingAgent = (typeof LISTING_AGENTS)[number];

export type ListingDetails = {
  address: string;
  price: number;
  beds: number;
  baths: number;
  status: Status;
  agent: ListingAgent;
};
export type Listing = ListingDetails & { id: string; note: string };

export const FIELDS = ["address", "price", "beds", "baths", "status", "agent"] as const;
export type ListingInput = Record<(typeof FIELDS)[number], string>;

export type Checked = { ok: true; value: ListingDetails } | { ok: false; error: string };

const WHOLE = /^\d+$/;
const NUMBER = /^\d+(\.\d+)?$/;

export function checkListing(input: ListingInput): Checked {
  const address = input.address.trim();
  const price = input.price.trim();
  const beds = input.beds.trim();
  const baths = input.baths.trim();
  const status = STATUSES.find((s) => s === input.status);
  const agent = LISTING_AGENTS.find((a) => a === input.agent);

  const problems: string[] = [];
  if (!address) problems.push("Enter an address.");
  if (!WHOLE.test(price) || !Number.isSafeInteger(Number(price)) || Number(price) <= 0) {
    problems.push("Enter the price in whole dollars above zero, using digits only.");
  }
  if (!NUMBER.test(beds) || !Number.isFinite(Number(beds))) problems.push("Enter beds as zero or more.");
  if (!NUMBER.test(baths) || !Number.isFinite(Number(baths))) problems.push("Enter baths as zero or more.");
  if (!status) problems.push("Choose a status: active, pending or sold.");
  if (!agent) problems.push("Choose a listing agent from the list.");

  if (problems.length || !status || !agent) return { ok: false, error: problems.join(" ") };
  return {
    ok: true,
    value: { address, price: Number(price), beds: Number(beds), baths: Number(baths), status, agent },
  };
}

export const formatPrice = (price: number) => `$${price.toLocaleString("en-CA")}`;
export const statusLabel = (status: Status) => status[0]!.toUpperCase() + status.slice(1);
export const agentLabel = (agent: ListingAgent) => findAccount(agent)!.label;
