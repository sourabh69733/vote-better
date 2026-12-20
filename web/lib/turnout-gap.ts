import { seatWinner, type ResultSeat } from "./results";

// "Who didn't vote": the people on a seat's voter list who did not vote, beside the votes that decided it.
// It compares two numbers from one official result. It says nothing about who anyone would have voted for.

export interface TurnoutGap { didNotVote: number; margin: number }

type Seat = Pick<ResultSeat, "electors" | "votesPolled" | "unopposed" | "winnerOnly" | "candidates">;

export function turnoutGap(seat: Seat): TurnoutGap | null {
  const margin = seatWinner(seat as ResultSeat)?.margin ?? null;
  if (seat.unopposed || margin === null || !seat.electors || seat.votesPolled === null || seat.votesPolled > seat.electors) return null;
  return { didNotVote: seat.electors - seat.votesPolled, margin };
}

// Why a seat has no such comparison, in words for the page. Null when it has one.
export function whyNoTurnoutGap(seat: Seat): string | null {
  if (turnoutGap(seat)) return null;
  if (seat.unopposed) return "No vote was held here, because only one candidate was left.";
  if (seat.winnerOnly) return "The official record for this seat names the winner but does not say how many people voted.";
  if (!seat.electors || seat.votesPolled === null) return "The official record does not give both the voter list and the votes cast for this seat.";
  if (seat.votesPolled > seat.electors) return "The official record shows more votes than people on the voter list, so the two cannot be compared.";
  return "The official record does not give a winning margin for this seat.";
}

// In how many seats more people didn't vote than the number of votes that decided the seat.
export function countLargerGaps(seats: readonly Seat[]) {
  const gaps = seats.map(turnoutGap).filter((gap) => gap !== null);
  return { larger: gaps.filter((gap) => gap.didNotVote > gap.margin).length, known: gaps.length };
}

// How many times the margin the non-voters come to, rounded down so "1x" is never said of a smaller number.
// Null for a tie, where there is no margin to compare with.
export function timesMargin({ didNotVote, margin }: TurnoutGap): string | null {
  if (margin === 0) return null;
  const times = didNotVote / margin;
  return times >= 10 ? `${Math.floor(times)}x` : `${(Math.floor(times * 10) / 10).toFixed(1)}x`;
}

// Three steps that read at a glance: fewer than the margin, up to five times it, and more.
export function gapStep({ didNotVote, margin }: TurnoutGap): 0 | 1 | 2 {
  if (didNotVote <= margin) return 0;
  return didNotVote < margin * 5 ? 1 : 2;
}

const SCALES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const MOST_DOTS = 500;

// The picture as counts of dots. `lit` dots are both: people who didn't vote, as many as the margin.
// `rest` is everyone else who didn't vote. `beyond` is the part of a margin bigger than the number who didn't vote.
export function dotField({ didNotVote, margin }: TurnoutGap) {
  const scale = SCALES.find((step) => Math.max(didNotVote, margin) / step <= MOST_DOTS) ?? Math.ceil(Math.max(didNotVote, margin) / MOST_DOTS);
  // A number above zero always gets a dot, however small it is beside the other.
  const dots = (people: number) => (people > 0 ? Math.max(1, Math.round(people / scale)) : 0);
  const people = dots(didNotVote);
  const decided = dots(margin);
  const lit = Math.min(people, decided);
  return { scale, lit, rest: people - lit, beyond: decided - lit };
}
