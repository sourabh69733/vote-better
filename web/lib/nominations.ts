import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Election, PollDay, SharingPause } from "./elections";
import type { ResultSeat } from "./results";

// Candidate lists during a poll, collected from ECI's candidate affidavit portal by the
// eci-nominations-* sources in data/src/registry.ts. One file per election.

export type CandidateStatus = "contesting" | "accepted" | "filed" | "withdrawn" | "rejected";

export interface NominationCandidate {
  name: string;
  sourceName: string;
  party: string;
  status: CandidateStatus;
  ballot: number | null;
  nominations: number;
}

export interface NominationSeat {
  kind: "assembly" | "lok-sabha";
  state: string;
  stateSlug: string;
  number: number;
  name: string;
  sourceName: string;
  slug: string;
  // The phase the seat votes in, when its state votes in more than one.
  phase?: number;
  sourceUrl: string;
  // Null when ECI's list for this seat has never been read here.
  papers: { all: number; accepted: number; rejected: number; withdrawn: number } | null;
  candidates: NominationCandidate[];
  // Set when ECI's list could not be read: the day that began. The candidates are then the last list read.
  unreadSince?: string;
}

export interface Nominations {
  schemaVersion: 1;
  electionId: string;
  changedOn: string;
  source: { title: string; publisher: string; url: string; disclaimer: string };
  seats: NominationSeat[];
}

// What each status means, in the words a first-time voter would use.
export const CANDIDATE_STATUS: Record<CandidateStatus, { label: string; meaning: string }> = {
  contesting: { label: "On the ballot", meaning: "Nomination accepted and not withdrawn. Their name will be on the voting machine." },
  accepted: { label: "Accepted", meaning: "Nomination passed scrutiny. They can still withdraw before the deadline." },
  filed: { label: "Filed", meaning: "Nomination filed. The returning officer has not checked it yet." },
  withdrawn: { label: "Withdrew", meaning: "Pulled out before the withdrawal deadline. Not on the ballot." },
  rejected: { label: "Rejected", meaning: "Every nomination paper was rejected at scrutiny. Not on the ballot." },
};

export const NOT_ON_FINAL_LIST = {
  label: "Not on final list",
  meaning: "ECI accepted this nomination, but the final list leaves it out. This happens when one person files under two parties, or for a party and as an independent, and stands under only one.",
};

// Where ECI lists candidates, for a seat this site has no list for.
export const ECI_LISTS = "https://affidavit.eci.gov.in/";

const STATUSES = Object.keys(CANDIDATE_STATUS);
const directory = () => join(process.cwd(), "records", "imported", "nominations");

export function validateNominations(value: unknown, electionId: string): asserts value is Nominations {
  const data = value as Nominations;
  if (data?.schemaVersion !== 1 || data.electionId !== electionId) throw new Error(`nominations file is not for ${electionId}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.changedOn) || !data.source?.url.startsWith("https://")) throw new Error(`${electionId} nominations need a day and a source`);
  const addresses = new Set<string>();
  for (const seat of data.seats) {
    const key = `${seat.stateSlug}/${seat.slug}`;
    if (addresses.has(key)) throw new Error(`${electionId} lists ${key} twice`);
    addresses.add(key);
    if (!seat.sourceUrl.startsWith("https://")) throw new Error(`${electionId} ${key} has no source link`);
    if (seat.unreadSince !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(seat.unreadSince)) throw new Error(`${electionId} ${key} has a malformed unread day`);
    if (!seat.papers && (!seat.unreadSince || seat.candidates.length)) throw new Error(`${electionId} ${key} has no counts but is not marked as unread`);
    const ballots = seat.candidates.filter((candidate) => candidate.status === "contesting").map((candidate) => candidate.ballot);
    if (ballots.some((ballot, index) => ballot !== index + 1)) throw new Error(`${electionId} ${key} ballot numbers are not 1 to ${ballots.length}`);
    for (const candidate of seat.candidates) {
      if (!STATUSES.includes(candidate.status) || !candidate.name || !candidate.party) throw new Error(`${electionId} ${key} has a malformed candidate`);
    }
  }
}

const cache = new Map<string, Nominations | null>();

// Undefined when no candidate list has been collected for the election.
export function loadNominations(electionId: string): Nominations | undefined {
  if (!cache.has(electionId)) {
    const file = join(directory(), `${electionId}.json`);
    if (!/^[a-z0-9-]+$/.test(electionId) || !existsSync(file)) cache.set(electionId, null);
    else {
      const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
      validateNominations(parsed, electionId);
      cache.set(electionId, parsed);
    }
  }
  return cache.get(electionId) ?? undefined;
}

export function nominationElectionIds(): string[] {
  if (!existsSync(directory())) return [];
  return readdirSync(directory()).filter((file) => file.endsWith(".json")).map((file) => file.slice(0, -5)).sort();
}

export function findNominationSeat(electionId: string, stateSlug: string, slug: string) {
  return loadNominations(electionId)?.seats.find((seat) => seat.stateSlug === stateSlug && seat.slug === slug);
}

export const nominationSeatHref = (electionId: string, seat: Pick<NominationSeat, "stateSlug" | "slug">) => `/elections/${electionId}/${seat.stateSlug}/${seat.slug}`;

// The seat's name, with its kind and official number when another seat in the state has the same name.
type NamedSeat = Pick<NominationSeat, "kind" | "state" | "stateSlug" | "number" | "name" | "slug">;
export function seatName(seats: readonly NamedSeat[], seat: NamedSeat): string {
  const namesake = seats.some((other) => other.slug !== seat.slug && other.stateSlug === seat.stateSlug && other.name === seat.name);
  return namesake ? `${seat.name} (${seat.kind === "assembly" ? "assembly" : "Lok Sabha"} seat ${seat.number})` : seat.name;
}

export function contestingCount(seat: NominationSeat) {
  return seat.candidates.filter((candidate) => candidate.status === "contesting").length;
}

// When ECI's final list holds one candidate. It is uncontested only if everyone else who filed withdrew or
// was rejected, as in Surat in 2024. Another nomination still filed or accepted, or a list that could not be
// re-read, leaves doubt, so the seat is then "unconfirmed". So does a count of accepted papers above the
// number that candidate filed: some are then somebody else's. Neither says who won: ECI declares that.
export function soleCandidate(seat: NominationSeat): "uncontested" | "unconfirmed" | null {
  const [only, second] = seat.candidates.filter((candidate) => candidate.status === "contesting");
  if (!only || second) return null;
  const settled = seat.candidates.every(({ status }) => status === "contesting" || status === "withdrawn" || status === "rejected");
  return settled && !seat.unreadSince && seat.papers && seat.papers.accepted <= only.nominations ? "uncontested" : "unconfirmed";
}

// The day this seat votes, or undefined when the election has several poll days and the seat's own is not known.
export function seatPoll(election: Pick<Election, "polls">, seat: Pick<NominationSeat, "phase">): PollDay | undefined {
  if (election.polls.length === 1) return election.polls[0];
  return seat.phase ? election.polls.find((poll) => poll.covers?.match(/^Phase (\d+)\b/)?.[1] === String(seat.phase)) : undefined;
}

// The law's quiet period is the 48 hours before voting ends in a seat. Only days are recorded here, not
// closing times, so the pause runs from the start of the day two days before the poll to the end of the
// poll day. When the seat's own poll day is not known it covers every day the seat could vote on.
export function sharingPause(election: Pick<Election, "polls">, seat: Pick<NominationSeat, "phase">): SharingPause | undefined {
  const own = seatPoll(election, seat);
  const [first, last] = own ? [own, own] : [election.polls[0], election.polls.at(-1)];
  if (!first || !last) return undefined;
  return { from: new Date(Date.parse(`${first.date}T00:00:00Z`) - 2 * 86_400_000).toISOString().slice(0, 10), until: last.date };
}

// A seat's ballot can be shared once the final list is out, the last reading of it worked, and there is a vote to hold.
export const ballotIsShareable = (seat: NominationSeat) => contestingCount(seat) > 1 && !seat.unreadSince;

// How far a seat's list has got, for one line in a list of seats. Before the final list is out
// nobody is on the ballot, so it counts the people who have filed and are still in.
export function seatProgress(seat: NominationSeat): { count: number | null; label: string } {
  if (!seat.papers) return { count: null, label: "List not read yet" };
  const { ballot, pending } = candidateGroups(seat);
  const sole = soleCandidate(seat);
  if (sole) return { count: 1, label: sole === "uncontested" ? "uncontested" : "on ECI's list" };
  if (ballot.length) return { count: ballot.length, label: "on the ballot" };
  return { count: pending.length, label: pending.length ? "filed so far" : "filed yet" };
}

// How many of these seats have ECI's final list of candidates.
export const finalListCount = (seats: readonly NominationSeat[]) => seats.filter((seat) => contestingCount(seat) > 0).length;

// The seats that voted last time and are not in the candidate lists at all. A list that leaves a seat out says nothing
// about who is standing there, so the page has to show the gap.
export function seatsWithoutList(seats: readonly NominationSeat[], last: readonly ResultSeat[] = []): ResultSeat[] {
  const listed = new Set(seats.filter((seat) => seat.kind === "assembly").map((seat) => `${seat.stateSlug}/${seat.number}`));
  return last.filter((seat) => seat.number !== null && !listed.has(`${seat.stateSlug}/${seat.number}`));
}

export interface SeatArea<T> { key: string; name: string; seats: T[] }

// Assembly seats grouped by the Lok Sabha seat they lie in, taken from the same seat number in the last
// results, so a voter finds their area fast. A seat with no match there is grouped under its state.
export function groupByArea<T extends NamedSeat>(seats: readonly T[], last: readonly ResultSeat[] = []): SeatArea<T>[] {
  const parliament = new Map(last.map((seat) => [`${seat.stateSlug}/${seat.number}`, seat.parliament]));
  const areas = new Map<string, SeatArea<T>>();
  for (const seat of seats) {
    const area = seat.kind === "assembly" ? parliament.get(`${seat.stateSlug}/${seat.number}`) : undefined;
    const key = `${seat.stateSlug}/${area?.slug ?? ""}`;
    if (!areas.has(key)) areas.set(key, { key, name: area?.name ?? seat.state, seats: [] });
    areas.get(key)!.seats.push(seat);
  }
  return [...areas.values()];
}

// How far ECI's list for a seat has got. "missing" is a list this site has never read, which says nothing about who is
// standing. "none" is a list that was read and is empty. ECI gives ballot numbers only with the final list.
export type ListStage = "missing" | "none" | "filing" | "checked" | "cleared" | "final";
export function listStage(seat: NominationSeat): ListStage {
  if (!seat.papers) return "missing";
  const { ballot, pending } = candidateGroups(seat);
  if (ballot.length) return "final";
  if (!seat.papers.all) return "none";
  if (!pending.length) return "cleared";
  return pending.some((candidate) => candidate.status === "filed") ? "filing" : "checked";
}

const byName = (a: NominationCandidate, b: NominationCandidate) => a.name.localeCompare(b.name, "en-IN") || a.party.localeCompare(b.party, "en-IN");

// Candidates grouped the way the page shows them: the ballot first, then those still waiting, then those out.
// Once the final list is out nobody is waiting: an accepted paper that is not on it is out. That happens
// when one person files for a party and again as an independent, and stands under only one of the two.
// Only the ballot has an official order. Everyone else is in A to Z order, whatever their status.
export function candidateGroups(seat: NominationSeat) {
  const by = (...statuses: CandidateStatus[]) => seat.candidates.filter((candidate) => statuses.includes(candidate.status)).sort(byName);
  const ballot = seat.candidates.filter((candidate) => candidate.status === "contesting");
  const waiting = by("accepted", "filed");
  const gone = by("withdrawn", "rejected");
  return ballot.length ? { ballot, pending: [], out: [...waiting, ...gone].sort(byName) } : { ballot, pending: waiting, out: gone };
}

// The label beside a candidate who is not on the ballot.
export function statusLabel(candidate: NominationCandidate, finalListOut: boolean) {
  return finalListOut && (candidate.status === "accepted" || candidate.status === "filed") ? NOT_ON_FINAL_LIST : CANDIDATE_STATUS[candidate.status];
}
