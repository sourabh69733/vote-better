import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

import type { BlobStore } from "./blob-store.js";
import { readableName } from "./export-lok-sabha-2024.js";
import { slugify } from "./normalize/eci-ge2024-detailed-result.js";
import { parseNominationPage, parseSeatOptions, parseStatePage, seatCandidates, type NominationCard, type NominationCounts, type SeatCandidate } from "./normalize/eci-nominations.js";
import { bundlePages, type PageBundle } from "./page-bundle.js";

// Candidate lists during a poll, from ECI's candidate affidavit portal. Returning officers enter
// each nomination as it is filed, then mark it accepted, rejected or withdrawn; the portal also
// lists the final contesting candidates in ballot order. One file per election in the calendar.

export const PORTAL = "https://affidavit.eci.gov.in";

export interface NominationTarget {
  // The election's id in the site calendar (web/records/elections.ts), and a short name for the source list.
  electionId: string;
  title: string;
  // The portal's first drop-down, e.g. "34-AC-BYE-4-63".
  electionType: string;
  // The portal's second drop-down, one per kind of seat, with the ECI state codes that vote.
  contests: { election: string; states: string[] }[];
}

export interface NominationSeat {
  kind: "assembly" | "lok-sabha";
  state: string;
  stateSlug: string;
  number: number;
  name: string;
  sourceName: string;
  slug: string;
  // The phase the seat votes in, counted from 1, when its state votes in more than one.
  phase?: number;
  sourceUrl: string;
  // Null when this seat's list has never been read; its candidates are then empty.
  papers: Omit<NominationCounts, "contesting"> | null;
  candidates: SeatCandidate[];
  // Set when the list could not be read: the day that began. The seat then holds the last list that was read.
  unreadSince?: string;
}

export interface NominationPublication {
  schemaVersion: 1;
  electionId: string;
  // The day the lists last changed on this site; the About page shows when they were last checked.
  changedOn: string;
  source: { title: string; publisher: string; url: string; disclaimer: string };
  seats: NominationSeat[];
}

// Add an election here once ECI announces it and the portal lists it. Codes come from the portal's drop-downs.
export const NOMINATION_TARGETS: NominationTarget[] = [
  {
    electionId: "bye-elections-october-2026",
    title: "bye-elections, October 2026",
    electionType: "34-AC-BYE-4-63",
    contests: [
      { election: "34-AC-BYE-4-63", states: ["S22", "U07", "S25"] },
      { election: "34-PC-BYE-2-64", states: ["S03"] },
    ],
  },
];

export type Fetcher = (url: string) => Promise<string>;

// "34-PC-BYE-2-64": election number, seat kind, election kind, a portal type code, the portal's database id.
function codes(election: string) {
  const [number, kind, type, , database] = election.split("-");
  if (!number || (kind !== "AC" && kind !== "PC") || !type || !database) throw new Error(`unexpected portal election code ${election}`);
  return { number, kind, type, database };
}

export function statePageUrl(target: NominationTarget, election: string, state: string) {
  return `${PORTAL}/CandidateCustomFilter?${new URLSearchParams({ electionType: target.electionType, election, states: state })}`;
}

// phase is the portal's own id for the phase, not its place in the schedule.
export function seatListUrl(target: NominationTarget, election: string, state: string, number: number, phase: number, status: "" | "100", page = 1) {
  const query = new URLSearchParams({ electionType: target.electionType, election, states: state, phase: String(phase), constId: String(number) });
  if (status) query.set("submitName", status);
  if (page > 1) query.set("page", String(page));
  return `${PORTAL}/CandidateCustomFilter?${query}`;
}

const CHANGED = "the list changed while it was being read";

// Every page of one list. The portal pages ten cards at a time and repeats its counters on each page.
async function readList(fetchPage: Fetcher, url: (page: number) => string, expected: (counts: NominationCounts) => number) {
  const cards: NominationCard[] = [];
  let counts: NominationCounts | undefined;
  for (let page = 1; page <= 100; page++) {
    const parsed = parseNominationPage(await fetchPage(url(page)));
    if (counts && !isDeepStrictEqual(counts, parsed.counts)) throw new Error(CHANGED);
    counts = parsed.counts;
    cards.push(...parsed.cards);
    if (!parsed.cards.length || cards.length >= expected(counts)) break;
  }
  if (cards.length !== expected(counts!)) throw new Error(`read ${cards.length} cards from ${url(1)}, the portal counts ${expected(counts!)}`);
  return { cards, counts: counts! };
}

// A seat in the state's list, before its nominations are read.
// phaseId is the portal's id; phase is the one voters know, and only set when the state has several.
export interface ListedSeat { election: string; state: string; stateName: string; phaseId: number; phase?: number; number: number; name: string }

// Before anyone files, a seat has no cards and every counter is zero; it is published with an empty list.
export async function collectSeat(fetchPage: Fetcher, target: NominationTarget, seat: ListedSeat): Promise<NominationSeat> {
  const { election, state, stateName, phaseId } = seat;
  const all = await readList(fetchPage, (page) => seatListUrl(target, election, state, seat.number, phaseId, "", page), (counts) => counts.all);
  // With no contesting candidate on the counter there is no list to read.
  const contesting = all.counts.contesting
    ? await readList(fetchPage, (page) => seatListUrl(target, election, state, seat.number, phaseId, "100", page), (counts) => counts.contesting)
    : { cards: [], counts: all.counts };
  if (!isDeepStrictEqual(all.counts, contesting.counts)) throw new Error(CHANGED);
  const stray = [...all.cards, ...contesting.cards].find((card) => card.constituency.toUpperCase() !== seat.name.toUpperCase() || card.state.toUpperCase() !== stateName.toUpperCase());
  if (stray) throw new Error(`seat ${seat.number} ${seat.name} lists a card for ${stray.constituency}, ${stray.state}`);
  const { contesting: _contesting, ...papers } = all.counts;
  return { ...seatDetails(target, seat), papers, candidates: seatCandidates(all.cards, contesting.cards, readableName) };
}

// Every seat the portal lists for the election, by phase.
async function listSeats(fetchPage: Fetcher, target: NominationTarget): Promise<ListedSeat[]> {
  const seats: ListedSeat[] = [];
  for (const { election, states } of target.contests) {
    const { number, kind, type, database } = codes(election);
    for (const state of states) {
      const before = seats.length;
      const { name, phases } = parseStatePage(await fetchPage(statePageUrl(target, election, state)), state);
      const numbered = phases.length > 1 && phases.every(({ label }, index) => label === index + 1);
      for (const { id, label } of phases) {
        const options = parseSeatOptions(await fetchPage(`${PORTAL}/allConstList/${state}/${number}/${kind}/${database}/${type}/${id}`));
        for (const option of options) seats.push({ election, state, stateName: name, phaseId: id, ...(numbered ? { phase: label } : {}), ...option });
      }
      if (seats.length === before) throw new Error(`${election} lists no seats for ${state}`);
    }
  }
  const keys = new Set<string>();
  for (const seat of seats) {
    const details = seatDetails(target, seat);
    if (keys.has(seatKey(details))) throw new Error(`the portal lists seat ${details.number} ${details.name} in ${details.stateSlug} twice`);
    keys.add(seatKey(details));
  }
  return seats;
}

// A seat's fixed details, the same whether or not its list could be read.
function seatDetails(target: NominationTarget, seat: ListedSeat) {
  const name = readableName(seat.name);
  return {
    kind: codes(seat.election).kind === "PC" ? "lok-sabha" as const : "assembly" as const,
    state: seat.stateName, stateSlug: slugify(seat.stateName), number: seat.number, name, sourceName: seat.name, slug: slugify(name),
    ...(seat.phase ? { phase: seat.phase } : {}),
    sourceUrl: seatListUrl(target, seat.election, seat.state, seat.number, seat.phaseId, ""),
  };
}

const seatKey = (seat: Pick<NominationSeat, "stateSlug" | "kind" | "number">) => `${seat.stateSlug}/${seat.kind}/${seat.number}`;

// Gives every seat its page address within its state. A seat already published keeps its address for good.
// A new one is addressed by its name, or, when another seat in the state has that name, by its official
// number and name ("42-shahpura"), the way result pages are; the kind of seat settles what is left.
function withAddresses(seats: readonly NominationSeat[], last: ReadonlyMap<string, NominationSeat>): NominationSeat[] {
  const known = seats.map((seat) => {
    const name = slugify(seat.name);
    return { state: seat.stateSlug, kept: last.get(seatKey(seat))?.slug, forms: [name, `${seat.number}-${name}`, `${seat.kind}-${seat.number}-${name}`] };
  });
  const addresses = known.map((seat) => {
    const others = known.filter((other) => other !== seat && other.state === seat.state);
    return seat.kept ?? seat.forms.find((form, index) => others.every((other) => other.kept !== form && other.forms[index] !== form));
  });
  const used = new Set<string>();
  return seats.map((seat, index) => {
    const slug = addresses[index];
    if (!slug || used.has(`${seat.stateSlug}/${slug}`)) throw new Error(`no address of its own for seat ${seat.number} ${seat.name} in ${seat.stateSlug}`);
    used.add(`${seat.stateSlug}/${slug}`);
    return { ...seat, slug };
  });
}

export interface NominationCollection {
  seats: NominationSeat[];
  // Seats whose list could not be read this time, and why. Each is in seats too, marked with unreadSince.
  unread: { seat: string; reason: string }[];
}

const PASSES = 3;
const GIVE_UP_AFTER = 5;

// Reads every seat. During filing hours some lists change while they are read, so a seat that fails is
// tried again after the others, up to three times in all. One that still fails keeps its last list from
// `previous` and is marked; it never stops the rest. The run fails only if no seat could be read.
export async function collectNominations(fetchPage: Fetcher, target: NominationTarget, { previous = [], today }: { previous?: readonly NominationSeat[]; today: string }): Promise<NominationCollection> {
  const listed = await listSeats(fetchPage, target);
  const last = new Map(previous.map((seat) => [seatKey(seat), seat]));
  const read = new Map<ListedSeat, NominationSeat>();
  const reasons = new Map<ListedSeat, string>();

  for (let pass = 1; pass <= PASSES; pass++) {
    let failuresInARow = 0;
    const pending = listed.filter((seat) => !read.has(seat));
    for (const listing of [...pending.filter((seat) => !reasons.has(seat)), ...pending.filter((seat) => reasons.has(seat))]) {
      // The portal is down or has changed; asking for hundreds more seats would only use up the run's time.
      if (failuresInARow === GIVE_UP_AFTER) break;
      try {
        const seat = await collectSeat(fetchPage, target, listing);
        const before = last.get(seatKey(seat))?.papers?.all;
        if (before && !seat.papers!.all) throw new Error(`the portal now counts no nominations, after ${before} before`);
        read.set(listing, seat);
        failuresInARow = 0;
      } catch (error) {
        reasons.set(listing, error instanceof Error ? error.message : String(error));
        failuresInARow++;
      }
    }
  }
  if (!read.size) throw new Error(`no seat could be read: ${[...reasons.values()][0]}`);

  const unread: NominationCollection["unread"] = [];
  const seats = listed.map((listing): NominationSeat => {
    const seat = read.get(listing);
    if (seat) return seat;
    const details = seatDetails(target, listing);
    const before = last.get(seatKey(details));
    unread.push({ seat: details.name, reason: reasons.get(listing) ?? "not tried, because the portal kept failing" });
    return { ...details, papers: before?.papers ?? null, candidates: before?.candidates ?? [], unreadSince: before?.unreadSince ?? today };
  });
  const found = new Set(seats.map(seatKey));
  for (const seat of previous) {
    if (found.has(seatKey(seat))) continue;
    unread.push({ seat: seat.name, reason: "missing from the portal's list of seats" });
    seats.push({ ...seat, unreadSince: seat.unreadSince ?? today });
  }

  return { seats: withAddresses(seats, last).sort((a, b) => a.state.localeCompare(b.state) || a.kind.localeCompare(b.kind) || a.number - b.number), unread };
}

export function buildPublication(target: NominationTarget, seats: NominationSeat[], today: string): NominationPublication {
  return {
    schemaVersion: 1,
    electionId: target.electionId,
    changedOn: today,
    source: {
      title: "Candidate affidavit portal", publisher: "Election Commission of India", url: `${PORTAL}/`,
      disclaimer: "ECI publishes this list as returning officers enter it and calls it tentative; the returning officer's list is final.",
    },
    seats,
  };
}

const outputDirectory = fileURLToPath(new URL("../../web/records/imported/nominations/", import.meta.url));
export const nominationFile = (electionId: string, directory = outputDirectory) => path.join(directory, `${electionId}.json`);

// The seats in the election's file, or none if it has not been collected before.
export async function readPublishedSeats(electionId: string, directory = outputDirectory): Promise<NominationSeat[]> {
  const text = await readFile(nominationFile(electionId, directory), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  return text === null ? [] : (JSON.parse(text) as NominationPublication).seats;
}

// What the run log says: partial, with each seat named, when some lists could not be read.
export function describeRun({ seats, unread }: NominationCollection): { outcome: "succeeded" | "partial"; items: number; detail: string } {
  const candidates = seats.reduce((sum, seat) => sum + seat.candidates.length, 0);
  const contesting = seats.reduce((sum, seat) => sum + seat.candidates.filter((candidate) => candidate.status === "contesting").length, 0);
  return {
    outcome: unread.length ? "partial" : "succeeded", items: candidates,
    detail: `${seats.length} seats, ${candidates} candidates, ${contesting} contesting${unread.length ? `; ${unread.length} not read, last list kept and marked: ${unread.map(({ seat, reason }) => `${seat} (${reason})`).join("; ")}` : ""}`,
  };
}

// Writes the election's file unless only the day would change, so an unchanged list opens no pull request.
export async function writePublication(publication: NominationPublication, directory = outputDirectory): Promise<boolean> {
  const file = nominationFile(publication.electionId, directory);
  const existing = await readFile(file, "utf8").then((text) => JSON.parse(text) as NominationPublication, () => null);
  if (existing && isDeepStrictEqual({ ...existing, changedOn: null }, { ...publication, changedOn: null })) return false;
  await mkdir(directory, { recursive: true });
  await writeFile(`${file}.tmp`, `${JSON.stringify(publication, null, 2)}\n`);
  await rename(`${file}.tmp`, file);
  return true;
}

// Fetches politely, hands every page to `pages` if given and retries a failed request twice.
export function portalFetcher(pages?: Pick<PageBundle, "keep">, request: typeof fetch = fetch, pauseMs = 300): Fetcher {
  const read = async (url: string) => {
    for (let attempt = 1; ; attempt++) {
      try {
        await new Promise((done) => setTimeout(done, pauseMs));
        const response = await request(url, { headers: { "User-Agent": "VoteBetter/0.1 (public civic research)" }, signal: AbortSignal.timeout(45_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
        return Buffer.from(await response.arrayBuffer());
      } catch (error) {
        if (attempt === 3) throw error;
        await new Promise((done) => setTimeout(done, 2000 * attempt));
      }
    }
  };
  return async (url) => {
    const body = await read(url);
    await pages?.keep(url, body);
    return body.toString("utf8");
  };
}

export interface NominationSync {
  blobs: BlobStore;
  today: string;
  log?: (message: string) => void;
  directory?: string;
  request?: typeof fetch;
  pauseMs?: number;
}

// One run for one election: reads every seat, stores the raw pages, then rewrites the election's file.
// The reference to the pages comes first in the detail, because the run log cuts a long one short.
export async function syncNominations(target: NominationTarget, { blobs, today, log = () => {}, directory = outputDirectory, request, pauseMs }: NominationSync) {
  const pages = bundlePages(blobs, { source: `eci-nominations-${target.electionId}` });
  let collection: NominationCollection;
  try {
    collection = await collectNominations(portalFetcher(pages, request, pauseMs), target, { previous: await readPublishedSeats(target.electionId, directory), today });
  } catch (error) {
    // The pages may show why it failed. If they cannot be stored either, the first error matters more.
    const ref = await pages.close().catch(() => null);
    throw new Error(`${ref ? `raw pages ${ref}; ` : ""}${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  // Nothing is published before the pages it came from are stored.
  const ref = await pages.close();
  const changed = await writePublication(buildPublication(target, collection.seats, today), directory);
  log(changed ? "list changed; file rewritten" : "no change since the last check");
  const run = describeRun(collection);
  return { ...run, detail: `raw pages ${ref}; ${run.detail}` };
}
