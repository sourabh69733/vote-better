import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { LocalBlobStore } from "../src/blob-store.js";
import type { NominationSeat } from "../src/eci-nominations.js";
import { collectResults, describeRun, resultFile, syncResults, type ResultPublication, type ResultSeat, type ResultTarget } from "../src/eci-results.js";
import { parsePartyTotals, parseSeatBoxes, parseSeatList, parseSeatPage } from "../src/normalize/eci-results.js";
import { readPages } from "../src/page-bundle.js";

// Real pages, trimmed to their tables. Each file's first line says where it came from.
const saved = (name: string) => readFile(fileURLToPath(new URL(`fixtures/eci-results/${name}`, import.meta.url)), "utf8");

test("reads a declared seat's votes", async () => {
  const page = parseSeatPage(await saved("seat-thattanchavady.html"));
  assert.deepEqual({ number: page.number, name: page.name, state: page.state, uncontested: page.uncontested }, { number: 9, name: "THATTANCHAVADY", state: "Puducherry", uncontested: false });
  assert.deepEqual(page.totals, { evm: 21756, postal: 101, total: 21857 });
  assert.equal(page.rows[0].name, "ASHOK ANAND");
  assert.equal(page.rows[0].votes.total, 13358);
  assert.deepEqual([page.rows.at(-1)!.name, page.rows.at(-1)!.party], ["NOTA", "None of the Above"]);
});

test("reads an uncontested seat, which has no votes", async () => {
  const page = parseSeatPage(await saved("seat-surat-uncontested.html"));
  assert.equal(page.uncontested, true);
  assert.deepEqual(page.rows.map(({ name, party }) => [name, party]), [["MUKESHKUMAR CHANDRAKAANT DALAL", "Bharatiya Janata Party"]]);
  assert.equal(page.totals, null);
});

test("tells declared seats from seats still being counted and a seat with no count", async () => {
  const counting = parseSeatList(await saved("list-west-bengal-counting.html"));
  assert.equal(counting.state, "West Bengal");
  assert.equal(counting.pages.length, 15);
  assert.deepEqual(counting.rows.map(({ name, declared }) => [name, declared]), [["ALIPURDUARS", false], ["ARAMBAG", true]]);
  // Falta had no result on ECI's site when the other 293 seats were declared.
  const falta = parseSeatList(await saved("list-west-bengal-falta.html")).rows.find((row) => row.name === "FALTA");
  assert.deepEqual(falta, { number: 144, name: "FALTA", declared: false, leader: "", party: "", margin: null });
});

test("reads a bye-election's boxes and the seats won by each party", async () => {
  const boxes = parseSeatBoxes(await saved("boxes-october-2026.html"));
  assert.equal(boxes.length, 5);
  assert.deepEqual(boxes[0], { page: "U079", state: "Puducherry", number: 9, name: "THATTANCHAVADY", declared: true, leader: "ASHOK ANAND", party: "All India N.R. Congress", margin: null });
  const final = parsePartyTotals(await saved("parties-puducherry.html"));
  assert.equal(final.won.get("All India N.R. Congress"), 12);
  assert.equal(final.leading, 0);
  const counting = parsePartyTotals(await saved("parties-jammu-kashmir-counting.html"));
  assert.equal([...counting.won.values()].reduce((sum, count) => sum + count, 0), 58);
  assert.equal(counting.leading, 32);
});

test("fails loudly when the results site changes", async () => {
  for (const parse of [parseSeatPage, parseSeatList, parseSeatBoxes, parsePartyTotals]) assert.throws(() => parse("<html>maintenance</html>"));
  assert.throws(() => parseSeatPage("<h2>Assembly Constituency 9 - A (Goa)</h2>"), /no table of votes/);
});

// Everything below is made up: a state called Testland with three seats, in the results site's markup.
type Person = [name: string, party: string, evm: number, postal: number];
interface Made { number: number; name: string; status: "Result Declared" | "Result in Progress" | "blank"; people: Person[]; margin?: number; rounds?: string; total?: number; uncontested?: boolean }

const people: Person[] = [["ASHA KUMARI", "Red Party", 900, 10], ["BALU R.", "Blue Party", 500, 5], ["CHITRA", "Independent", 80, 0]];
const made = (): Made[] => [
  { number: 1, name: "NORTH (SC)", status: "Result Declared", people },
  { number: 2, name: "SOUTH", status: "Result in Progress", people: [["DEV", "Red Party", 20, 0], ["ESHA", "Blue Party", 10, 0]] },
  { number: 3, name: "EAST", status: "blank", people: [] },
];

function site(seats: Made[], { won }: { won?: Record<string, number> } = {}) {
  const ranked = (seat: Made) => [...seat.people].sort((a, b) => b[2] + b[3] - a[2] - a[3]);
  const cell = (value: string | number) => `<td align='left'>${value}</td>`;
  const party = (name: string) => `${cell(name)}<td><span class='tooltip-icon' style='display:block'>i</span><div class='tooltip'><table><tbody><tr><td>Won In</td><td>:</td><td>9</td></tr></tbody></table></div></td>`;
  const row = (seat: Made) => {
    const [first, second] = ranked(seat);
    const margin = first && second ? first[2] + first[3] - second[2] - second[3] : "-";
    return `<tr><td align='left'>${seat.name}</td><td align='right'>${seat.number}</td>${cell(first?.[0] ?? "")}${party(first?.[1] ?? "")}${cell(second?.[0] ?? "")}${party(second?.[1] ?? "")}${cell(seat.margin ?? margin)}${cell("-")}${cell(seat.status === "blank" ? "Result in Progress" : seat.status)}</tr>`;
  };
  const totals = won ?? seats.filter((seat) => seat.status === "Result Declared").reduce<Record<string, number>>((sum, seat) => ({ ...sum, [ranked(seat)[0][1]]: (sum[ranked(seat)[0][1]] ?? 0) + 1 }), {});
  const pages: Record<string, string> = {
    "statewiseX011.htm": `<h2>Testland</h2> Status Known For 2 out of 3 <a href='statewiseX011.htm'>1</a><table><tbody>${seats.map(row).join("")}</tbody></table>`,
    "partywiseresult-X01.htm": `<table>${Object.entries(totals).map(([name, count]) => `<tr><td>${name} - XX</td><td>${count}</td><td>0</td><td>${count}</td></tr>`).join("")}<tr><th>Total</th><th>${Object.values(totals).reduce((sum, count) => sum + count, 0)}</th><th>0</th></tr></table>`,
  };
  for (const seat of seats) {
    const rows: Person[] = seat.uncontested ? seat.people : [...seat.people, ["NOTA", "None of the Above", 20, 1]];
    const evm = rows.reduce((sum, person) => sum + person[2], 0);
    const postal = rows.reduce((sum, person) => sum + person[3], 0);
    pages[`ConstituencywiseX01${seat.number}.htm`] = `<h2>Assembly Constituency <span> ${seat.number} - ${seat.name}<Strong> (Testland)</Strong></span></h2>
      Status of EVM Round: <span>${(seat.rounds ?? "4/4").split("/")[0]}</span>/${(seat.rounds ?? "4/4").split("/")[1]}
      <table><thead><tr><th>EVM Votes</th></tr></thead><tbody>${rows.map(([name, partyName, e, p], index) => `<tr>${[index + 1, seat.uncontested ? `${name} ( Uncontested )` : name, partyName, ...(seat.uncontested ? ["-", "-", "-"] : [e, p, e + p]), "-"].map(cell).join("")}</tr>`).join("")}</tbody>
      <tfoot><tr>${["", "Total", "", evm, postal, seat.total ?? evm + postal, ""].map((value) => `<th>${value}</th>`).join("")}</tr></tfoot></table>`;
  }
  return pages;
}

const target: ResultTarget = { electionId: "testland-2027", title: "Testland", contests: [{ folder: "ResultTest", kind: "assembly", states: ["X01"] }] };
const ballots = made().map((seat): NominationSeat => ({
  kind: "assembly", state: "Testland", stateSlug: "testland", number: seat.number, name: seat.name, sourceName: seat.name.replace(" (SC)", ""), slug: seat.name.toLowerCase().replace(" (sc)", ""), sourceUrl: "https://example.org/",
  papers: { all: 3, accepted: 3, rejected: 0, withdrawn: 0 },
  candidates: seat.people.map(([name, party], index) => ({ name, sourceName: name, party, status: "contesting", ballot: index + 1, nominations: 1 })),
}));
const reader = (pages: Record<string, string>, asked: string[] = []) => async (url: string) => {
  const name = url.split("/").at(-1)!;
  asked.push(name);
  if (!(name in pages)) throw new Error(`HTTP 404 for ${url}`);
  return pages[name];
};
const at = (time: string) => () => new Date(time);
const collect = (pages: Record<string, string>, previous: ResultSeat[] = [], time = "2027-03-10T06:00:00.000Z") => collectResults(reader(pages), target, { ballots, previous, now: at(time) });

test("publishes a declared seat and says only how far the others have got", async () => {
  const run = await collect(site(made()));
  assert.deepEqual(run.seats.map(({ slug, status, result }) => [slug, status, Boolean(result)]), [["north", "declared", true], ["south", "counting", false], ["east", "no-count", false]]);
  assert.ok(!JSON.stringify(run.seats).includes("DEV"), "a leader is never published");
  const [north] = run.seats;
  assert.deepEqual(north.result, {
    readAt: "2027-03-10T06:00:00.000Z", uncontested: false, margin: 405,
    candidates: [
      { name: "Asha Kumari", sourceName: "ASHA KUMARI", party: "Red Party", votes: { evm: 900, postal: 10, total: 910 }, ballot: 1 },
      { name: "Balu R.", sourceName: "BALU R.", party: "Blue Party", votes: { evm: 500, postal: 5, total: 505 }, ballot: 2 },
      { name: "Chitra", sourceName: "CHITRA", party: "Independent", votes: { evm: 80, postal: 0, total: 80 }, ballot: 3 },
    ],
    nota: { evm: 20, postal: 1, total: 21 }, totals: { evm: 1500, postal: 16, total: 1516 },
  });
  assert.equal(north.sourceUrl, "https://results.eci.gov.in/ResultTest/ConstituencywiseX011.htm");
  assert.deepEqual(describeRun(run), { outcome: "succeeded", items: 1, detail: "1 of 3 seats declared, 1 being counted, 1 with no count" });
});

test("holds back a seat that fails a check, and names it", async () => {
  const broken: [Partial<Made>, RegExp][] = [
    [{ total: 1517 }, /add up to 1516 votes/],
    [{ margin: 400 }, /margin is 405 on its page, 400 in the list/],
    [{ rounds: "3/4" }, /3 of 4 rounds/],
    [{ people: [["ASHA KUMARI", "Red Party", 500, 0], ["BALU R.", "Blue Party", 500, 0]] }, /the same votes/],
  ];
  for (const [change, reason] of broken) {
    const [north, ...rest] = made();
    const run = await collect(site([{ ...north, ...change }, ...rest]));
    assert.equal(run.seats[0].status, "checking");
    assert.equal(run.seats[0].result, undefined);
    assert.match(run.held[0].reason, reason);
    assert.equal(describeRun(run).outcome, "partial");
    assert.match(describeRun(run).detail, /1 held back: NORTH/);
  }
  const otherSeat = site(made());
  otherSeat["ConstituencywiseX011.htm"] = otherSeat["ConstituencywiseX012.htm"];
  assert.match((await collect(otherSeat)).held[0].reason, /its page is for 2 SOUTH/);
  const otherWinner = site(made());
  otherWinner["statewiseX011.htm"] = otherWinner["statewiseX011.htm"].replace("ASHA KUMARI", "SOMEONE ELSE");
  assert.match((await collect(otherWinner)).held[0].reason, /the list of seats says SOMEONE ELSE/);
});

test("holds back new winners of a party whose total differs from ECI's, and keeps what is published", async () => {
  const [north, south, east] = made();
  const both = [north, { ...south, status: "Result Declared" as const }, east];
  const first = await collect(site(made()));
  const run = await collect(site(both, { won: { "Red Party": 1 } }), first.seats);
  assert.equal(run.seats[0].status, "declared");
  assert.equal(run.seats[1].status, "checking");
  assert.deepEqual(run.held, [{ seat: "SOUTH", reason: "Red Party has 2 declared seats in the list, 1 in ECI's party totals", kept: false }]);
});

test("reads again when ECI's pages disagree for a moment", async () => {
  const stale = site(made(), { won: {} });
  const fresh = site(made());
  let reads = 0;
  const run = await collectResults(async (url) => {
    if (url.includes("partywise")) return (reads++ ? fresh : stale)["partywiseresult-X01.htm"];
    return reader(fresh)(url);
  }, target, { ballots });
  assert.equal(reads, 2);
  assert.equal(run.seats[0].status, "declared");
  assert.deepEqual(run.held, []);
});

test("holds back a seat whose number and name are not ours", async () => {
  const [north, ...rest] = made();
  const run = await collect(site([{ ...north, name: "NORTHWEST" }, ...rest]));
  assert.deepEqual(run.strangers, ["1 NORTHWEST, Testland"]);
  assert.deepEqual(run.unlisted, ["NORTH (SC)"]);
  assert.equal(run.seats[0].status, "no-count");
  assert.equal(describeRun(run).outcome, "partial");
  await assert.rejects(collectResults(reader(site(made())), target, { ballots: [] }), /run eci-nominations-testland-2027 first/);
});

test("takes an uncontested winner without votes", async () => {
  const [north, ...rest] = made();
  const run = await collect(site([{ ...north, uncontested: true, people: [people[0]] }, ...rest]));
  assert.deepEqual(run.seats[0].result, {
    readAt: "2027-03-10T06:00:00.000Z", uncontested: true, margin: null, nota: null, totals: null,
    candidates: [{ name: "Asha Kumari", sourceName: "ASHA KUMARI", party: "Red Party", votes: null, ballot: 1 }],
  });
});

test("links a candidate only when the name and party match one person on each side", async () => {
  const twins: Person[] = [["ASHA KUMARI", "Red Party", 900, 10], ["RAM", "Independent", 50, 0], ["RAM", "Independent", 40, 0], ["BALU RAO", "Blue Party", 30, 0]];
  const [north, ...rest] = made();
  const own = { ...ballots[0], candidates: ([["ASHA  KUMARI", "Red Party"], ["BALU R.", "Blue Party"], ["RAM", "Independent"], ["RAM", "Independent"]] as const).map(([name, party], index) => ({ name, sourceName: name, party, status: "contesting" as const, ballot: index + 1, nominations: 1 })) };
  const run = await collectResults(reader(site([{ ...north, people: twins }, ...rest])), target, { ballots: [own, ...ballots.slice(1)] });
  assert.deepEqual(run.seats[0].result!.candidates.map(({ ballot }) => ballot), [1, null, null, null]);
  assert.equal(run.unmatched[0].names.length, 6);
  assert.match(describeRun(run).detail, /6 candidates not matched to the candidate list: NORTH \(SC\) \(RAM in the result/);
});

test("a correction replaces the result and is described; the same figures keep their first time", async () => {
  const first = await collect(site(made()));
  const again = await collect(site(made()), first.seats, "2027-03-10T09:00:00.000Z");
  assert.deepEqual(again.seats, first.seats);
  const [north, ...rest] = made();
  const fixed = await collect(site([{ ...north, people: [["ASHA KUMARI", "Red Party", 900, 10], ["BALU R.", "Blue Party", 1000, 5], people[2]] }, ...rest]), first.seats, "2027-03-10T09:00:00.000Z");
  assert.equal(fixed.seats[0].result!.candidates[0].name, "Balu R.");
  assert.equal(fixed.seats[0].result!.readAt, "2027-03-10T09:00:00.000Z");
  assert.match(describeRun(fixed).detail, /1 corrected by ECI: NORTH \(SC\) \(ASHA KUMARI 910, margin 405 is now BALU R\. 1005, margin 95; votes changed for 1 of 3 candidates\)/);
});

test("a published result outlives a failed read, and is marked when ECI takes the declaration back", async () => {
  const first = await collect(site(made()));
  const { "ConstituencywiseX011.htm": _gone, ...without } = site(made());
  const failed = await collect(without, first.seats);
  assert.deepEqual(failed.seats, first.seats);
  assert.match(describeRun(failed).detail, /HTTP 404 .*the earlier result stays/);

  const [north, ...rest] = made();
  const undone = await collect(site([{ ...north, status: "Result in Progress" }, ...rest]), first.seats, "2027-03-10T09:00:00.000Z");
  assert.deepEqual(undone.seats[0].result, first.seats[0].result);
  assert.equal(undone.seats[0].undeclaredSince, "2027-03-10T09:00:00.000Z");
  const back = await collect(site(made()), undone.seats, "2027-03-10T10:00:00.000Z");
  assert.equal(back.seats[0].undeclaredSince, undefined);
});

test("stops asking when the site keeps failing", async () => {
  const many = Array.from({ length: 20 }, (_, index): Made => ({ number: index + 1, name: `SEAT ${index + 1}`, status: "Result Declared", people }));
  const pages = Object.fromEntries(Object.entries(site(many)).filter(([name]) => !name.startsWith("Constituencywise")));
  const asked: string[] = [];
  const own = many.map((seat) => ({ ...ballots[0], number: seat.number, name: seat.name, sourceName: seat.name }));
  const run = await collectResults(reader(pages, asked), target, { ballots: own });
  assert.equal(asked.filter((name) => name.startsWith("Constituencywise")).length, 15, "five a pass");
  assert.ok(run.seats.every((seat) => seat.status === "checking"));
});

test("a run stores its pages, then writes the file, and leaves an unchanged file alone", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "results-"));
  const ballotDirectory = await mkdtemp(path.join(tmpdir(), "ballots-"));
  await writeFile(path.join(ballotDirectory, "testland-2027.json"), JSON.stringify({ seats: ballots }));
  const blobs = new LocalBlobStore(path.join(directory, "raw"));
  const pages = site(made());
  const request = (async (url: string) => {
    const body = pages[url.split("/").at(-1)!];
    return new Response(body ?? "", { status: body ? 200 : 404 });
  }) as typeof fetch;
  const options = { blobs, directory, ballotDirectory, request, pauseMs: 0 };
  const run = await syncResults(target, { ...options, now: at("2027-03-10T06:00:00.000Z") });
  const ref = run.detail.match(/^raw pages (sha256\/[0-9a-f]{64}); /)![1];
  const kept = await readPages(blobs, ref);
  assert.equal(kept.length, 3);
  assert.equal(kept[2].body.toString("utf8"), pages["ConstituencywiseX011.htm"]);
  const file = resultFile("testland-2027", directory);
  const written = await readFile(file, "utf8");
  assert.equal((JSON.parse(written) as ResultPublication).changedAt, "2027-03-10T06:00:00.000Z");
  await syncResults(target, { ...options, now: at("2027-03-10T09:00:00.000Z") });
  assert.equal(await readFile(file, "utf8"), written);

  const noStore = { put: async () => { throw new Error("bucket is down"); }, get: blobs.get.bind(blobs) } as unknown as LocalBlobStore;
  const empty = await mkdtemp(path.join(tmpdir(), "results-"));
  await assert.rejects(syncResults(target, { ...options, blobs: noStore, directory: empty }), /bucket is down/);
  await assert.rejects(readFile(resultFile("testland-2027", empty)), /ENOENT/);
});
