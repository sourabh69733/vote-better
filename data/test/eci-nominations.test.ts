import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { buildPublication, collectNominations, describeRun, readPublishedSeats, writePublication, type NominationTarget } from "../src/eci-nominations.js";
import { parseNominationPage, parseSeatOptions, parseStatePage, seatCandidates } from "../src/normalize/eci-nominations.js";

// The portal's markup, cut down to what the parser reads.
const counter = (label: string, value: number) => `<button type="submit" name="submitName" value=""><div class="box-inner bg-grn">
  <p><span>${value}</span></p>
  <h4>${label}</h4></div></button>`;

type Card = [name: string, party: string, status: string, constituency?: string];

function page(cards: Card[], counts = { All: 0, Accepted: 0, Rejected: 0, Withdrawn: 0, Contesting: 0 }) {
  return `${Object.entries(counts).map(([label, value]) => counter(label, value)).join("\n")}
  <table><tbody>${cards.map(([name, party, status, constituency = "THATTANCHAVADY"]) => `<tr><td><div class="details-name">
    <h4 class="bg-blu">${name}</h4>
    <div class="container-fluid"><div class="row"><div class="col-sm-6 left-party">
      <p><strong>Party :</strong> ${party}</p>
      <p><strong>Status :</strong> <strong><font color=#00a65a>${status}</font></strong></p>
    </div><div class="col-sm-6 right-party">
      <p><strong>State :</strong> Puducherry</p>
      <p><strong>Constituency :</strong> ${constituency}</p>
    </div></div><!-- End of row Div --></div></div></td></tr>`).join("")}</tbody></table>
  ${cards.length ? "" : "--------No Data"}`;
}

test("reads counters and cards, with ballot numbers on the contesting list", () => {
  const parsed = parseNominationPage(page([["1. E. VINAYAGAM", "Indian National Congress", "Accepted"], ["S. KARTHIKUMARI", "Naam Tamilar Katchi", "Rejected"]],
    { All: 15, Accepted: 11, Rejected: 4, Withdrawn: 0, Contesting: 11 }));
  assert.deepEqual(parsed.counts, { all: 15, accepted: 11, rejected: 4, withdrawn: 0, contesting: 11 });
  assert.deepEqual(parsed.cards[0], { name: "E. VINAYAGAM", party: "Indian National Congress", status: "accepted", state: "Puducherry", constituency: "THATTANCHAVADY", ballot: 1 });
  assert.equal(parsed.cards[1].ballot, null);
  assert.equal(parsed.cards[1].status, "rejected");
});

test("fails loudly when the portal changes", () => {
  assert.throws(() => parseNominationPage("<html>maintenance</html>"), /no all, accepted/);
  assert.throws(() => parseNominationPage(page([["A", "Independent", "Scrutiny"]])), /unknown nomination status "Scrutiny"/);
});

test("reads the seat picker", () => {
  assert.deepEqual(parseSeatOptions('<option selected="selected" value="">Select Constituency</option><option value="101">DHARAPURAM</option><option value="35">MADURANTAKAM</option>'),
    [{ number: 101, name: "DHARAPURAM" }, { number: 35, name: "MADURANTAKAM" }]);
});

// The portal leaves an older state picker in a comment above the live one.
const statePage = (state: string, phases: [id: number, label: string][] = [[1, "1"]]) => `
  <!-- <select id="states" name="states" onchange="allConstList(this.value);"><option value="" selected="selected">Select State</option><option value="U07">Puducherry</option></select> -->
  <select id="states" name="states" class="form-control" onchange="getElectionPhase(this.value);"><option value="" selected="selected">Select State</option>
    <option value="S14"${state === "S14" ? ' selected="selected"' : ""}>Manipur</option><option value="U07"${state === "U07" ? ' selected="selected"' : ""}>Puducherry</option></select>
  <select id="phase" name="phase" class="form-control"><option value="" selected="selected">Select Phase</option>${phases.map(([id, label]) => `<option value="${id}">${label}</option>`).join("")}</select>`;

test("reads a state's name and the portal's own phase ids", () => {
  assert.deepEqual(parseStatePage(statePage("S14", [[8, "1"], [9, "2"]]), "S14"), { name: "Manipur", phases: [{ id: 8, label: 1 }, { id: 9, label: 2 }] });
  assert.throws(() => parseStatePage(statePage("S14"), "S19"), /does not list S19/);
  assert.throws(() => parseStatePage(statePage("S14", []), "S14"), /no phases for Manipur/);
});

test("turns nomination papers into one row per candidate", () => {
  const card = (name: string, party: string, status: "accepted" | "rejected" | "withdrawn" | "filed", ballot: number | null = null) =>
    ({ name, party, status, state: "Puducherry", constituency: "THATTANCHAVADY", ballot });
  const all = [
    card("S. KARTHIKUMARI", "Naam Tamilar Katchi", "rejected"), card("S. KARTHIKUMARI", "Naam Tamilar Katchi", "accepted"),
    card("ASHOK ANAND", "All India N.R. Congress", "accepted"), card("ANANDANE", "All India N.R. Congress", "rejected"),
    card("M. NITHYA", "Independent", "withdrawn"), card("R. JAYABALAN", "Independent", "accepted"), card("NEW", "Independent", "filed"),
  ];
  const contesting = [card("ASHOK ANAND", "All India N.R. Congress", "accepted", 1), card("S. KARTHIKUMARI", "Naam Tamilar Katchi", "accepted", 2)];
  assert.deepEqual(seatCandidates(all, contesting).map((row) => [row.name, row.status, row.ballot, row.nominations]), [
    ["ASHOK ANAND", "contesting", 1, 1],
    ["S. KARTHIKUMARI", "contesting", 2, 2],
    ["R. JAYABALAN", "accepted", null, 1],
    ["NEW", "filed", null, 1],
    ["M. NITHYA", "withdrawn", null, 1],
    ["ANANDANE", "rejected", null, 1],
  ]);
  assert.throws(() => seatCandidates(all, [card("STRANGER", "Independent", "accepted", 3)]), /no nomination on the full list/);
});

const target: NominationTarget = { electionId: "test-bye-election", title: "test bye-election", electionType: "34-AC-BYE-4-63", contests: [{ election: "34-AC-BYE-4-63", states: ["U07"] }] };

const today = "2026-09-20";

function portal(contestingCount = 2, phase = 1) {
  const counts = { All: 12, Accepted: 10, Rejected: 2, Withdrawn: 0, Contesting: contestingCount };
  const all: Card[] = Array.from({ length: 12 }, (_, index) => [`CANDIDATE ${index + 1}`, "Independent", index < 10 ? "Accepted" : "Rejected"]);
  const requested: string[] = [];
  const fetchPage = async (url: string) => {
    requested.push(url);
    const { pathname, searchParams } = new URL(url);
    if (pathname === `/allConstList/U07/34/AC/63/BYE/${phase}`) return '<option selected="selected" value="">Select</option><option value="9">THATTANCHAVADY</option>';
    const pageNumber = Number(searchParams.get("page") ?? 1);
    if (!searchParams.has("constId")) return statePage("U07", [[phase, "1"]]);
    if (searchParams.get("phase") !== String(phase)) return page([]);
    if (searchParams.get("submitName") === "100") return page(pageNumber === 1 ? [["1. CANDIDATE 2", "Independent", "Accepted"], ["2. CANDIDATE 1", "Independent", "Accepted"]] : [], counts);
    return page(all.slice((pageNumber - 1) * 10, pageNumber * 10), counts);
  };
  return { fetchPage, requested };
}

test("collects every page of every seat and checks the totals", async () => {
  const { fetchPage, requested } = portal();
  const { seats: [seat], unread } = await collectNominations(fetchPage, target, { today });
  assert.deepEqual(unread, []);
  assert.equal("unreadSince" in seat, false);
  assert.equal(requested.length, 5);
  assert.equal(seat.name, "Thattanchavady");
  assert.equal(seat.slug, "thattanchavady");
  assert.equal(seat.stateSlug, "puducherry");
  assert.equal(seat.kind, "assembly");
  assert.deepEqual(seat.papers, { all: 12, accepted: 10, rejected: 2, withdrawn: 0 });
  assert.equal(seat.candidates.length, 12);
  assert.deepEqual(seat.candidates.slice(0, 2).map((row) => [row.name, row.sourceName]), [["Candidate 2", "CANDIDATE 2"], ["Candidate 1", "CANDIDATE 1"]]);
  assert.equal(seat.sourceUrl, "https://affidavit.eci.gov.in/CandidateCustomFilter?electionType=34-AC-BYE-4-63&election=34-AC-BYE-4-63&states=U07&phase=1&constId=9");

  await assert.rejects(collectNominations(portal(3).fetchPage, target, { today }), /no seat could be read: read 2 cards .* counts 3/);
});

test("publishes a seat where nobody has filed yet with an empty list, and does not ask for its final list", async () => {
  const requested: string[] = [];
  const { seats: [seat] } = await collectNominations(async (url) => {
    requested.push(url);
    const { pathname, searchParams } = new URL(url);
    if (pathname.startsWith("/allConstList/")) return '<option value="9">THATTANCHAVADY</option>';
    return searchParams.has("constId") ? page([]) : statePage("U07");
  }, target, { today });
  assert.equal(requested.length, 3);
  assert.deepEqual([seat.name, seat.state, seat.stateSlug], ["Thattanchavady", "Puducherry", "puducherry"]);
  assert.deepEqual(seat.papers, { all: 0, accepted: 0, rejected: 0, withdrawn: 0 });
  assert.deepEqual(seat.candidates, []);
});

test("asks for seats under the portal's phase id, not the phase's place in the schedule", async () => {
  const { seats: [seat] } = await collectNominations(portal(2, 3).fetchPage, target, { today });
  assert.equal(seat.candidates.length, 12);
  assert.match(seat.sourceUrl, /&phase=3&/);
});

test("records the phase voters know when a state votes in several", async () => {
  const collect = (phases: [number, string][]) => collectNominations(async (url) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname.startsWith("/allConstList/")) return pathname.endsWith("/8") ? '<option value="1">AAA</option>' : '<option value="2">BBB</option>';
    return searchParams.has("constId") ? page([]) : statePage("U07", phases);
  }, target, { today });
  assert.deepEqual((await collect([[8, "1"], [9, "2"]])).seats.map((seat) => [seat.name, seat.phase]), [["Aaa", 1], ["Bbb", 2]]);
  assert.equal("phase" in (await collect([[8, "1"]])).seats[0], false);
});

test("rewrites the file only when the lists change", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "nominations-"));
  const { seats } = await collectNominations(portal().fetchPage, target, { today });
  assert.equal(await writePublication(buildPublication(target, seats, "2026-09-20"), directory), true);
  assert.equal(await writePublication(buildPublication(target, seats, "2026-09-21"), directory), false);
  const saved = JSON.parse(await readFile(path.join(directory, "test-bye-election.json"), "utf8"));
  assert.equal(saved.changedOn, "2026-09-20");
  seats[0].candidates[0].status = "withdrawn";
  assert.equal(await writePublication(buildPublication(target, seats, "2026-09-22"), directory), true);
});

// A state of several seats, one candidate each. fail decides, per seat and attempt, what goes wrong.
type Trouble = "changes" | "down" | "empty" | undefined;
function state(names: string[], trouble: (name: string, attempt: number) => Trouble = () => undefined) {
  const attempts = new Map<string, number>();
  const fetchPage = async (url: string) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname.startsWith("/allConstList/")) return names.map((name, index) => `<option value="${index + 1}">${name}</option>`).join("");
    if (!searchParams.has("constId")) return statePage("U07");
    const name = names[Number(searchParams.get("constId")) - 1];
    const final = searchParams.get("submitName") === "100";
    if (!final) attempts.set(name, (attempts.get(name) ?? 0) + 1);
    const problem = trouble(name, attempts.get(name)!);
    if (problem === "down") throw new Error("HTTP 503");
    if (problem === "empty") return page([]);
    const counts = { All: 1, Accepted: 1, Rejected: 0, Withdrawn: 0, Contesting: 1 };
    // Someone files between the full list and the final list.
    if (problem === "changes" && final) return page([["1. CANDIDATE", "Independent", "Accepted", name]], { ...counts, All: 2 });
    return page([[final ? "1. CANDIDATE" : "CANDIDATE", "Independent", "Accepted", name]], counts);
  };
  return { fetchPage, attempts };
}

test("a list that changes while it is read is read again after the other seats", async () => {
  const { fetchPage, attempts } = state(["AAA", "BBB", "CCC"], (name, attempt) => (name === "AAA" && attempt === 1 ? "changes" : undefined));
  const collection = await collectNominations(fetchPage, target, { today });
  assert.deepEqual(collection.unread, []);
  assert.deepEqual(Object.fromEntries(attempts), { AAA: 2, BBB: 1, CCC: 1 });
  assert.equal(describeRun(collection).outcome, "succeeded");
});

test("a seat that cannot be read keeps its last list, is marked, and makes the run partial", async () => {
  const names = ["AAA", "BBB", "CCC"];
  const { seats: previous } = await collectNominations(state(names).fetchPage, target, { today });
  const broken = state(names, (name) => (name === "BBB" ? "changes" : undefined));
  const collection = await collectNominations(broken.fetchPage, target, { previous, today: "2026-09-21" });
  assert.equal(broken.attempts.get("BBB"), 3);
  assert.deepEqual(collection.seats.map((seat) => [seat.name, seat.unreadSince, seat.candidates.length]), [["Aaa", undefined, 1], ["Bbb", "2026-09-21", 1], ["Ccc", undefined, 1]]);
  const run = describeRun(collection);
  assert.equal(run.outcome, "partial");
  assert.match(run.detail, /1 not read, last list kept and marked: Bbb \(the list changed while it was being read\)/);

  // The day it was first missed stays, and a good read clears the mark.
  const later = await collectNominations(broken.fetchPage, target, { previous: collection.seats, today: "2026-09-22" });
  assert.equal(later.seats[1].unreadSince, "2026-09-21");
  const recovered = await collectNominations(state(names).fetchPage, target, { previous: later.seats, today: "2026-09-23" });
  assert.deepEqual(recovered.seats, previous);
});

test("a seat never read before is marked with no figures, not shown as empty", async () => {
  const { seats } = await collectNominations(state(["AAA", "BBB"], (name) => (name === "AAA" ? "down" : undefined)).fetchPage, target, { today });
  assert.deepEqual([seats[0].papers, seats[0].candidates, seats[0].unreadSince], [null, [], today]);
});

test("a list that empties, or a seat that leaves the portal, is not taken at its word", async () => {
  const { seats: previous } = await collectNominations(state(["AAA", "BBB", "CCC"]).fetchPage, target, { today });
  const { seats, unread } = await collectNominations(state(["AAA", "BBB"], (name) => (name === "AAA" ? "empty" : undefined)).fetchPage, target, { previous, today: "2026-09-21" });
  assert.deepEqual(seats.map((seat) => [seat.name, seat.candidates.length, seat.unreadSince]), [["Aaa", 1, "2026-09-21"], ["Bbb", 1, undefined], ["Ccc", 1, "2026-09-21"]]);
  assert.deepEqual(unread.map(({ reason }) => reason), ["the portal now counts no nominations, after 1 before", "missing from the portal's list of seats"]);
});

test("stops asking when the portal goes down, and fails if nothing was read", async () => {
  const names = Array.from({ length: 40 }, (_, index) => `SEAT ${String.fromCharCode(65 + Math.floor(index / 26))}${String.fromCharCode(65 + (index % 26))}`);
  const down = state(names, (name) => (names.indexOf(name) >= 10 ? "down" : undefined));
  const { seats, unread } = await collectNominations(down.fetchPage, target, { today });
  assert.equal(seats.length, 40);
  assert.equal(unread.length, 30);
  assert.equal([...down.attempts.values()].reduce((sum, count) => sum + count, 0), 10 + 3 * 5);
  assert.match(unread.at(-1)!.reason, /not tried/);
  await assert.rejects(collectNominations(state(names, () => "down").fetchPage, target, { today }), /no seat could be read: HTTP 503/);
});

test("reads back the last published seats, and none for a new election", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "nominations-"));
  assert.deepEqual(await readPublishedSeats(target.electionId, directory), []);
  const { seats } = await collectNominations(portal().fetchPage, target, { today });
  await writePublication(buildPublication(target, seats, today), directory);
  assert.deepEqual(await readPublishedSeats(target.electionId, directory), seats);
});

// Seats as [number, name], each with one candidate on the final list.
const numbered = (list: [number, string][]) => async (url: string) => {
  const { pathname, searchParams } = new URL(url);
  if (pathname.startsWith("/allConstList/")) return list.map(([number, name]) => `<option value="${number}">${name}</option>`).join("");
  if (!searchParams.has("constId")) return statePage("U07");
  const name = list.find(([number]) => String(number) === searchParams.get("constId"))![1];
  return page([[searchParams.get("submitName") === "100" ? "1. CANDIDATE" : "CANDIDATE", "Independent", "Accepted", name]], { All: 1, Accepted: 1, Rejected: 0, Withdrawn: 0, Contesting: 1 });
};

test("two seats with one name in a state are kept apart by their official number, whatever their order", async () => {
  // Rajasthan has two Shahpuras, seats 42 and 181.
  const addresses = async (list: [number, string][], previous?: Awaited<ReturnType<typeof collectNominations>>["seats"]) =>
    (await collectNominations(numbered(list), target, { previous, today })).seats.map((seat) => [seat.number, seat.name, seat.slug]);
  const expected = [[7, "Aaa", "aaa"], [42, "Shahpura", "42-shahpura"], [181, "Shahpura", "181-shahpura"]];
  assert.deepEqual(await addresses([[7, "AAA"], [42, "SHAHPURA"], [181, "SHAHPURA"]]), expected);
  assert.deepEqual(await addresses([[181, "SHAHPURA"], [42, "SHAHPURA"], [7, "AAA"]]), expected);
});

test("a seat keeps the address it was published under when a namesake appears or leaves", async () => {
  const collect = (list: [number, string][], previous: Awaited<ReturnType<typeof collectNominations>>["seats"] = []) => collectNominations(numbered(list), target, { previous, today });
  const { seats: alone } = await collect([[42, "SHAHPURA"]]);
  assert.equal(alone[0].slug, "shahpura");
  const { seats: both } = await collect([[181, "SHAHPURA"], [42, "SHAHPURA"]], alone);
  assert.deepEqual(both.map((seat) => [seat.number, seat.slug]), [[42, "shahpura"], [181, "181-shahpura"]]);
  // Seat 42 leaves the portal's list: it stays published under its address, and 181 does not take it over.
  const { seats: after } = await collect([[181, "SHAHPURA"]], both);
  assert.deepEqual(after.map((seat) => [seat.number, seat.slug]), [[42, "shahpura"], [181, "181-shahpura"]]);
});

test("a Lok Sabha and an assembly seat with one name and number still get an address each", async () => {
  const mixed = { ...target, contests: [...target.contests, { election: "34-PC-BYE-2-64", states: ["U07"] }] };
  const { seats } = await collectNominations(numbered([[9, "SHAHPURA"]]), mixed, { today });
  assert.deepEqual(seats.map((seat) => [seat.kind, seat.slug]), [["assembly", "assembly-9-shahpura"], ["lok-sabha", "lok-sabha-9-shahpura"]]);
});

test("one seat listed twice is an error, not two pages", async () => {
  await assert.rejects(collectNominations(numbered([[42, "SHAHPURA"], [42, "SHAHPURA"]]), target, { today }), /lists seat 42 Shahpura in puducherry twice/);
});
