import { notFound } from "next/navigation";
import { heldByeElections } from "@/records/held-bye-elections";
import { elections } from "@/records/elections";
import { partyColor } from "@/lib/party-colors";
import { requireResults, seatWinner, turnout, type ResultElectionId } from "@/lib/results";
import { countLargerGaps, timesMargin, turnoutGap, type TurnoutGap } from "@/lib/turnout-gap";

// Data for the design-refresh mockups. Everything here is read from the published records:
// the Goa 2022 results (ECI statistical report 10) and the election calendar. Nothing is invented.

// Mockups answer only in development, like the graph mockup beside this folder.
export function devOnly() {
  if (process.env.NODE_ENV !== "development") notFound();
}

export interface MockCandidate {
  rank: number; slug: string; name: string; party: string; partyName: string; color: string;
  symbol: string | null; votes: number; postal: number; share: number; age: number | null; gender: string | null; locator: string;
}

export interface MockSeat {
  number: number; name: string; slug: string; area: string;
  electors: number; polled: number; valid: number; nota: number; turnout: number;
  count: number; margin: number; marginRank: number;
  winner: { name: string; party: string; partyName: string; color: string; votes: number; share: number };
  runnerUp: { name: string; party: string; partyName: string; color: string; votes: number };
  // Set when the seat has voted again since 2022, so the 2022 winner may not be the sitting MLA.
  votedAgain: { countedOn: string; source: string; url: string } | null;
  // People on the voter list who did not vote, beside the margin. The wording rules are in lib/turnout-gap.ts.
  gap: TurnoutGap | null; times: string | null;
}

export interface MockParty { code: string; name: string; color: string; seats: number }

export interface MockSource { authority: string; title: string; url: string; capturedAt: string }

const GOA: ResultElectionId = "goa-assembly-2022";

export function goaSource(): MockSource {
  const { source } = requireResults(GOA);
  return { authority: source.authority, title: source.title, url: source.url, capturedAt: source.capturedAt.slice(0, 10) };
}

export function goaSeats(): MockSeat[] {
  const results = requireResults(GOA);
  const name = (code: string) => (code === "IND" ? "Independent" : results.parties[code]?.name ?? code);
  const seats = results.seats.map((seat) => {
    const [first, second] = seat.candidates;
    const gap = turnoutGap(seat);
    const again = heldByeElections.find((held) => held.state === seat.state && held.seat === seat.number);
    return {
      number: seat.number ?? 0, name: seat.name, slug: seat.slug, area: seat.parliament?.name ?? seat.state,
      electors: seat.electors ?? 0, polled: seat.votesPolled ?? 0, valid: seat.validVotes ?? 0, nota: seat.notaVotes ?? 0,
      turnout: turnout(seat) ?? 0, count: seat.candidates.length, margin: seatWinner(seat)?.margin ?? 0, marginRank: 0,
      winner: { name: first.name, party: first.party, partyName: name(first.party), color: partyColor(first.party), votes: first.votes, share: first.shareOfValidVotes },
      runnerUp: { name: second.name, party: second.party, partyName: name(second.party), color: partyColor(second.party), votes: second.votes },
      votedAgain: again ? { countedOn: again.countedOn, source: again.source.title, url: again.source.url } : null,
      gap, times: gap && timesMargin(gap),
    };
  });
  // 1 is the closest seat. This orders seats, never people.
  [...seats].sort((a, b) => a.margin - b.margin).forEach((seat, index) => { seat.marginRank = index + 1; });
  return seats;
}

export const goaGaps = () => countLargerGaps(requireResults(GOA).seats);

export function goaParties(seats: MockSeat[]): MockParty[] {
  const won = new Map<string, MockParty>();
  for (const seat of seats) {
    const entry = won.get(seat.winner.party) ?? { code: seat.winner.party, name: seat.winner.partyName, color: seat.winner.color, seats: 0 };
    entry.seats += 1;
    won.set(seat.winner.party, entry);
  }
  return [...won.values()].sort((a, b) => b.seats - a.seats || a.code.localeCompare(b.code));
}

export function goaCandidates(slug: string): MockCandidate[] {
  const results = requireResults(GOA);
  const seat = results.seats.find((item) => item.slug === slug);
  if (!seat) notFound();
  return seat.candidates.map((candidate) => ({
    rank: candidate.rank, slug: candidate.slug, name: candidate.name, party: candidate.party,
    partyName: candidate.party === "IND" ? "Independent" : results.parties[candidate.party]?.name ?? candidate.party,
    color: partyColor(candidate.party), symbol: candidate.partySymbol, votes: candidate.votes, postal: candidate.postalVotes,
    share: candidate.shareOfValidVotes, age: candidate.age, gender: candidate.gender, locator: candidate.locator,
  }));
}

export function goaTotals(seats: MockSeat[]) {
  const electors = seats.reduce((sum, seat) => sum + seat.electors, 0);
  const polled = seats.reduce((sum, seat) => sum + seat.polled, 0);
  const closest = [...seats].sort((a, b) => a.margin - b.margin)[0];
  return { electors, polled, turnout: (polled / electors) * 100, candidates: seats.reduce((sum, seat) => sum + seat.count, 0), closest };
}

// The 2027 assembly rounds on the calendar, with how each house was won last time. Dates ECI has not announced stay absent.
export interface MockRound {
  id: string; state: string; seats: number; termEnds: string | null; last: { code: string; color: string; seats: number }[];
  source: { title: string; publisher: string; url: string; checkedOn: string };
}

export function rounds2027(): MockRound[] {
  return elections.filter((election) => election.body === "assembly" && election.termEndsOn?.startsWith("2027-0")).map((election) => {
    const lastId = election.id.replace("2027", "2022") as ResultElectionId;
    const won = new Map<string, number>();
    for (const seat of requireResults(lastId).seats) {
      const winner = seatWinner(seat);
      if (winner) won.set(winner.party, (won.get(winner.party) ?? 0) + 1);
    }
    return {
      id: election.id, state: election.states[0], seats: election.seats ?? 0, termEnds: election.termEndsOn ?? null, source: election.sources[0],
      last: [...won].sort((a, b) => b[1] - a[1]).map(([code, count]) => ({ code, color: partyColor(code), seats: count })),
    };
  }).sort((a, b) => a.seats - b.seats);
}

export * from "./util";
