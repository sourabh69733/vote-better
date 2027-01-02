import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import SeatPage, { generateMetadata } from "../app/elections/[id]/[state]/[seat]/page";
import ElectionPage from "../app/elections/[id]/page";
import { elections } from "../records/elections";
import { findDeclaredSeat, formatTime, loadDeclared, validateDeclared, type DeclaredElection, type DeclaredSeat, type SeatState } from "./declared";
import type { Nominations } from "./nominations";
import { loadResults } from "./results";
import { resolveDeck, upcomingDeck } from "./share/decks";
import { candidatePreview, electionPreview } from "./share/previews";

// Made up from here on: Goa's 2027 dates, candidates and votes. Only the seat names are real.
const ID = "goa-assembly-2027";
const goa = elections.find((election) => election.id === ID)!;
Object.assign(goa, { announcedOn: "2027-01-10", polls: [{ date: "2027-02-14" }], countingOn: "2027-03-10" });
const base = loadResults("goa-assembly-2022")!.seats.map((seat) => ({
  kind: "assembly" as const, state: "Goa", stateSlug: "goa", number: seat.number!, name: seat.name, slug: seat.slug.replace(/^\d+-/, ""),
}));
const nominations: Nominations = {
  schemaVersion: 1, electionId: ID, changedOn: "2027-01-31", source: { title: "Candidate affidavit portal", publisher: "Election Commission of India", url: "https://affidavit.eci.gov.in/", disclaimer: "" },
  seats: base.map((seat) => ({
    ...seat, sourceName: seat.name.toUpperCase(), sourceUrl: "https://affidavit.eci.gov.in/", papers: { all: 2, accepted: 2, rejected: 0, withdrawn: 0 },
    candidates: ["Asha Example", "Balu Example"].map((name, index) => ({ name, sourceName: name.toUpperCase(), party: index ? "Blue Party" : "Red Party", status: "contesting" as const, ballot: index + 1, nominations: 1 })),
  })),
};
const declaredSeat = (seat: (typeof base)[number]): DeclaredSeat => ({
  ...seat, sourceUrl: `https://results.eci.gov.in/ResultTest/ConstituencywiseS05${seat.number}.htm`, status: "declared",
  result: {
    readAt: "2027-03-10T10:45:00.000Z", uncontested: false, margin: 4321,
    candidates: [
      { name: "Asha Example", sourceName: "ASHA EXAMPLE", party: "Red Party", votes: { evm: 10000, postal: 21, total: 10021 }, ballot: 1 },
      { name: "Balu Example", sourceName: "BALU EXAMPLE", party: "Blue Party", votes: { evm: 5700, postal: 0, total: 5700 }, ballot: 2 },
    ],
    nota: { evm: 79, postal: 0, total: 79 }, totals: { evm: 15779, postal: 21, total: 15800 },
  },
});
const seatsWith = (state: (index: number) => SeatState) => base.map((seat, index): DeclaredSeat => {
  const { result, ...rest } = declaredSeat(seat);
  const status = state(index);
  return { ...rest, status, ...(status === "declared" ? { result } : {}) };
});
const midCount = seatsWith((index) => (index < 12 ? "declared" : index === 12 ? "checking" : index === 13 ? "no-count" : "counting"));
const file: DeclaredElection = {
  schemaVersion: 1, electionId: ID, changedAt: "2027-03-10T10:45:00.000Z",
  source: { title: "Results site", publisher: "Election Commission of India", url: "https://results.eci.gov.in/", disclaimer: "ECI shows these figures as returning officers enter them." },
  seats: midCount,
};

// Records are read from the working folder, so the pages run in one that has the real results and these files.
const folder = mkdtempSync(join(tmpdir(), "declared-"));
for (const kind of ["nominations", "results"]) mkdirSync(join(folder, "records", "imported", kind), { recursive: true });
symlinkSync(join(process.cwd(), "records", "generated"), join(folder, "records", "generated"));
writeFileSync(join(folder, "records", "imported", "nominations", `${ID}.json`), JSON.stringify(nominations));
writeFileSync(join(folder, "records", "imported", "results", `${ID}.json`), JSON.stringify(file));
process.chdir(folder);

async function at<T>(now: string, draw: () => Promise<T> | T) {
  mock.timers.enable({ apis: ["Date"], now: new Date(now) });
  try { return await draw(); } finally { mock.timers.reset(); }
}
// Plain text, so a test does not depend on the comments React puts between pieces.
const plain = (html: string) => html.replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
const election = (now: string, seats: DeclaredSeat[]) => {
  loadDeclared(ID)!.seats = seats;
  return at(now, async () => plain(renderToStaticMarkup(await ElectionPage({ params: Promise.resolve({ id: ID }) }))));
};
const seatPage = (id: string, slug: string, now = "2027-03-10T12:00:00Z") =>
  at(now, async () => plain(renderToStaticMarkup(await SeatPage({ params: Promise.resolve({ id, state: "goa", seat: slug }) }))));
const COUNTING_DAY = "2027-03-10T12:00:00Z";
const NEXT_DAY = "2027-03-11T06:00:00Z";

test("on a state's page the count comes first, on one grid, with the last election below as a total only", async () => {
  const html = await election(COUNTING_DAY, midCount);
  assert.match(html, /12 of 40 seats declared<\/h2>/);
  assert.match(html, /Last changed here 10 Mar 2027, 4:15 pm/);
  assert.equal(html.match(/class="b-key"/g)!.length, 40);
  assert.doesNotMatch(html, /b-tile|as they voted in 2022/);
  assert.ok(html.indexOf("declared-heading") < html.indexOf("Last time, in 2022</h2>"));
  assert.ok(html.indexOf("Last time, in 2022</h2>") < html.indexOf("Schedule</h2>"));
  assert.match(html, /href="\/elections\/goa-assembly-2022"/);
});

test("the tag follows the count, not the calendar", async () => {
  const tag = (html: string) => html.match(/class="b-tag">([^<]+)/)![1];
  assert.equal(tag(await election(NEXT_DAY, midCount)), "Counting");
  assert.equal(tag(await election(COUNTING_DAY, seatsWith(() => "declared"))), "Counted");
  const oneLeft = seatsWith((index) => (index ? "declared" : "no-count"));
  assert.match(tag(await election(COUNTING_DAY, oneLeft)), /^Counting/, "on counting day the last seat may only be late");
  assert.equal(tag(await election(NEXT_DAY, oneLeft)), "Counted");
  const html = await election(NEXT_DAY, midCount);
  assert.doesNotMatch(html, /Results not collected on this site yet/);
  assert.doesNotMatch(html, /\/share\/upcoming\//, "that deck ends with the count, so its link would be dead");
});

test("a state too large for the board keeps its list, with seats by party only once nothing more is being counted", async () => {
  const id = "uttar-pradesh-assembly-2027";
  const up = elections.find((item) => item.id === id)!;
  Object.assign(up, { announcedOn: "2027-01-10", polls: [{ date: "2027-02-14" }], countingOn: "2027-03-10" });
  const all = loadResults("uttar-pradesh-assembly-2022")!.seats.map((seat) => ({ ...declaredSeat(base[0]), state: seat.state, stateSlug: seat.stateSlug, number: seat.number!, name: seat.name, slug: seat.slug }));
  const some = all.map((seat, index): DeclaredSeat => (index < 12 ? seat : { ...seat, status: "counting", result: undefined }));
  writeFileSync(join(folder, "records", "imported", "results", `${id}.json`), JSON.stringify({ ...file, electionId: id, seats: some }));
  const draw = () => at(COUNTING_DAY, async () => plain(renderToStaticMarkup(await ElectionPage({ params: Promise.resolve({ id }) }))));
  const part = await draw();
  assert.match(part, /Results so far[\s\S]*ECI has declared 12 of 403 seats\./);
  assert.doesNotMatch(part, /b-key|Seats won by each party/);
  assert.match(part, /Who won each seat in 2022/);
  loadDeclared(id)!.seats = all;
  assert.match(await draw(), /ECI has declared all 403 seats\.[\s\S]*Seats won by each party[\s\S]*?Red Party<\/span><b[^>]*>403 seats/);
});

test("a declared seat shows every candidate's votes, the source and the time read", async () => {
  loadDeclared(ID)!.seats = midCount;
  const html = await seatPage(ID, base[0].slug);
  assert.match(html, /Won the seat/);
  assert.match(html, /4,321 votes<\/strong> over Balu Example \(Blue Party\)/);
  assert.match(html, /10,000 on voting machines, 21 by post/);
  assert.match(html, /None of the above \(NOTA\)[\s\S]*79 votes/);
  assert.match(html, /Election Commission of India, results site[\s\S]*Read 10 Mar 2027, 4:15 pm/);
  assert.doesNotMatch(html, /Results are not on this site yet|Ballot no\./);
  const params = Promise.resolve({ id: ID, state: "goa", seat: base[0].slug });
  assert.match(String((await generateMetadata({ params })).title), /: result \|/);

  Object.assign(findDeclaredSeat(ID, "goa", base[0].slug)!, { undeclaredSince: "2027-03-10T11:45:00.000Z" });
  assert.match(await seatPage(ID, base[0].slug), /This result may change\.[\s\S]*10 Mar 2027, 5:15 pm/);
});

test("a seat without a result says why and keeps its candidate list", async () => {
  loadDeclared(ID)!.seats = midCount;
  for (const [index, line] of [[20, /Still being counted\. ECI has not declared a result here yet\./], [12, /ECI has declared a result here\. This site shows it once/], [13, /ECI's results site does not show a count for this seat\./]] as const) {
    const html = await seatPage(ID, base[index].slug);
    assert.match(html, line);
    assert.match(html, /Ballot no\. 1/);
    assert.doesNotMatch(html, /Won the seat|Results are not on this site yet/);
  }
});

test("the 2022 page points to the 2027 winner once that seat is declared", async () => {
  loadDeclared(ID)!.seats = midCount;
  const old = loadResults("goa-assembly-2022")!.seats;
  assert.match(await seatPage("goa-assembly-2022", old[0].slug), /This seat has voted again\.[\s\S]*See the 2027 result: Asha Example/);
  assert.doesNotMatch(await seatPage("goa-assembly-2022", old[20].slug), /This seat has voted again|See the 2027 result/);
});

test("no share deck or link preview carries a count that is still going on", async () => {
  loadDeclared(ID)!.seats = midCount;
  await at(NEXT_DAY, () => {
    const { slug } = base[0];
    for (const key of [["seat", ID, "goa", slug], ["quiz", ID, "goa", slug], ["closest", ID, "goa"]]) assert.equal(resolveDeck(key), null, key.join("/"));
    assert.equal(upcomingDeck(goa), null);
    const ballot = JSON.stringify(resolveDeck(["ballot", ID, "goa", slug]));
    assert.match(ballot, /Asha Example/);
    assert.doesNotMatch(ballot, /10,?021|4,?321|result/i);
    assert.doesNotMatch(JSON.stringify(electionPreview(goa)), /declared|won|Asha/i);
    const listed = nominations.seats[0];
    const waiting = candidatePreview(goa, nominations, listed)!;
    assert.equal(waiting.statLabel, "on the ballot");
    const done = candidatePreview(goa, nominations, listed, { declared: true })!;
    assert.deepEqual([done.line, done.stat], ["The result is declared. See every candidate's votes.", undefined]);
  });
});

test("a file whose results do not hold together is refused", () => {
  const change = (edit: (seat: DeclaredSeat) => void) => {
    const copy = structuredClone({ ...file, seats: [declaredSeat(base[0])] });
    edit(copy.seats[0]);
    return () => validateDeclared(copy, ID);
  };
  assert.doesNotThrow(change(() => {}));
  assert.throws(change((seat) => { seat.status = "counting"; }), /if, and only if/);
  assert.throws(change((seat) => { seat.result!.margin = 1; }), /margin/);
  assert.throws(change((seat) => { seat.result!.totals!.total = 1; }), /do not add up/);
  assert.throws(change((seat) => { seat.result!.candidates.reverse(); }), /order of votes/);
  assert.throws(() => validateDeclared(file, "punjab-assembly-2027"), /not for punjab/);
  assert.equal(formatTime("2027-03-10T18:31:00.000Z"), "11 Mar 2027, 12:01 am");
});
