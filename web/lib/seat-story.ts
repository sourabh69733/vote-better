import type { ResultSeat } from "./results";
import { turnoutGap, whyNoTurnoutGap, type TurnoutGap } from "./turnout-gap";

// "How this seat was decided": the numbers behind each step of a seat's story. A step the official record
// can't fill, or that would show nothing new, is null and is left out of the page.

export interface StoryRow { key: string; name: string; party: string | null; votes: number }
export interface SeatStory {
  // Everyone on the voter list, cut into those who voted and those who didn't.
  list: { electors: number; polled: number; home: number } | null;
  // Everyone who voted, by what they chose. The rows add up to the votes cast.
  choices: { stood: number; rows: StoryRow[]; most: number; margin: number } | null;
  // The stretch of votes, starting above 0, that shows the gap between the top two up close.
  zoom: { from: number; to: number; second: number } | null;
  // The votes that decided the seat, beside the people who didn't vote.
  gap: TurnoutGap | null;
  // Why the people who didn't vote are not shown, when they are not.
  why: string | null;
}

const OWN_ROW = 5; // The most candidates with a row each. With more, the first four do and the rest are added together.
// A gap this big a part of the winner's bar is easy to see without zooming in.
const PLAIN = 0.1;

function rowsOf(seat: ResultSeat, polled: number | null): StoryRow[] {
  const own = seat.candidates.length <= OWN_ROW ? seat.candidates.length : OWN_ROW - 1;
  const rest = seat.candidates.slice(own);
  const rows: StoryRow[] = seat.candidates.slice(0, own).map(({ slug, name, party, votes }) => ({ key: slug, name, party, votes }));
  if (rest.length) rows.push({ key: "rest", name: `${rest.length} others together`, party: null, votes: rest.reduce((sum, { votes }) => sum + votes, 0) });
  if (seat.notaVotes) rows.push({ key: "nota", name: "None of the above (NOTA)", party: null, votes: seat.notaVotes });
  const left = polled === null ? 0 : polled - rows.reduce((sum, { votes }) => sum + votes, 0);
  if (left > 0) rows.push({ key: "uncounted", name: seat.notaVotes === null ? "NOTA, or cast but not counted" : "Cast, but not counted", party: null, votes: left });
  return rows;
}

export function seatStory(seat: ResultSeat): SeatStory {
  const { electors, votesPolled } = seat;
  const [first, second] = seat.candidates;
  const list = electors && votesPolled !== null && votesPolled <= electors ? { electors, polled: votesPolled, home: electors - votesPolled } : null;
  const rows = second ? rowsOf(seat, votesPolled) : [];
  const margin = second ? first.votes - second.votes : 0;
  const choices = second ? { stood: seat.candidates.length, rows, most: Math.max(1, ...rows.map(({ votes }) => votes)), margin } : null;
  // The bars are cut at a round number a little below second place, so the gap fills over a third of the picture.
  const step = 10 ** Math.floor(Math.log10(Math.max(margin, 1)));
  const from = second ? Math.floor((second.votes - margin * 1.4) / step) * step : 0;
  const zoom = margin > 0 && margin < first.votes * PLAIN && from > 0 ? { from, to: first.votes, second: second.votes } : null;
  const gap = turnoutGap(seat);
  return { list, choices, zoom, gap, why: whyNoTurnoutGap(seat) };
}

// Two numbers as two boxes of one shape, one inside the other. The bigger number is the whole frame. The smaller one is
// this share of its width and of its height, so the areas are to scale whatever the shape of the frame.
export function boxSide({ didNotVote, margin }: TurnoutGap) {
  return Math.sqrt(Math.min(didNotVote, margin) / Math.max(didNotVote, margin, 1));
}
