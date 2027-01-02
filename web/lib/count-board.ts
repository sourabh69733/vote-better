import { isSettled, SEAT_STATE, type DeclaredElection, type DeclaredSeat } from "./declared";
import type { Election } from "./elections";
import { nominationSeatHref, type NominationSeat } from "./nominations";
import { partyColor, plain } from "./party-colors";
import { shortParty } from "./party-names";
import { seatHref, type ElectionResults, type ResultSeat } from "./results";
import type { BoardParty, BoardSeat } from "./seat-board";

// Counting day on a state's keys: one key per seat, with the winner once ECI has declared the seat and nothing but
// how far it has got until then. Last time's winner is never on these keys.

// "missing" is a seat that voted last time and is not in the results read from ECI at all.
export type OpenState = keyof typeof SEAT_STATE | "missing";
export const OPEN_STATES = ["counting", "checking", "no-count", "missing"] as const;

export interface CountBoard {
  seats: BoardSeat[];
  // The parties that have won a declared seat, most first.
  parties: BoardParty[];
  declared: number;
  open: Record<OpenState, number>;
  // Shown as declared here, although ECI has stopped marking them as declared.
  mayChange: number;
  // No more results are expected soon, so what is here can be called the result.
  settled: boolean;
}

const place = (seat: Pick<DeclaredSeat, "stateSlug"> & { number: number | null }) => `${seat.stateSlug}/${seat.number}`;

export function countBoard(declared: DeclaredElection, last: ElectionResults, listed: readonly NominationSeat[], election: Pick<Election, "countingOn">, today: string): CountBoard {
  // ECI's results site names a party in full and gives no code. Its code comes from the last result, by the whole name.
  const codes = new Map(Object.entries(last.parties).map(([code, party]) => [plain(party.name), code]));
  const before = new Map(last.seats.map((seat) => [place(seat), seat]));
  const counted = new Map(declared.seats.map((seat) => [place(seat), seat]));
  const pages = new Map(listed.map((seat) => [place(seat), seat]));
  const mine = (seat: DeclaredSeat | undefined, old: ResultSeat | undefined): BoardSeat => {
    const { stateSlug, number, name, state } = (seat ?? old)!;
    const page = pages.get(place({ stateSlug, number }));
    const winner = seat?.result?.candidates[0];
    const party = winner ? codes.get(plain(winner.party)) ?? winner.party : "";
    return {
      // A seat with no page of its own in this election opens its last result, and the key says so.
      slug: page?.slug ?? seat?.slug ?? old!.slug, href: page ? nominationSeatHref(declared.electionId, page) : old ? seatHref(old, last.election.id) : nominationSeatHref(declared.electionId, seat!),
      number: number ?? 0, name, area: old?.parliament?.name ?? state,
      winner: winner?.name ?? null, party, partyName: winner?.party ?? "", margin: seat?.result?.margin ?? null,
      turnout: null, didNotVote: null, times: null, again: null,
      count: {
        open: winner ? null : seat && seat.status !== "declared" ? SEAT_STATE[seat.status].label : "Missing here",
        note: seat?.undeclaredSince ? "May change" : page || !old ? null : `Opens its ${last.election.id.slice(-4)} result`,
      },
    };
  };
  const seats = [...new Set([...before.keys(), ...counted.keys()])].map((key) => mine(counted.get(key), before.get(key))).sort((a, b) => a.number - b.number);

  const parties = new Map<string, BoardParty>();
  for (const seat of seats) {
    if (!seat.winner) continue;
    const entry = parties.get(seat.party) ?? { code: seat.party, name: seat.partyName, short: shortParty(seat.party, seat.partyName), color: partyColor(seat.partyName), seats: 0 };
    entry.seats += 1;
    parties.set(seat.party, entry);
  }
  const missing = [...before.keys()].filter((key) => !counted.has(key)).length;
  const of = (status: DeclaredSeat["status"]) => declared.seats.filter((seat) => seat.status === status).length;
  return {
    seats, parties: [...parties.values()].sort((a, b) => b.seats - a.seats || a.name.localeCompare(b.name)),
    declared: of("declared"), open: { counting: of("counting"), checking: of("checking"), "no-count": of("no-count"), missing },
    mayChange: declared.seats.filter((seat) => seat.undeclaredSince).length,
    settled: !missing && isSettled(declared, election, today),
  };
}
