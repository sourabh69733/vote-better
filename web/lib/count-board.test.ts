import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import CountBoard from "../components/election/CountBoard";
import { countBoard } from "./count-board";
import type { DeclaredElection, DeclaredSeat, SeatState } from "./declared";
import type { Election } from "./elections";
import type { NominationSeat } from "./nominations";
import { requireResults, seatWinner } from "./results";

// Made up from here on: the 2027 dates, people and votes. Only the seats and the parties' names are real.
const last = requireResults("goa-assembly-2022");
const election: Election = { id: "goa-assembly-2027", body: "assembly", name: "Legislative Assembly of Goa", states: ["Goa"], polls: [{ date: "2027-02-14" }], countingOn: "2027-03-10", resultsUrl: "https://results.eci.gov.in/ResultTest/", sources: [] };
const DAY = "2027-03-10";
const AFTER = "2027-03-11";
const base = [...last.seats].sort((a, b) => a.number! - b.number!).map((seat) => ({ kind: "assembly" as const, state: "Goa", stateSlug: "goa", number: seat.number!, name: seat.name, slug: seat.slug.replace(/^\d+-/, "") }));
const listed: NominationSeat[] = base.map((seat) => ({ ...seat, sourceName: seat.name, sourceUrl: "https://affidavit.eci.gov.in/", papers: null, candidates: [] }));
const votes = (total: number) => ({ evm: total, postal: 0, total });
const PARTIES = ["Bharatiya Janata Party", "Indian National Congress", "Independent", "Sample Front Of Example"];
const seatOf = (index: number, status: SeatState): DeclaredSeat => ({
  ...base[index], sourceUrl: "https://results.eci.gov.in/ResultTest/x.htm", status,
  ...(status === "declared" ? { result: {
    readAt: "2027-03-10T10:45:00.000Z", uncontested: false, margin: 1000 + index, nota: votes(5), totals: votes(3005 + index),
    candidates: [{ name: `Winner${index} Example`, sourceName: "W", party: PARTIES[index % 4], votes: votes(2000 + index), ballot: 1 }, { name: "Second Example", sourceName: "S", party: "Independent", votes: votes(1000), ballot: 2 }],
  } } : {}),
});
const seatsWith = (state: (index: number) => SeatState | null) => base.flatMap((_, index) => { const status = state(index); return status ? [seatOf(index, status)] : []; });

function draw(seats: DeclaredSeat[], today = DAY, pages = listed) {
  const declared: DeclaredElection = { schemaVersion: 1, electionId: election.id, changedAt: "2027-03-10T10:45:00.000Z", source: { title: "Results site", publisher: "Election Commission of India", url: "https://results.eci.gov.in/", disclaimer: "ECI shows these figures as returning officers enter them." }, seats };
  const count = countBoard(declared, last, pages, election, today);
  const html = renderToStaticMarkup(createElement(CountBoard, { election, declared, count, today })).replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
  const keys = new Map([...html.matchAll(/<a class="b-key"[\s\S]*?<\/a>/g)].map(([key]) => [Number(key.match(/class="n">(\d+)/)![1]), key]));
  const text = html.replace(/<style>.*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  return { html, keys, text, count };
}
const LEADS = /\bleads?\b|\bleading\b|\bahead\b|projected|short of|trail/i;
const MAJORITY = /majority/i;

test("nothing declared: every seat is on a key that says so, and no party is named", () => {
  const { keys, text, html } = draw(seatsWith(() => "no-count"));
  assert.match(text, /No seat declared yet/);
  assert.match(text, /40 seats with no count reported\. Counting may not have started, or the poll may have been put off/);
  assert.equal(keys.size, 40);
  for (const key of keys.values()) assert.match(key, /data-state="counting"[\s\S]*No count reported/);
  assert.doesNotMatch(html, /b-dot|Seats won|Won so far|Declared, 0/);
  assert.doesNotMatch(text, MAJORITY);
});

test("part way through: only declared seats have a winner, and the rest say their state in words", () => {
  const { keys, text, html, count } = draw(seatsWith((index) => (index < 12 ? "declared" : index === 12 ? "checking" : index === 13 ? "no-count" : index === 14 ? null : "counting")));
  assert.match(text, /12 of 40 seats declared/);
  assert.match(text, /From ECI's results site ↗ \. Last changed here 10 Mar 2027, 4:15 pm\. This page is not live\. It can be hours behind/);
  assert.match(text, /Won so far Declared seats only\. This is not the final result: 28 seats are still open\./);
  assert.match(text, /25 seats still being counted/);
  assert.match(text, /1 seat declared by ECI, and being checked here/);
  assert.match(text, /1 seat with no count reported/);
  assert.match(text, /1 seat missing here\. The results this site read from ECI leave it out/);
  assert.equal(keys.size, 40);
  assert.equal(count.parties.reduce((sum, party) => sum + party.seats, 0), 12);
  const words = new Map([[13, "Declared, being checked"], [14, "No count reported"], [15, "Missing here"], [16, "Still being counted"]]);
  for (const [number, key] of keys) {
    if (number <= 12) { assert.match(key, new RegExp(`Winner${number - 1} Example[\\s\\S]*by <b>1,0`)); assert.doesNotMatch(key, /data-state/); }
    else { assert.ok(key.includes(words.get(number) ?? "Still being counted"), key); assert.match(key, /data-state="counting"/); assert.doesNotMatch(key, /b-dot|Example|class="won"/); }
  }
  assert.doesNotMatch(text.replace("Nobody is shown as leading", ""), LEADS);
  assert.doesNotMatch(text, MAJORITY);
  assert.match(html, /href="https:\/\/results\.eci\.gov\.in\/ResultTest\/"/);
});

test("last time's winners are nowhere on the count", () => {
  const { html } = draw(seatsWith((index) => (index < 3 ? "declared" : index === 3 ? null : "counting")));
  for (const seat of last.seats) assert.ok(!html.includes(seatWinner(seat)!.name), seat.name);
});

test("a party has the short name a voter knows, and an unknown one keeps its full name", () => {
  const { keys, text } = draw(seatsWith((index) => (index < 8 ? "declared" : "counting")));
  assert.match(text, /Bharatiya Janata Party \(BJP\) 2 seats/);
  assert.match(text, /Independents 2 seats/);
  assert.match(keys.get(1)!, /<\/i>BJP</);
  assert.match(keys.get(2)!, /<\/i>Congress</);
  assert.match(keys.get(4)!, /<\/i>Sample Front Of Example</);
});

test("all declared: it says so, and only then gives the majority", () => {
  const { text, count } = draw(seatsWith(() => "declared"));
  assert.match(text, /All 40 seats declared/);
  assert.match(text, /Seats won Bharatiya Janata Party \(BJP\) 10 seats/);
  assert.match(text, /21 seats is a majority/);
  assert.doesNotMatch(text, /not live|Still open|No result|so far|dashed/);
  assert.ok(count.settled);
});

test("nearly all declared is still not the result, whichever way the last seat is stuck", () => {
  for (const state of ["counting", "checking", "no-count", null] as const) {
    const { text, count } = draw(seatsWith((index) => (index ? "declared" : state)));
    assert.match(text, /39 of 40 seats declared/);
    assert.match(text, /This is not the final result: 1 seat is still open\./);
    assert.ok(!count.settled);
    assert.doesNotMatch(text, MAJORITY);
  }
});

test("once counting day is over, open seats are still open, and a seat that never voted is not", () => {
  const open = draw(seatsWith((index) => (index < 38 ? "declared" : "counting")), AFTER);
  assert.match(open.text, /Still open Counting day was 10 Mar 2027\. These seats had no result when this page last changed/);
  assert.ok(!open.count.settled);
  const putOff = draw(seatsWith((index) => (index ? "declared" : "no-count")), AFTER);
  assert.ok(putOff.count.settled);
  assert.match(putOff.text, /Declared seats only\. 1 seat has no result\.[\s\S]*No result 1 seat with no count reported/);
  assert.doesNotMatch(putOff.text, MAJORITY);
  // A seat this site has no record of could still be counting.
  assert.ok(!draw(seatsWith((index) => (index ? "declared" : null)), AFTER).count.settled);
});

test("an uncontested seat has a winner and no margin", () => {
  const seats = seatsWith((index) => (index < 2 ? "declared" : "counting"));
  Object.assign(seats[0].result!, { uncontested: true, margin: null, nota: null, totals: null, candidates: [{ ...seats[0].result!.candidates[0], votes: null }] });
  assert.match(draw(seats).keys.get(1)!, /Winner0 Example[\s\S]*Uncontested/);
});

test("a result ECI stopped marking as declared is marked on its key", () => {
  const seats = seatsWith((index) => (index < 2 ? "declared" : "counting"));
  seats[1].undeclaredSince = "2027-03-10T11:45:00.000Z";
  const { keys, text } = draw(seats);
  assert.match(text, /1 seat may change\. ECI stopped marking it as declared/);
  assert.match(keys.get(2)!, /May change/);
  assert.doesNotMatch(keys.get(1)!, /May change/);
});

test("each seat opens its own page, and a seat with none opens its last result and says so", () => {
  const seats = seatsWith((index) => (index === 1 ? null : "counting"));
  const { keys } = draw(seats, DAY, listed.filter((seat) => seat.number !== 2));
  assert.match(keys.get(1)!, /href="\/elections\/goa-assembly-2027\/goa\/mandrem"/);
  assert.match(keys.get(2)!, /href="\/elections\/goa-assembly-2022\/goa\/2-pernem"[\s\S]*Missing here[\s\S]*Opens its 2022 result/);
  assert.match(draw(seats).keys.get(2)!, /href="\/elections\/goa-assembly-2027\/goa\/pernem"/);
});

test("the four states show every seat", () => {
  for (const [state, total] of [["goa", 40], ["manipur", 60], ["uttarakhand", 70], ["punjab", 117]] as const) {
    const results = requireResults(`${state}-assembly-2022`);
    const count = countBoard({ schemaVersion: 1, electionId: `${state}-assembly-2027`, changedAt: "2027-03-10T10:45:00.000Z", source: { title: "", publisher: "", url: "https://results.eci.gov.in/", disclaimer: "" }, seats: [] }, results, [], election, DAY);
    assert.equal(count.seats.length, total);
    assert.equal(count.open.missing, total);
    assert.deepEqual(count.seats.map((seat) => seat.number), Array.from({ length: total }, (_, index) => index + 1));
  }
});

test("a state larger than Goa has its areas closed, each with how many are declared", () => {
  const results = requireResults("punjab-assembly-2022");
  const declared: DeclaredElection = { schemaVersion: 1, electionId: "punjab-assembly-2027", changedAt: "2027-03-10T10:45:00.000Z", source: { title: "", publisher: "", url: "https://results.eci.gov.in/", disclaimer: "" }, seats: [] };
  const html = renderToStaticMarkup(createElement(CountBoard, { election, declared, count: countBoard(declared, results, [], election, DAY), today: DAY })).replace(/<!-- -->/g, "");
  assert.equal(html.match(/<details class="d-group"><summary>/g)!.length, new Set(results.seats.map((seat) => seat.parliament!.slug)).size);
  assert.match(html, /class="line">0 of \d+ declared/);
  assert.equal(html.match(/class="b-key"/g)!.length, 117);
});
