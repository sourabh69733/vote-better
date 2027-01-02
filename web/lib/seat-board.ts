import { heldByeElections } from "@/records/held-bye-elections";
import type { Election, ElectionStatus } from "./elections";
import { partyColor } from "./party-colors";
import { shortParty } from "./party-names";
import { seatHref, seatWinner, turnout, type ElectionResults, type ResultSeat } from "./results";
import { timesMargin, turnoutGap } from "./turnout-gap";

// A state's seats as keys: one per assembly seat, with one fact printed on each.

// What one key needs, kept short because the page sends one of these per seat to the browser.
export interface BoardSeat {
  slug: string; number: number; name: string; area: string; href: string;
  winner: string | null; party: string; partyName: string;
  margin: number | null; turnout: number | null;
  didNotVote: number | null; times: string | null;
  // "May 2026" when the seat has voted again since this result.
  again: string | null;
  // Only while this election is being counted, or just after: what an undeclared seat says instead of a winner, and a note.
  count?: { open: string | null; note: string | null };
}

// Above this the keys are too long for a phone, so Uttar Pradesh (403) and Rajasthan (200) keep the list for now.
const MOST_TILES = 150;

// General elections to a state assembly. A bye-election round is a few seats, not a state.
export function hasBoard(results: Pick<ElectionResults, "election" | "seats">) {
  return /^[a-z-]+-assembly-\d{4}$/.test(results.election.id) && results.seats.length <= MOST_TILES;
}

const monthYear = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

// The bye-election held in a seat after a result was counted. Its own result is not on the site.
export function votedAgain(seat: Pick<ResultSeat, "state" | "number">, countedOn: string) {
  return heldByeElections.filter((held) => held.state === seat.state && held.seat === seat.number && held.countedOn > countedOn)
    .sort((a, b) => b.countedOn.localeCompare(a.countedOn))[0];
}

export function boardSeats(results: ElectionResults, countedOn: string): BoardSeat[] {
  return results.seats.map((seat) => {
    const winner = seatWinner(seat);
    const gap = turnoutGap(seat);
    const again = votedAgain(seat, countedOn);
    const party = winner?.party ?? "";
    const cast = turnout(seat);
    return {
      slug: seat.slug, number: seat.number ?? 0, name: seat.name, area: seat.parliament?.name ?? seat.state, href: seatHref(seat, results.election.id),
      winner: winner?.name ?? null, party, partyName: party === "IND" ? "Independent" : results.parties[party]?.name ?? party,
      margin: winner?.margin ?? null, turnout: cast === null ? null : Math.round(cast * 10) / 10,
      didNotVote: gap?.didNotVote ?? null, times: gap && timesMargin(gap),
      again: again ? monthYear(again.countedOn) : null,
    };
  }).sort((a, b) => a.number - b.number);
}

// The seats of each party, most first, with the colour that tells it apart.
export interface BoardParty { code: string; name: string; short: string; color: string; seats: number }

export function boardParties(seats: readonly BoardSeat[]): BoardParty[] {
  const won = new Map<string, BoardParty>();
  for (const seat of seats) {
    if (!seat.winner) continue;
    const entry = won.get(seat.party) ?? { code: seat.party, name: seat.partyName, short: shortParty(seat.party, seat.partyName), color: partyColor(seat.party), seats: 0 };
    entry.seats += 1;
    won.set(seat.party, entry);
  }
  return [...won.values()].sort((a, b) => b.seats - a.seats || a.code.localeCompare(b.code));
}

// What a voter would call it: "Goa votes in 2027". The legal name stays on the page below it.
export function plainTitle(election: Pick<Election, "states" | "polls" | "termEndsOn">, status: ElectionStatus) {
  const year = (election.polls[0]?.date ?? election.termEndsOn)?.slice(0, 4);
  const voted = status === "counted" || status === "counting";
  return `${election.states.join(", ")} ${voted ? "voted" : "votes"}${year ? ` in ${year}` : " next"}`;
}
