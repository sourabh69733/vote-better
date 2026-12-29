import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import NominationSeat from "../components/election/NominationSeat";
import type { DeclaredSeat } from "./declared";
import type { Election } from "./elections";
import { listStage, type CandidateStatus, type NominationCandidate, type Nominations, type NominationSeat as Seat } from "./nominations";

// Everything here is made up: the state, the seat, the people and the parties. Records hold only what ECI published.
const election: Election = {
  id: "example-assembly-2027", body: "assembly", name: "Legislative Assembly of Example", states: ["Example"], announcedOn: "2027-01-05",
  polls: [{ date: "2027-02-14" }], countingOn: "2027-03-10", sources: [],
};
const person = (name: string, status: CandidateStatus, ballot: number | null = null, party = "Example Party"): NominationCandidate =>
  ({ name, sourceName: name.toUpperCase(), party, status, ballot, nominations: 1 });
const count = (candidates: NominationCandidate[]) => {
  const of = (...statuses: CandidateStatus[]) => candidates.filter((candidate) => statuses.includes(candidate.status)).length;
  return { all: candidates.length, accepted: of("accepted", "contesting"), rejected: of("rejected"), withdrawn: of("withdrawn") };
};
const seatOf = (candidates: NominationCandidate[], change: Partial<Seat> = {}): Seat => ({
  kind: "assembly", state: "Example", stateSlug: "example", number: 1, name: "Sample Town", sourceName: "SAMPLE TOWN", slug: "sample-town",
  sourceUrl: "https://affidavit.eci.gov.in/example", papers: count(candidates), candidates, ...change,
});

function pageOn(day: string, seat: Seat, counted?: DeclaredSeat) {
  const nominations: Nominations = {
    schemaVersion: 1, electionId: election.id, changedOn: "2027-01-25", seats: [seat],
    source: { title: "Candidate affidavit portal", publisher: "Election Commission of India", url: "https://affidavit.eci.gov.in/", disclaimer: "The returning officer's list is final." },
  };
  mock.timers.enable({ apis: ["Date"], now: new Date(`${day}T06:00:00Z`) });
  try {
    return renderToStaticMarkup(createElement(NominationSeat, { election, nominations, seat, ...(counted ? { count: { seat: counted, source: nominations.source } } : {}) })).replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
  } finally {
    mock.timers.reset();
  }
}
const names = (html: string) => [...html.matchAll(/<span class="name">([^<]+)/g)].map((match) => match[1]);
const SHARE = /Play story|\/share\/ballot\//;

test("a list never read is called missing, before and after the poll, and never empty", () => {
  const seat = seatOf([], { papers: null, unreadSince: "2027-01-22" });
  assert.equal(listStage(seat), "missing");
  const before = pageOn("2027-01-25", seat);
  assert.match(before, /candidate list is missing here\.<\/strong> This site could not read it from ECI\. That does not mean nobody is standing/);
  assert.match(before, /This site has been trying since 22 Jan 2027/);
  assert.match(pageOn("2027-02-20", seat), /That does not mean nobody stood/);
  assert.doesNotMatch(before, /no nominations|uncontested|b-rows/);
});

test("a list that was read and is empty says it is ECI's list that has nobody yet", () => {
  const seat = seatOf([]);
  assert.equal(listStage(seat), "none");
  const html = pageOn("2027-01-25", seat);
  assert.match(html, /ECI's list has no nominations for this seat yet/);
  assert.doesNotMatch(html, /missing|b-rows/);
});

test("while nominations are open the rows are A to Z with no number, and the page says why", () => {
  const seat = seatOf([person("Zoya Sample", "accepted"), person("Asha Example", "filed"), person("Mohan Sample", "filed"), person("Gone Example", "withdrawn")]);
  assert.equal(listStage(seat), "filing");
  const html = pageOn("2027-01-25", seat);
  assert.match(html, /The list is not final yet\. 3 candidates so far\./);
  assert.match(html, /Filed so far/);
  assert.match(html, /In A to Z order, not ballot order\. ECI gives each candidate a ballot number only with the final list/);
  assert.deepEqual(names(html), ["Asha Example", "Mohan Sample", "Zoya Sample", "Gone Example"]);
  assert.match(html, /Withdrew or rejected \(1\)/);
  assert.doesNotMatch(html, /Ballot no\.|class="n"|On the ballot<\/h2>/);
  assert.doesNotMatch(html, SHARE);
});

test("once every nomination is checked the list is still not called the ballot", () => {
  const html = pageOn("2027-01-28", seatOf([person("Zoya Sample", "accepted"), person("Asha Example", "accepted"), person("Out Example", "rejected")]));
  assert.match(html, /ECI has accepted 2 candidates\.<\/strong> They can still withdraw, so this is not the ballot/);
  assert.match(html, /Accepted so far/);
  assert.doesNotMatch(html, /Ballot no\./);
});

test("a list where everyone is out so far is not final and not uncontested", () => {
  const seat = seatOf([person("Asha Example", "withdrawn"), person("Out Example", "rejected")]);
  assert.equal(listStage(seat), "cleared");
  const html = pageOn("2027-01-28", seat);
  assert.match(html, /The list is not final yet, and no nomination on it still stands/);
  assert.match(html, /Withdrew or rejected \(2\)/);
  assert.doesNotMatch(html, /uncontested|Not on the ballot \(/);
});

test("the final list is in ECI's ballot order, and every row has its source and date", () => {
  const seat = seatOf([person("Zoya Sample", "contesting", 1), person("Asha Example", "contesting", 2, "Independent"), person("Asha Example", "contesting", 3), person("Out Example", "rejected"), person("Gone Example", "withdrawn")]);
  assert.equal(listStage(seat), "final");
  const html = pageOn("2027-02-05", seat);
  assert.match(html, /3 candidates are on the ballot/);
  assert.deepEqual(names(html), ["Zoya Sample", "Asha Example", "Asha Example", "Gone Example", "Out Example"]);
  assert.deepEqual([...html.matchAll(/Ballot no\. (\d+)/g)].map((match) => match[1]), ["1", "2", "3"]);
  assert.match(html, /Not on the ballot \(2\)/);
  assert.equal(html.match(/This name is on the list more than once/g)!.length, 2);
  const rows = html.split('<details class="b-row').slice(1);
  assert.equal(rows.length, 5);
  for (const row of rows) assert.match(row, /href="https:\/\/affidavit\.eci\.gov\.in\/example"[^>]*>ECI's list for Sample Town ↗<\/a><\/dd><dd>Last changed here on 25 Jan 2027/);
  assert.match(html, SHARE);
});

test("a final list that could not be re-read says so in every row", () => {
  const html = pageOn("2027-02-05", seatOf([person("Zoya Sample", "contesting", 1), person("Asha Example", "contesting", 2)], { unreadSince: "2027-02-02" }));
  assert.match(html, /This list may be out of date/);
  assert.equal(html.match(/<dd>Not re-read since 2 Feb 2027/g)!.length, 2);
  assert.doesNotMatch(html, /Last changed here on/);
});

test("an uncontested seat has one row, no ballot number and no winner", () => {
  const html = pageOn("2027-02-05", seatOf([person("Zoya Sample", "contesting", 1), person("Gone Example", "withdrawn")]));
  assert.match(html, /This seat is uncontested/);
  assert.match(html, /On ECI's final list/);
  assert.doesNotMatch(html, /Ballot no\.|class="n"|elected|\bwon\b/i);
  assert.doesNotMatch(html, SHARE);
});

test("after the poll a list from before the final one does not say who was on the ballot", () => {
  const html = pageOn("2027-02-20", seatOf([person("Asha Example", "accepted"), person("Mohan Sample", "filed")]));
  assert.match(html, /ECI's final list for this seat is missing here/);
  assert.match(html, /Before the final list/);
  assert.doesNotMatch(html, /not out yet|can still be added|Ballot no\./);
});

test("once ECI declares the seat, an old list no longer speaks for it", () => {
  const seat = seatOf([person("Asha Example", "accepted"), person("Mohan Sample", "filed")]);
  const votes = (total: number) => ({ evm: total, postal: 0, total });
  const html = pageOn("2027-03-11", seat, {
    kind: "assembly", state: "Example", stateSlug: "example", number: 1, name: "Sample Town", slug: "sample-town", sourceUrl: "https://results.eci.gov.in/example", status: "declared",
    result: {
      readAt: "2027-03-10T10:00:00.000Z", uncontested: false, margin: 40, nota: votes(5), totals: votes(165),
      candidates: [{ name: "Asha Example", sourceName: "ASHA EXAMPLE", party: "Example Party", votes: votes(100), ballot: null }, { name: "Mohan Sample", sourceName: "MOHAN SAMPLE", party: "Example Party", votes: votes(60), ballot: null }],
    },
  });
  assert.match(html, /ECI has declared the result, below\./);
  assert.doesNotMatch(html, /Before the final list|cannot say who was on the ballot|not final yet/);
});
