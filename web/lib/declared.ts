import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { elections } from "../records/elections";
import type { Election } from "./elections";
import { isResultElection, loadResults, type ResultSeat } from "./results";

// Results declared on counting day, collected from ECI's results site by the eci-results-* sources in
// data/src/registry.ts. They stand in until ECI's statistical report for the election is on this site
// (lib/results.ts), and are kept apart from it so that a count still going on cannot reach anything that
// expects a finished election: share decks, seat history, search and totals.

export interface VoteCount { evm: number; postal: number; total: number }

export interface DeclaredCandidate {
  name: string;
  sourceName: string;
  party: string;
  // Null when no vote was held.
  votes: VoteCount | null;
  // The same person's number in the election's candidate list, when the match is certain.
  ballot: number | null;
}

export interface DeclaredResult {
  readAt: string;
  uncontested: boolean;
  // Most votes first.
  candidates: DeclaredCandidate[];
  nota: VoteCount | null;
  totals: VoteCount | null;
  margin: number | null;
}

// checking: ECI has declared the seat, but this site could not read it or a check failed.
// no-count: ECI reports nothing for it, as before counting starts or when its poll was put off.
export type SeatState = "declared" | "counting" | "checking" | "no-count";

export interface DeclaredSeat {
  kind: "assembly" | "lok-sabha";
  state: string;
  stateSlug: string;
  number: number;
  name: string;
  // The same address as the seat's candidate list.
  slug: string;
  sourceUrl: string;
  status: SeatState;
  result?: DeclaredResult;
  // Set when ECI stopped marking this result as declared.
  undeclaredSince?: string;
}

export interface DeclaredElection {
  schemaVersion: 1;
  electionId: string;
  changedAt: string;
  source: { title: string; publisher: string; url: string; disclaimer: string };
  seats: DeclaredSeat[];
}

export const SEAT_STATE: Record<Exclude<SeatState, "declared">, { label: string; line: string }> = {
  counting: { label: "Still being counted", line: "Still being counted. ECI has not declared a result here yet." },
  checking: { label: "Declared, being checked", line: "ECI has declared a result here. This site shows it once its figures pass every check." },
  "no-count": { label: "No count reported", line: "ECI's results site does not show a count for this seat." },
};

const isTime = (value: unknown) => typeof value === "string" && !Number.isNaN(Date.parse(value));

export function validateDeclared(value: unknown, electionId: string): asserts value is DeclaredElection {
  const data = value as DeclaredElection;
  if (data?.schemaVersion !== 1 || data.electionId !== electionId) throw new Error(`results file is not for ${electionId}`);
  if (!isTime(data.changedAt) || !data.source?.url.startsWith("https://")) throw new Error(`${electionId} results need a time and a source`);
  const addresses = new Set<string>();
  for (const seat of data.seats) {
    const key = `${electionId} ${seat.stateSlug}/${seat.slug}`;
    if (addresses.has(key)) throw new Error(`${key} is listed twice`);
    addresses.add(key);
    if (!seat.sourceUrl.startsWith("https://")) throw new Error(`${key} has no source link`);
    if (seat.status !== "declared" && !(seat.status in SEAT_STATE)) throw new Error(`${key} has the unknown state ${seat.status}`);
    const { result } = seat;
    if ((seat.status === "declared") !== Boolean(result)) throw new Error(`${key} must have a result if, and only if, it is declared`);
    if (!result) continue;
    const [winner, second] = result.candidates;
    if (!isTime(result.readAt) || !winner || result.candidates.some(({ name, party }) => !name || !party)) throw new Error(`${key} has a malformed result`);
    if (result.uncontested) {
      if (second || winner.votes || result.margin !== null) throw new Error(`${key} is uncontested but has votes or another candidate`);
      continue;
    }
    const votes = result.candidates.map((candidate) => candidate.votes?.total ?? -1);
    if (!second || votes.some((count, index) => count < 0 || (index > 0 && count > votes[index - 1]))) throw new Error(`${key} candidates are not in order of votes`);
    if (result.margin !== votes[0] - votes[1] || !result.margin) throw new Error(`${key} margin does not match its votes`);
    if (votes.reduce((sum, count) => sum + count, result.nota?.total ?? 0) !== result.totals?.total) throw new Error(`${key} votes do not add up`);
  }
}

const cache = new Map<string, DeclaredElection | null>();

// Undefined before anything is read on counting day, and again once ECI's statistical report is here.
export function loadDeclared(electionId: string): DeclaredElection | undefined {
  if (isResultElection(electionId) && loadResults(electionId)) return undefined;
  if (!cache.has(electionId)) {
    const file = join(process.cwd(), "records", "imported", "results", `${electionId}.json`);
    if (!/^[a-z0-9-]+$/.test(electionId) || !existsSync(file)) cache.set(electionId, null);
    else {
      const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
      validateDeclared(parsed, electionId);
      cache.set(electionId, parsed);
    }
  }
  return cache.get(electionId) ?? undefined;
}

export const findDeclaredSeat = (electionId: string, stateSlug: string, slug: string) =>
  loadDeclared(electionId)?.seats.find((seat) => seat.stateSlug === stateSlug && seat.slug === slug);

export const countState = (seats: readonly DeclaredSeat[], status: SeatState) => seats.filter((seat) => seat.status === status).length;

// True when no more results are expected soon: every seat is declared, or counting day is over and the only
// seats left are ones ECI shows no count for. The list of results (bye-elections and the largest states) shows
// seats won by party only then, because a tally so far can read as the result. The board (lib/count-board.ts)
// shows one while seats are still open, and says beside it how many are.
export function isSettled(declared: Pick<DeclaredElection, "seats">, election: Pick<Election, "countingOn">, today: string): boolean {
  const declaredSeats = countState(declared.seats, "declared");
  if (declaredSeats === declared.seats.length) return true;
  return declaredSeats > 0 && Boolean(election.countingOn && today > election.countingOn) && !countState(declared.seats, "counting") && !countState(declared.seats, "checking");
}

// Seats won by each party, most first.
export function seatsWon(seats: readonly DeclaredSeat[]): { party: string; seats: number }[] {
  const won = new Map<string, number>();
  for (const { result } of seats) if (result) won.set(result.candidates[0].party, (won.get(result.candidates[0].party) ?? 0) + 1);
  return [...won].map(([party, count]) => ({ party, seats: count })).sort((a, b) => b.seats - a.seats || a.party.localeCompare(b.party));
}

const letters = (value: string) => value.toUpperCase().replace(/\((SC|ST)\)/g, "").replace(/[^A-Z0-9]/g, "");

// The same seat in a later general election to the same house, once ECI has declared it there.
export function declaredAfter(seat: Pick<ResultSeat, "stateSlug" | "number" | "name">, electionId: string): { election: Election; seat: DeclaredSeat } | undefined {
  const own = elections.find((election) => election.id === electionId);
  if (!own?.countingOn || !seat.number) return undefined;
  for (const election of elections) {
    if (election.body !== own.body || !election.countingOn || election.countingOn <= own.countingOn) continue;
    const later = loadDeclared(election.id)?.seats.find((other) => other.result && other.stateSlug === seat.stateSlug && other.number === seat.number && letters(other.name) === letters(seat.name));
    if (later) return { election, seat: later };
  }
  return undefined;
}

// "10 Mar 2027, 4:15 pm", in Indian time.
export const formatTime = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(iso));
