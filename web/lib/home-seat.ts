import { num, votes } from "./count";
import { toHundred } from "./hundred";

// The seat on the home page: what the browser is sent about one seat, and the picture and words made from it.
// It runs in the browser too, so it must not import anything that reads files.

export interface HomePerson { name: string; party: string; color: string }

export interface HomeSeat {
  slug: string; number: number; name: string;
  // The Lok Sabha seat it lies in, which is how some people know where it is.
  area: string;
  stood: number;
  // The winner, then second place. A seat with no vote, or with only its winner on record, has one person here.
  top: HomePerson[];
  margin: number | null;
  // Real people on the voter list: winner, second, everyone else, no candidate, didn't vote. Null with a reason in `why`.
  counts: number[] | null;
  why: string | null;
  // The seat has had a bye-election since, whose result is not on this site.
  again: { on: string; title: string; url: string } | null;
  // A later result for the seat that is on this site.
  newer: { text: string; href: string } | null;
}

// A state that votes next, with the election its seats were last decided in.
export interface HomeRound {
  slug: string; state: string; seats: number; year: number;
  // The page of the election to come, and the address its seats are fetched from.
  href: string; data: string;
  // The results the seats come from, as in /elections/[id].
  id: string;
  // One line on when the state votes.
  next: string;
  source: { title: string; url: string };
}

export type GroupKey = "winner" | "second" | "others" | "none" | "home";
// `from` is how many figures stand before this group.
export interface CrowdGroup { key: GroupKey; votes: number; people: number; from: number }

const KEYS: GroupKey[] = ["winner", "second", "others", "none", "home"];

// The seat as 100 figures. `gap` is the winning margin counted in figures, so 0.5 is half of one figure.
export function crowdOf(counts: readonly number[], margin: number) {
  const people = toHundred(counts);
  const each = counts.reduce((sum, count) => sum + count, 0) / 100;
  return { groups: KEYS.map((key, index): CrowdGroup => ({ key, votes: counts[index], people: people[index], from: people.slice(0, index).reduce((sum, count) => sum + count, 0) })), each, gap: margin / each };
}

// How much of one of the winner's figures is part of the gap, from 0 to 1. The last figures are lit first.
export const litPart = (gap: number, people: number, index: number) => Math.min(1, Math.max(0, gap - (people - 1 - index)));

// What the lit figures mean, in words. The numbers of figures can look level when the votes are not.
export function gapWords(seat: Pick<HomeSeat, "counts" | "margin">): string {
  if (!seat.counts || seat.margin === null) return "";
  const { groups: [first, second], each, gap } = crowdOf(seat.counts, seat.margin);
  const one = `One figure is about ${num(Math.round(each))} people.`;
  if (seat.margin === 0) return `${one} The top two got exactly the same number of votes.`;
  if (gap < 1) return `${one} The gap is ${votes(seat.margin)}, less than one figure${first.people === second.people ? ", so the top two look level here. They were not." : "."}`;
  return `${one} Violet is the gap: ${votes(seat.margin)}, about ${Math.round(gap)} of the 100.`;
}

// The closest result, by votes. Seats whose result may be out of date are passed over, and so are seats that can't be
// drawn as 100 people. Nothing about who won is looked at. Equal gaps go to the earlier seat, so it never changes by chance.
export function closestSeat(seats: readonly HomeSeat[]): HomeSeat | null {
  let best: HomeSeat | null = null;
  for (const seat of seats) {
    if (!seat.counts || seat.margin === null || seat.again || seat.newer) continue;
    if (best === null || seat.margin < best.margin!) best = seat;
  }
  return best;
}

const plain = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Seats for what someone typed: by name, area or number. Names that start with it come first.
export function matchSeats(seats: readonly HomeSeat[], typed: string): HomeSeat[] {
  const text = plain(typed);
  if (!text) return [...seats];
  if (/^\d+$/.test(text)) return seats.filter((seat) => String(seat.number).startsWith(text));
  const words = text.split(" ");
  const found = seats.filter((seat) => { const all = plain(`${seat.name} ${seat.area}`); return words.every((word) => all.includes(word)); });
  const place = (seat: HomeSeat) => { const name = plain(seat.name); return name.startsWith(text) ? 0 : name.includes(text) ? 1 : 2; };
  return found.sort((a, b) => place(a) - place(b));
}

export type Shown = { round: HomeRound; seat: HomeSeat; why: "mine" | "state" | "all" };

// Which seat the page shows for an address such as ?state=goa&seat=21-ponda. A state on its own shows its closest result.
// Null while the state's seats are still on their way. An address that names nothing real shows the page's own example.
export function shownFor(params: URLSearchParams, rounds: readonly HomeRound[], lists: Readonly<Record<string, HomeSeat[]>>, example: Shown): Shown | null {
  const round = rounds.find((item) => item.slug === params.get("state"));
  if (!round) return example;
  const list = lists[round.slug];
  if (!list) return null;
  const mine = list.find((seat) => seat.slug === params.get("seat"));
  if (mine) return { round, seat: mine, why: "mine" };
  const closest = closestSeat(list);
  return closest ? { round, seat: closest, why: "state" } : example;
}
