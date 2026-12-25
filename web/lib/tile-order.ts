import type { BoardSeat } from "./seat-board";

// "Every seat, one tile": the four ways a state's seats can be laid out. Each returns every seat once, in groups
// with a plain heading. It orders seats, never people. Equal seats keep their seat number order.

export type TileView = "number" | "close" | "turnout" | "winner";
export const TILE_VIEWS = ["number", "close", "turnout", "winner"] as const;
export interface TileGroup { key: string; label: string; party?: string; slugs: string[] }
type Seat = Pick<BoardSeat, "slug" | "number" | "margin" | "turnout" | "party" | "partyName" | "winner">;

// From, then the heading. A margin falls in the last band it reaches.
const MARGINS: readonly (readonly [number, string])[] = [
  [0, "Won by under 1,000 votes"], [1000, "1,000 to 4,999 votes"], [5000, "5,000 to 9,999 votes"], [10000, "10,000 to 24,999 votes"], [25000, "25,000 votes or more"],
];

const group = (seats: readonly Seat[], keyOf: (seat: Seat) => string, labelOf: (key: string, seat: Seat) => string) => {
  const groups = new Map<string, TileGroup>();
  for (const seat of seats) {
    const key = keyOf(seat);
    if (!groups.has(key)) groups.set(key, { key, label: labelOf(key, seat), slugs: [] });
    groups.get(key)!.slugs.push(seat.slug);
  }
  return [...groups.values()];
};

export function tileGroups(seats: readonly Seat[], view: TileView): TileGroup[] {
  const byNumber = [...seats].sort((a, b) => a.number - b.number);
  if (view === "number") return [{ key: "all", label: "In seat number order", slugs: byNumber.map((seat) => seat.slug) }];

  if (view === "winner") {
    const groups = group(byNumber, (seat) => (seat.winner ? seat.party : ""), (key, seat) => (key ? seat.partyName : "Winner not known"));
    return groups.map((item) => ({ ...item, party: item.key })).sort((a, b) => Number(!a.key) - Number(!b.key) || b.slugs.length - a.slugs.length || a.label.localeCompare(b.label));
  }

  const value = (seat: Seat) => (view === "close" ? seat.margin : seat.turnout);
  const known = byNumber.filter((seat) => value(seat) !== null);
  const unknown = byNumber.filter((seat) => value(seat) === null);
  // Closest first, but highest turnout first: the end people ask about comes at the top.
  known.sort((a, b) => (view === "close" ? value(a)! - value(b)! : value(b)! - value(a)!) || a.number - b.number);
  const groups = view === "close"
    ? group(known, (seat) => String(MARGINS.findLastIndex(([from]) => seat.margin! >= from)), (key) => MARGINS[Number(key)][1])
    : group(known, (seat) => String(Math.floor(seat.turnout! / 5) * 5), (key) => (Number(key) >= 100 ? "Everyone voted" : `${key}% to ${Number(key) + 4}.9% voted`));
  return unknown.length ? [...groups, { key: "unknown", label: "No figure in the official record", slugs: unknown.map((seat) => seat.slug) }] : groups;
}
