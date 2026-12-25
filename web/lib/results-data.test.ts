import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { loadDeclared } from "./declared";
import { loadNominations } from "./nominations";
import { isResultElection, type ElectionResults, validateResults } from "./results";

// Checks the figures in every published result file, so that a data pull request with a wrong one cannot pass.
// The seat counts are written here by hand: read from the file, a missing seat would go unnoticed.
const SEATS: Record<string, number> = {
  "lok-sabha-2024": 543, "lok-sabha-2019": 543, "lok-sabha-2014": 543,
  "rajasthan-assembly-2023": 200, "goa-assembly-2022": 40, "manipur-assembly-2022": 60, "punjab-assembly-2022": 117,
  "uttarakhand-assembly-2022": 70, "uttar-pradesh-assembly-2022": 403,
  "rajasthan-bye-elections-november-2024": 7, "rajasthan-bye-election-anta-2025": 1, "rajasthan-bye-election-bagidora-2024": 1,
};

const INVISIBLE = /[\u00ad\u200b-\u200f\u2060\ufeff]/;

function problems({ seats }: Pick<ElectionResults, "seats">, expected: number | undefined): string[] {
  const found: string[] = [];
  if (seats.length !== expected) found.push(`has ${seats.length} seats, expected ${expected}`);
  const addresses = new Set<string>();
  for (const seat of seats) {
    const at = `${seat.stateSlug}/${seat.slug}`;
    if (addresses.has(at)) found.push(`${at}: address used twice`);
    addresses.add(at);
    if (INVISIBLE.test(seat.name)) found.push(`${at}: invisible character in the seat's name`);
    // Won unopposed, or left out of ECI's detailed file: there are no votes to add up.
    if (seat.unopposed || seat.winnerOnly) continue;
    const { electors, votesPolled, validVotes, candidates } = seat;
    if (electors === null || votesPolled === null || validVotes === null) { found.push(`${at}: a total is missing`); continue; }
    if (candidates.reduce((sum, { votes }) => sum + votes, 0) !== validVotes) found.push(`${at}: votes do not add up to the valid votes`);
    if (validVotes > votesPolled) found.push(`${at}: more valid votes than votes polled`);
    if (votesPolled > electors) found.push(`${at}: more votes polled than electors`);
    if (candidates.some(({ rank, votes }, index) => rank !== index + 1 || (index > 0 && votes > candidates[index - 1].votes))) found.push(`${at}: candidates are not in rank order`);
    if (new Set(candidates.map(({ slug }) => slug)).size !== candidates.length) found.push(`${at}: two candidates share an address`);
    for (const { name, slug } of candidates) if (INVISIBLE.test(name)) found.push(`${at}/${slug}: invisible character in the name`);
  }
  return found;
}

const read = (folder: string) => readdirSync(join(process.cwd(), "records", folder)).filter((name) => name.endsWith(".json"))
  .map((name) => ({ id: name.slice(0, -".json".length), data: JSON.parse(readFileSync(join(process.cwd(), "records", folder, name), "utf8")) as unknown }));
const files = read("generated").filter(({ data }) => Array.isArray((data as ElectionResults).seats)) as { id: string; data: ElectionResults }[];

test("every published result file has all its seats and figures that agree", () => {
  assert.ok(files.length >= 9, "all the published elections are here");
  for (const { id, data } of files) {
    assert.ok(isResultElection(id), `${id} is not an election the site knows`);
    validateResults(data, id);
    assert.deepEqual(problems(data, SEATS[id]), [], id);
  }
});

test("every file of results declared on counting day is valid and covers the election's candidate list", () => {
  for (const { id } of read("imported/results")) {
    if (isResultElection(id)) continue; // ECI's statistical report has replaced it.
    assert.equal(loadDeclared(id)?.seats.length, loadNominations(id)?.seats.length, id);
  }
});

test("each kind of wrong figure is caught", () => {
  const goa = files.find(({ id }) => id === "goa-assembly-2022")!.data;
  const after = (change: (seats: ElectionResults["seats"]) => void) => {
    const data = structuredClone(goa);
    change(data.seats);
    return problems(data, 40).join("; ");
  };
  assert.equal(after(() => {}), "");
  assert.match(after((seats) => { seats.pop(); }), /has 39 seats, expected 40/);
  assert.match(after(([seat]) => { seat.candidates[0].votes += 1; }), /do not add up/);
  assert.match(after(([seat]) => { seat.votesPolled = seat.validVotes! - 1; }), /more valid votes/);
  assert.match(after(([seat]) => { seat.electors = seat.votesPolled! - 1; }), /more votes polled/);
  assert.match(after(([seat]) => { seat.electors = null; }), /a total is missing/);
  assert.match(after(([seat]) => { seat.candidates.reverse(); }), /not in rank order/);
  assert.match(after(([seat]) => { seat.candidates[1].slug = seat.candidates[0].slug; }), /share an address/);
  assert.match(after(([first, second]) => { second.slug = first.slug; }), /address used twice/);
  assert.match(after(([seat]) => { seat.candidates[0].name = "Upen\u200ddra"; }), /invisible character/);
});
