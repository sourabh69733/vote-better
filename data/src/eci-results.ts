import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

import type { BlobStore } from "./blob-store.js";
import { portalFetcher, readPublishedSeats, type Fetcher, type NominationSeat } from "./eci-nominations.js";
import { readableName } from "./export-lok-sabha-2024.js";
import { slugify } from "./normalize/eci-ge2024-detailed-result.js";
import { parsePartyTotals, parseSeatBoxes, parseSeatList, parseSeatPage, type SeatListRow, type SeatPage, type VoteCount } from "./normalize/eci-results.js";
import { bundlePages } from "./page-bundle.js";

// Declared results from ECI's results site, read on counting day and for two days after. ECI takes the pages
// down some months later, and its statistical report, which replaces these figures, comes out long after the
// count. A seat is published only once ECI marks it declared and its figures pass every check here. Leads are
// never published: until then the file says only how far the seat has got.

export const RESULTS_SITE = "https://results.eci.gov.in";

export interface ResultTarget {
  // The election's id in the site calendar (web/records/elections.ts), and a short name for the source list.
  electionId: string;
  title: string;
  // One per folder on the results site, e.g. "ResultAcGenMay2026". A general election names its states by
  // ECI code; a bye-election has no states here, because its front page lists every seat in the round.
  contests: { folder: string; kind: "assembly" | "lok-sabha"; states?: string[] }[];
}

// Add an election here once ECI publishes its results folder. It also needs its candidate list, from
// NOMINATION_TARGETS: that is the list of seats each result is checked against.
export const RESULT_TARGETS: ResultTarget[] = [
  {
    electionId: "bye-elections-october-2026",
    title: "bye-elections, October 2026",
    contests: [
      { folder: "ResultAcByeOct2026", kind: "assembly" },
      { folder: "ResultPcByeOct2026", kind: "lok-sabha" },
    ],
  },
];

export interface DeclaredCandidate {
  name: string;
  sourceName: string;
  party: string;
  // Null when no vote was held.
  votes: VoteCount | null;
  // The same person's number in the election's candidate list, or null when no match is certain.
  ballot: number | null;
}

export interface DeclaredResult {
  // When these figures were first read. They may have been confirmed since.
  readAt: string;
  uncontested: boolean;
  // Most votes first, so the first is the winner.
  candidates: DeclaredCandidate[];
  nota: VoteCount | null;
  totals: VoteCount | null;
  margin: number | null;
}

// declared: passed every check, and has a result. counting: ECI has not declared it. checking: ECI has
// declared it, but it could not be read or failed a check. no-count: ECI reports nothing for it, as before
// counting starts, or when its poll was put off.
export type SeatState = "declared" | "counting" | "checking" | "no-count";

export interface ResultSeat {
  kind: "assembly" | "lok-sabha";
  state: string;
  stateSlug: string;
  number: number;
  name: string;
  slug: string;
  sourceUrl: string;
  status: SeatState;
  result?: DeclaredResult;
  // Set when ECI stops marking a published result as declared: the time that was first seen.
  undeclaredSince?: string;
}

export interface ResultPublication {
  schemaVersion: 1;
  electionId: string;
  // When anything below last changed on this site.
  changedAt: string;
  source: { title: string; publisher: string; url: string; disclaimer: string };
  seats: ResultSeat[];
}

export interface ResultCollection {
  seats: ResultSeat[];
  // Declared by ECI but not taken this time, and why. `kept` means an earlier result stays published.
  held: { seat: string; reason: string; kept: boolean }[];
  // Seats ECI lists that are not in our list, or whose name differs.
  strangers: string[];
  // Seats of ours that ECI does not list.
  unlisted: string[];
  corrected: { seat: string; change: string }[];
  // Candidates in a declared seat with no certain match, from either side.
  unmatched: { seat: string; names: string[] }[];
}

const letters = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");
// "Aldona (SC)" and "ALDONA" are the same seat.
const seatLetters = (value: string) => letters(value.replace(/\((SC|ST)\)/gi, ""));
const seatKey = (seat: Pick<NominationSeat, "stateSlug" | "kind" | "number">) => `${seat.stateSlug}/${seat.kind}/${seat.number}`;
const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const isNota = (row: { name: string; party: string }) => letters(row.name) === "NOTA" && letters(row.party) === "NONEOFTHEABOVE";

// Pairs each candidate with the same person on the ballot. Only a name and party found once on each side
// count; two candidates who share both are left unmatched.
function matchBallot(rows: readonly { name: string; party: string }[], seat: NominationSeat) {
  const key = (person: { name: string; party: string }) => `${letters(person.name)}/${letters(person.party)}`;
  const once = <T>(items: readonly T[], keyOf: (item: T) => string) => {
    const found = new Map<string, T | null>();
    for (const item of items) found.set(keyOf(item), found.has(keyOf(item)) ? null : item);
    return found;
  };
  const ballot = seat.candidates.filter((candidate) => candidate.status === "contesting");
  const onBallot = once(ballot, (candidate) => key({ name: candidate.sourceName, party: candidate.party }));
  const inResult = once(rows, key);
  const numbers = rows.map((row) => (inResult.get(key(row)) ? onBallot.get(key(row))?.ballot ?? null : null));
  const names = [
    ...rows.filter((_, index) => numbers[index] === null).map((row) => `${row.name} in the result`),
    ...ballot.filter((candidate) => !numbers.includes(candidate.ballot)).map((candidate) => `${candidate.sourceName} on the ballot`),
  ];
  return { numbers, names };
}

const add = (counts: readonly VoteCount[]): VoteCount => counts.reduce((sum, count) => ({ evm: sum.evm + count.evm, postal: sum.postal + count.postal, total: sum.total + count.total }), { evm: 0, postal: 0, total: 0 });

// Turns a declared seat's page into its result, or throws with the first check it fails.
export function checkSeat(row: SeatListRow, page: SeatPage, seat: NominationSeat, readAt: string): { result: DeclaredResult; unmatched: string[] } {
  if (page.number !== seat.number || seatLetters(page.name) !== seatLetters(seat.sourceName) || slugify(page.state) !== seat.stateSlug) {
    throw new Error(`its page is for ${page.number} ${page.name}, ${page.state}`);
  }
  if (page.rounds && page.rounds.done !== page.rounds.total) throw new Error(`declared after ${page.rounds.done} of ${page.rounds.total} rounds`);
  const people = page.rows.filter((candidate) => !isNota(candidate));
  if (!people.length) throw new Error("no candidates on its page");
  const { numbers, names } = matchBallot(people, seat);
  const candidates = people.map((person, index): DeclaredCandidate => ({
    name: readableName(person.name), sourceName: person.name, party: person.party, votes: page.uncontested ? null : person.votes, ballot: numbers[index],
  })).sort((a, b) => (b.votes?.total ?? 0) - (a.votes?.total ?? 0));
  const [winner, second] = candidates;
  const sameWinner = () => {
    if (letters(winner.sourceName) !== letters(row.leader) || letters(winner.party) !== letters(row.party)) {
      throw new Error(`its page has ${winner.sourceName} (${winner.party}) first, the list of seats says ${row.leader} (${row.party})`);
    }
  };
  if (page.uncontested) {
    sameWinner();
    return { result: { readAt, uncontested: true, candidates, nota: null, totals: null, margin: null }, unmatched: names };
  }

  const uneven = page.rows.find(({ votes }) => votes.evm + votes.postal !== votes.total);
  if (uneven) throw new Error(`${uneven.name}'s EVM and postal votes do not add up to the total`);
  const sum = add(page.rows.map(({ votes }) => votes));
  if (!isDeepStrictEqual(sum, page.totals)) throw new Error(`candidates add up to ${sum.total} votes (${sum.postal} postal), the page says ${page.totals?.total} (${page.totals?.postal})`);
  const nota = page.rows.filter(isNota);
  if (nota.length !== 1) throw new Error(`${nota.length} NOTA rows on its page`);
  if (!second) throw new Error("one candidate with votes, but not marked uncontested");
  const margin = winner.votes!.total - second.votes!.total;
  if (!margin) throw new Error(`${winner.sourceName} and ${second.sourceName} have the same votes`);
  sameWinner();
  if (row.margin !== null && row.margin !== margin) throw new Error(`margin is ${margin} on its page, ${row.margin} in the list of seats`);
  return { result: { readAt, uncontested: false, candidates, nota: nota[0].votes, totals: sum, margin }, unmatched: names };
}

interface ListedSeat { row: SeatListRow; kind: ResultTarget["contests"][number]["kind"]; state: string; url: string }

interface SeatLists {
  listed: ListedSeat[];
  // Why a party's new winners cannot be trusted yet, by party name.
  doubts: Map<string, string>;
}

const address = (folder: string, page: string) => `${RESULTS_SITE}/${folder}/${page}.htm`;

// Every seat in the election and how far it has got, checked against ECI's own count of seats won by party.
async function readLists(fetchPage: Fetcher, target: ResultTarget): Promise<SeatLists> {
  const listed: ListedSeat[] = [];
  const doubts = new Map<string, string>();
  for (const { folder, kind, states } of target.contests) {
    if (!states) {
      // A bye-election has no table of parties to check against.
      for (const { state, page, ...row } of parseSeatBoxes(await fetchPage(address(folder, "index")))) listed.push({ row, kind, state, url: address(folder, `Constituencywise${page}`) });
      continue;
    }
    for (const code of states) {
      const first = parseSeatList(await fetchPage(address(folder, `statewise${code}1`)));
      const rows = [...first.rows];
      for (const page of first.pages.filter((name) => name !== `statewise${code}1.htm`)) rows.push(...parseSeatList(await fetchPage(`${RESULTS_SITE}/${folder}/${page}`)).rows);
      listed.push(...rows.map((row) => ({ row, kind, state: first.state, url: address(folder, `Constituencywise${code}${row.number}`) })));

      const { won } = parsePartyTotals(await fetchPage(address(folder, `partywiseresult-${code}`)));
      const official = new Map([...won].map(([party, count]) => [letters(party), count]));
      const declared = new Map<string, { party: string; count: number }>();
      for (const row of rows) if (row.declared) declared.set(letters(row.party), { party: row.party, count: (declared.get(letters(row.party))?.count ?? 0) + 1 });
      for (const [key, { party, count }] of declared) if (official.get(key) !== count) doubts.set(key, `${party} has ${count} declared seats in the list, ${official.get(key) ?? 0} in ECI's party totals`);
      for (const [party, count] of won) if (count && !declared.has(letters(party))) doubts.set(letters(party), `${party} has no declared seat in the list, ${count} in ECI's party totals`);
    }
  }
  const numbers = new Set<string>();
  for (const { row, kind, state } of listed) {
    const key = seatKey({ stateSlug: slugify(state), kind, number: row.number });
    if (numbers.has(key)) throw new Error(`ECI's list has seat ${row.number} ${row.name} twice`);
    numbers.add(key);
  }
  return { listed, doubts };
}

const figures = ({ readAt: _readAt, ...rest }: DeclaredResult) => ({ ...rest, candidates: rest.candidates.map(({ ballot: _ballot, ...candidate }) => candidate) });

function describeChange(before: DeclaredResult, after: DeclaredResult): string {
  const line = ({ candidates: [winner], margin }: DeclaredResult) => `${winner.sourceName}${winner.votes ? ` ${winner.votes.total}, margin ${margin}` : ", uncontested"}`;
  const was = new Map(before.candidates.map((candidate) => [`${candidate.sourceName}/${candidate.party}`, candidate.votes?.total]));
  const moved = after.candidates.filter((candidate) => was.get(`${candidate.sourceName}/${candidate.party}`) !== candidate.votes?.total).length;
  return `${line(before)} is now ${line(after)}; votes changed for ${moved} of ${after.candidates.length} candidates`;
}

const PASSES = 3;
const GIVE_UP_AFTER = 5;

// Reads every seat. ECI's pages are refreshed at different moments, so during the count the list, the party
// totals and a seat's own page can disagree for a short while: a seat that fails is read again, with fresh
// lists, up to three times in all. One that still fails is held back, or keeps the result it already had.
export async function collectResults(fetchPage: Fetcher, target: ResultTarget, { ballots, previous = [], now = () => new Date() }: {
  ballots: readonly NominationSeat[]; previous?: readonly ResultSeat[]; now?: () => Date;
}): Promise<ResultCollection> {
  if (!ballots.length) throw new Error(`there is no candidate list for ${target.electionId}, so its seats cannot be checked; run eci-nominations-${target.electionId} first`);
  const ours = new Map(ballots.map((seat) => [seatKey(seat), seat]));
  const last = new Map(previous.map((seat) => [seatKey(seat), seat]));
  const checked = new Map<string, ReturnType<typeof checkSeat>>();
  const reasons = new Map<string, string>();
  const keyOf = ({ row, kind, state }: ListedSeat) => seatKey({ stateSlug: slugify(state), kind, number: row.number });
  const known = (seat: ListedSeat) => {
    const own = ours.get(keyOf(seat));
    return own && seatLetters(own.sourceName) === seatLetters(seat.row.name) ? own : undefined;
  };

  let lists: SeatLists | undefined;
  for (let pass = 1; pass <= PASSES; pass++) {
    try {
      lists = await readLists(fetchPage, target);
    } catch (error) {
      if (pass === PASSES && !lists) throw error;
      continue;
    }
    let failuresInARow = 0;
    for (const listing of lists.listed) {
      const own = known(listing);
      if (!own || !listing.row.declared || checked.has(keyOf(listing))) continue;
      if (failuresInARow === GIVE_UP_AFTER) break;
      try {
        checked.set(keyOf(listing), checkSeat(listing.row, parseSeatPage(await fetchPage(listing.url)), own, now().toISOString()));
        failuresInARow = 0;
      } catch (error) {
        reasons.set(keyOf(listing), reasonOf(error));
        failuresInARow++;
      }
    }
    if (!lists.doubts.size && lists.listed.every((listing) => !listing.row.declared || !known(listing) || checked.has(keyOf(listing)))) break;
  }

  const { listed, doubts } = lists!;
  const rows = new Map(listed.filter(known).map((listing) => [keyOf(listing), listing]));
  if (!rows.size) throw new Error("none of the seats on ECI's results site is in this election's candidate list; check the folder");
  const collection: ResultCollection = {
    seats: [], held: [], corrected: [], unmatched: [],
    strangers: listed.filter((listing) => !known(listing)).map(({ row, state }) => `${row.number} ${row.name}, ${state}`),
    unlisted: ballots.filter((seat) => !rows.has(seatKey(seat))).map((seat) => seat.name),
  };

  for (const own of ballots) {
    const key = seatKey(own);
    const listing = rows.get(key);
    const before = last.get(key);
    const details = {
      kind: own.kind, state: own.state, stateSlug: own.stateSlug, number: own.number, name: own.name, slug: own.slug,
      sourceUrl: listing?.url ?? before?.sourceUrl ?? `${RESULTS_SITE}/`,
    };
    if (!listing?.row.declared) {
      if (before?.result) {
        collection.held.push({ seat: own.name, reason: listing ? "ECI no longer marks it declared" : "ECI no longer lists it", kept: true });
        collection.seats.push({ ...details, status: "declared", result: before.result, undeclaredSince: before.undeclaredSince ?? now().toISOString() });
      } else collection.seats.push({ ...details, status: listing?.row.leader ? "counting" : "no-count" });
      continue;
    }

    const read = checked.get(key);
    const same = read && before?.result && isDeepStrictEqual(figures(read.result), figures(before.result));
    const reason = read ? (same ? undefined : doubts.get(letters(listing.row.party))) : reasons.get(key) ?? "not tried, because the site kept failing";
    if (!read || reason) {
      collection.held.push({ seat: own.name, reason: reason!, kept: Boolean(before?.result) });
      collection.seats.push(before?.result ? { ...details, status: "declared", result: before.result } : { ...details, status: "checking" });
      continue;
    }
    if (read.unmatched.length) collection.unmatched.push({ seat: own.name, names: read.unmatched });
    if (before?.result && !same) collection.corrected.push({ seat: own.name, change: describeChange(before.result, read.result) });
    collection.seats.push({ ...details, status: "declared", result: same ? { ...read.result, readAt: before!.result!.readAt } : read.result });
  }
  return collection;
}

const outputDirectory = fileURLToPath(new URL("../../web/records/imported/results/", import.meta.url));
export const resultFile = (electionId: string, directory = outputDirectory) => path.join(directory, `${electionId}.json`);

async function readPublication(electionId: string, directory: string): Promise<ResultPublication | null> {
  const text = await readFile(resultFile(electionId, directory), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  return text === null ? null : JSON.parse(text) as ResultPublication;
}

// What the run log says. Seats still being counted are normal; a seat held back makes the run partial.
export function describeRun({ seats, held, strangers, unlisted, corrected, unmatched }: ResultCollection): { outcome: "succeeded" | "partial"; items: number; detail: string } {
  const count = (status: SeatState) => seats.filter((seat) => seat.status === status).length;
  const parts = [
    `${count("declared")} of ${seats.length} seats declared, ${count("counting")} being counted, ${count("no-count")} with no count`,
    corrected.length && `${corrected.length} corrected by ECI: ${corrected.map(({ seat, change }) => `${seat} (${change})`).join("; ")}`,
    held.length && `${held.length} held back: ${held.map(({ seat, reason, kept }) => `${seat} (${reason}${kept ? "; the earlier result stays" : ""})`).join("; ")}`,
    strangers.length && `not in our list of seats: ${strangers.join("; ")}`,
    unlisted.length && `not on ECI's results site: ${unlisted.join(", ")}`,
    unmatched.length && `${unmatched.reduce((sum, { names }) => sum + names.length, 0)} candidates not matched to the candidate list: ${unmatched.map(({ seat, names }) => `${seat} (${names.join(", ")})`).join("; ")}`,
  ];
  return { outcome: held.length || strangers.length ? "partial" : "succeeded", items: count("declared"), detail: parts.filter(Boolean).join("; ") };
}

export interface ResultSync {
  blobs: BlobStore;
  log?: (message: string) => void;
  directory?: string;
  ballotDirectory?: string;
  request?: typeof fetch;
  pauseMs?: number;
  now?: () => Date;
}

// One run for one election: reads the lists and every declared seat, stores the raw pages, then rewrites the
// election's file if anything but the time would change. The reference to the pages comes first in the
// detail, because the run log cuts a long one short.
export async function syncResults(target: ResultTarget, { blobs, log = () => {}, directory = outputDirectory, ballotDirectory, request, pauseMs, now = () => new Date() }: ResultSync) {
  const pages = bundlePages(blobs, { source: `eci-results-${target.electionId}` });
  const before = await readPublication(target.electionId, directory);
  let collection: ResultCollection;
  try {
    collection = await collectResults(portalFetcher(pages, request, pauseMs), target, { ballots: await readPublishedSeats(target.electionId, ballotDirectory), previous: before?.seats, now });
  } catch (error) {
    // The pages may show why it failed. If they cannot be stored either, the first error matters more.
    const ref = await pages.close().catch(() => null);
    throw new Error(`${ref ? `raw pages ${ref}; ` : ""}${reasonOf(error)}`, { cause: error });
  }
  // Nothing is published before the pages it came from are stored.
  const ref = await pages.close();
  const changed = !before || !isDeepStrictEqual(before.seats, JSON.parse(JSON.stringify(collection.seats)));
  if (changed) {
    const publication: ResultPublication = {
      schemaVersion: 1, electionId: target.electionId, changedAt: now().toISOString(),
      source: {
        title: "Results site", publisher: "Election Commission of India", url: `${RESULTS_SITE}/`,
        disclaimer: "ECI shows these figures as returning officers enter them. The final figures are in each seat's Form 20 and, later, in ECI's statistical report.",
      },
      seats: collection.seats,
    };
    const file = resultFile(target.electionId, directory);
    await mkdir(directory, { recursive: true });
    await writeFile(`${file}.tmp`, `${JSON.stringify(publication, null, 2)}\n`);
    await rename(`${file}.tmp`, file);
  }
  log(changed ? "results changed; file rewritten" : "no change since the last check");
  const run = describeRun(collection);
  return { ...run, detail: `raw pages ${ref}; ${run.detail}` };
}
