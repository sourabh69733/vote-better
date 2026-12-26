import { elections as calendar } from "../records/elections";
import { declaredAfter } from "./declared";
import { electionStatus, formatDay, groupElections, type Election } from "./elections";
import { closestSeat, type HomeRound, type HomeSeat, type Shown } from "./home-seat";
import { seatHundred } from "./hundred";
import { nominationSeatHref } from "./nominations";
import { partyColor } from "./party-colors";
import { shortParty } from "./party-names";
import { latestResult, previousResult, requireResults, seatHref, seatWinner, yearOf, type ResultElectionId, type ResultSeat } from "./results";
import { votedAgain } from "./seat-board";
import { whyNoTurnoutGap } from "./turnout-gap";

// What the home page needs from the published records.

const MOST = 5;

// Live elections first, then the ones due soonest.
export function votingNext(today: string): Election[] {
  const { now, upcoming } = groupElections(calendar, today);
  return [...now, ...upcoming].slice(0, MOST);
}

function whenLine(election: Election, today: string) {
  const state = election.states[0];
  const status = electionStatus(election, today);
  if (status === "counting") return `${state} is being counted today.`;
  if (status === "polling") return `${state} is voting now. Counting is ${election.countingOn ? `on ${formatDay(election.countingOn)}` : "not scheduled yet"}.`;
  if (status === "announced") return `${state} votes ${election.polls.length > 1 ? "from" : "on"} ${formatDay(election.polls[0].date)}.`;
  return `${state} votes again next. The dates are not announced yet.`;
}

// The states whose seats can be picked: they vote next, and their last result is on this site.
export function homeRounds(next: readonly Election[], today: string): HomeRound[] {
  return next.filter((election) => election.body === "assembly" && election.states.length === 1).flatMap((election) => {
    const last = previousResult(election);
    if (!last) return [];
    const { results } = last;
    const { id } = results.election;
    return [{
      slug: results.seats[0].stateSlug, state: election.states[0], seats: results.seats.length, year: yearOf(id), id,
      href: `/elections/${election.id}`, data: `/home/seats/${id}`, next: whenLine(election, today),
      source: { title: `${results.source.authority}, ${results.source.title}`, url: results.source.url },
    }];
  });
}

// One seat as the browser gets it. The five counts are the seat's whole voter list, as in lib/hundred.ts.
export function homeSeat(id: ResultElectionId, seat: ResultSeat): HomeSeat {
  const { parties } = requireResults(id);
  const winner = seatWinner(seat);
  const person = (name: string, code: string) => ({ name, party: shortParty(code, parties[code]?.name ?? code), color: partyColor(code) });
  const top = seat.candidates.length ? seat.candidates.slice(0, 2).map(({ name, party }) => person(name, party)) : winner ? [person(winner.name, winner.party)] : [];
  const hundred = seatHundred(seat);
  const countedOn = calendar.find((election) => election.id === id)?.countingOn ?? "";
  const declared = declaredAfter(seat, id);
  const latest = latestResult(seat.stateSlug, seat.slug, "assembly");
  const held = votedAgain(seat, countedOn);
  const newer = declared ? { text: `${declared.election.countingOn!.slice(0, 4)} result`, href: nominationSeatHref(declared.election.id, declared.seat) }
    : latest && latest.id !== id ? { text: `${yearOf(latest.id)} bye-election result`, href: seatHref(latest.seat, latest.id) } : null;
  return {
    slug: seat.slug, number: seat.number ?? 0, name: seat.name, area: seat.parliament?.name ?? "", stood: seat.candidates.length,
    top, margin: winner?.margin ?? null, counts: hundred ? hundred.groups.map((group) => group.votes) : null,
    why: hundred ? null : whyNoTurnoutGap(seat) ?? "The official record does not give every count this picture needs.",
    again: held && !newer ? { on: formatDay(held.countedOn), title: held.source.title, url: held.source.url } : null, newer,
  };
}

export const homeSeats = (id: ResultElectionId): HomeSeat[] =>
  requireResults(id).seats.map((seat) => homeSeat(id, seat)).sort((a, b) => a.number - b.number);

// The seat the page opens with: the closest result among every state that can be picked.
export function homeExample(rounds: readonly HomeRound[]): Shown | null {
  const each = rounds.flatMap((round) => { const seat = closestSeat(homeSeats(round.id as ResultElectionId)); return seat ? [{ round, seat }] : []; });
  const [first] = each.sort((a, b) => a.seat.margin! - b.seat.margin!);
  return first ? { ...first, why: "all" } : null;
}
