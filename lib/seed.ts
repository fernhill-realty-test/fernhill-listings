// Twenty invented listings on invented streets. None of these are real places.
import type { Listing, ListingAgent, Status } from "./listing-rules";

type Row = [string, number, number, number, Status, ListingAgent];

const ROWS: Row[] = [
  ["12 Marmalade Fox Lane", 525000, 3, 2, "active", "managing-broker"],
  ["48 Teacup Heron Road", 1250000, 4, 2.5, "pending", "agent-1"],
  ["9 Button Moss Court", 399000, 2, 1, "sold", "agent-2"],
  ["301 Paper Lantern Crescent", 689000, 3, 2.5, "active", "agent-1"],
  ["77 Sleepy Otter Drive", 459000, 2, 2, "active", "agent-2"],
  ["5 Gingersnap Hollow", 815000, 4, 3, "pending", "managing-broker"],
  ["26 Velvet Turnip Street", 349000, 1, 1, "active", "agent-1"],
  ["140 Clockwork Willow Way", 935000, 5, 3.5, "sold", "agent-2"],
  ["63 Pocket Comet Place", 574000, 3, 1.5, "active", "managing-broker"],
  ["18 Quill and Acorn Lane", 629000, 3, 2, "pending", "agent-1"],
  ["221 Butterscotch Ridge", 1095000, 5, 4, "active", "agent-2"],
  ["4 Lopsided Kettle Close", 289000, 0, 1, "active", "agent-1"],
  ["87 Murmuring Fern Avenue", 742000, 4, 2, "sold", "managing-broker"],
  ["33 Copper Dumpling Road", 498000, 2, 1.5, "active", "agent-2"],
  ["150 Wandering Thimble Trail", 865000, 4, 3, "active", "agent-1"],
  ["11 Starling Biscuit Terrace", 415000, 2, 1, "pending", "agent-2"],
  ["59 Honeycomb Signal Hill", 778000, 3, 2.5, "active", "managing-broker"],
  ["2 Puddle Jumper Mews", 364000, 1, 1, "sold", "agent-1"],
  ["96 Lavender Anvil Boulevard", 1420000, 6, 4.5, "active", "managing-broker"],
  ["40 Snowdrop Parsnip Gardens", 539000, 3, 2, "active", "agent-2"],
];

export const SEED_LISTINGS: readonly Listing[] = ROWS.map(([address, price, beds, baths, status, agent], i) => ({
  id: `seed-${i + 1}`,
  address,
  price,
  beds,
  baths,
  status,
  agent,
  note: "",
}));
