import { seatWinner, type ResultSeat } from "./results";

// "If your seat were 100 people": the whole voter list of one seat, scaled to exactly 100.

// Largest remainder: everyone gets the whole number below their share, and the people left over go to the
// biggest fractions. The total is always 100. An equal fraction goes to the earlier part, so the answer never flickers.
export function toHundred(parts: readonly number[]): number[] {
  const total = parts.reduce((sum, part) => sum + part, 0);
  if (!(total > 0) || parts.some((part) => !Number.isFinite(part) || part < 0)) throw new Error("toHundred needs counts with a total above zero");
  const exact = parts.map((part) => (part * 100) / total);
  const whole = exact.map(Math.floor);
  const left = 100 - whole.reduce((sum, part) => sum + part, 0);
  exact.map((value, index) => ({ index, rest: value - whole[index] }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index)
    .slice(0, left).forEach(({ index }) => { whole[index] += 1; });
  return whole;
}

export type HundredKey = "winner" | "second" | "others" | "none" | "home";
export interface HundredGroup { key: HundredKey; votes: number; people: number }
export interface SeatHundred {
  groups: HundredGroup[];
  electors: number; polled: number; margin: number;
  // How many people on the real list one figure stands for.
  each: number;
}

// The same five groups for every seat, in reading order. "none" is a vote for no candidate: NOTA, or a vote
// that was cast and not counted. Null when the official record does not give every number this needs.
export function seatHundred(seat: ResultSeat): SeatHundred | null {
  const [first, second] = seat.candidates;
  const margin = seatWinner(seat)?.margin ?? null;
  if (!first || !second || margin === null || !seat.electors || seat.votesPolled === null || seat.votesPolled > seat.electors) return null;
  const others = seat.candidates.slice(2).reduce((sum, candidate) => sum + candidate.votes, 0);
  const none = seat.votesPolled - first.votes - second.votes - others;
  if (none < 0) return null;
  const votes = [first.votes, second.votes, others, none, seat.electors - seat.votesPolled];
  const people = toHundred(votes);
  const keys: HundredKey[] = ["winner", "second", "others", "none", "home"];
  return { groups: keys.map((key, index) => ({ key, votes: votes[index], people: people[index] })), electors: seat.electors, polled: seat.votesPolled, margin, each: seat.electors / 100 };
}

// A group can be real and still too small for a figure. The page says so instead of showing 0.
export const peopleText = (group: Pick<HundredGroup, "votes" | "people">) =>
  group.people > 0 ? String(group.people) : group.votes > 0 ? "fewer than 1" : "0";
