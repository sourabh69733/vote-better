import assert from "node:assert/strict";
import { test } from "node:test";

import { generateStaticParams, GET } from "../app/home/seats/[election]/route";
import { homeExample, homeRounds, homeSeat, homeSeats, votingNext } from "./home";
import { closestSeat, crowdOf, gapWords, litPart, matchSeats, shownFor, type HomeSeat, type Shown } from "./home-seat";
import { findSeat, requireResults } from "./results";

const TODAY = "2026-12-26";
const rounds = homeRounds(votingNext(TODAY), TODAY);
const example = homeExample(rounds)!;
const goa = homeSeats("goa-assembly-2022");
const ponda = goa.find((seat) => seat.slug === "21-ponda")!;

test("the states to pick from vote next and have a last result, and ECI has announced no dates for them", () => {
  assert.deepEqual(rounds.map(({ slug, seats, year }) => [slug, seats, year]), [["goa", 40, 2022], ["manipur", 60, 2022], ["punjab", 117, 2022], ["uttarakhand", 70, 2022], ["uttar-pradesh", 403, 2022]]);
  for (const round of rounds) assert.equal(round.next, `${round.state} votes again next. The dates are not announced yet.`);
});

test("the example is the closest result, whoever won, and never a seat that has voted again", () => {
  assert.equal(`${example.round.slug}/${example.seat.slug}`, "manipur/36-wabgai");
  assert.equal(example.seat.margin, 50);
  const every = rounds.flatMap((round) => homeSeats(round.id as "goa-assembly-2022"));
  assert.equal(every.length, 690);
  for (const seat of every) if (!seat.again && !seat.newer) assert.ok(seat.margin! >= 50, seat.slug);
  assert.ok(!example.seat.again && !example.seat.newer);

  const seat = (slug: string, margin: number | null, rest: Partial<HomeSeat> = {}) => ({ ...ponda, again: null, slug, margin, ...rest });
  assert.equal(closestSeat([seat("a", 90), seat("b", 12, { again: ponda.again }), seat("c", 9, { newer: { text: "2027 result", href: "/" } }), seat("d", null, { counts: null }), seat("e", 40), seat("f", 40)])?.slug, "e");
  assert.equal(closestSeat([seat("b", 12, { again: ponda.again })]), null);
});

test("no party can change which seat is the example", () => {
  const swapped = goa.map((seat) => ({ ...seat, top: [...seat.top].reverse() }));
  assert.equal(closestSeat(swapped)?.slug, closestSeat(goa)?.slug);
  assert.equal(closestSeat(goa)?.name, "St. Andre");
});

test("Ponda looks like a tie at 100 people, and the words say it was not", () => {
  const { groups, gap } = crowdOf(ponda.counts!, ponda.margin!);
  assert.deepEqual(groups.map((group) => group.people), [23, 23, 33, 1, 20]);
  assert.ok(gap > 0 && gap < 1);
  assert.equal(gapWords(ponda), "One figure is about 322 people. The gap is 77 votes, less than one figure, so the top two look level here. They were not.");
  assert.deepEqual(ponda.again?.on, "4 May 2026");
  assert.match(ponda.again!.url, /^https:/);
});

test("the lit figures add up to the gap, and a tie lights none", () => {
  const lit = (gap: number, people: number) => Array.from({ length: people }, (_, at) => litPart(gap, people, at));
  assert.deepEqual(lit(2.5, 5), [0, 0, 0.5, 1, 1]);
  assert.deepEqual(lit(0, 3), [0, 0, 0]);
  const tie: HomeSeat = { ...ponda, counts: [7514, 7514, 10481, 333, 6318], margin: 0 };
  assert.match(gapWords(tie), /exactly the same number of votes/);
  // A gap of one vote is one vote.
  assert.match(gapWords({ ...ponda, margin: 1 }), /The gap is 1 vote, less/);
});

test("every seat that can be picked draws 100 figures, or says why it can't", () => {
  for (const round of rounds) {
    for (const seat of homeSeats(round.id as "goa-assembly-2022")) {
      const where = `${round.slug}/${seat.slug}`;
      assert.equal(seat.top.length, 2, where);
      assert.equal(seat.counts?.reduce((sum, count) => sum + count, 0), findSeat(round.id as "goa-assembly-2022", round.slug, seat.slug)!.electors, where);
      assert.equal(seat.counts![0] - seat.counts![1], seat.margin, where);
    }
  }
});

test("an unopposed seat and one with no voter list keep their winner and say what is missing", () => {
  const base = findSeat("goa-assembly-2022", "goa", "21-ponda")!;
  const alone = homeSeat("goa-assembly-2022", { ...base, candidates: [], electors: null, votesPolled: null, unopposed: { winner: "A Person", party: "INC", nominated: 2, rejected: 1, withdrawn: 0 } });
  assert.deepEqual([alone.top.length, alone.counts, alone.margin], [1, null, null]);
  assert.match(alone.why!, /No vote was held here/);
  const unlisted = homeSeat("goa-assembly-2022", { ...base, electors: null });
  assert.equal(unlisted.counts, null);
  assert.equal(unlisted.margin, 77);
  assert.match(unlisted.why!, /voter list/);
});

test("the address decides the seat", () => {
  const at = (search: string, lists: Record<string, HomeSeat[]> = { goa }) => shownFor(new URLSearchParams(search), rounds, lists, example);
  const seen = (shown: Shown | null) => shown && [shown.round.slug, shown.seat.slug, shown.why];
  assert.deepEqual(seen(at("")), ["manipur", "36-wabgai", "all"]);
  assert.deepEqual(seen(at("state=goa&seat=21-ponda")), ["goa", "21-ponda", "mine"]);
  assert.deepEqual(seen(at("state=goa")), ["goa", closestSeat(goa)!.slug, "state"]);
  assert.deepEqual(seen(at("state=goa&seat=nowhere")), ["goa", closestSeat(goa)!.slug, "state"]);
  assert.deepEqual(seen(at("state=kerala&seat=21-ponda")), ["manipur", "36-wabgai", "all"]);
  assert.equal(at("state=punjab&seat=1-sujanpur"), null, "still on its way");
});

test("typing finds a seat by name, area or number", () => {
  const names = (typed: string) => matchSeats(goa, typed).map((seat) => seat.name);
  assert.equal(names("").length, 40);
  assert.equal(names("pan")[0], "Panaji");
  assert.deepEqual(names("21"), ["Ponda"]);
  assert.equal(names("south goa").length, 20);
  assert.deepEqual(names("Varanasi"), []);
});

test("each state's seats are one file of their own, and Uttar Pradesh's stays small", async () => {
  assert.deepEqual(generateStaticParams().map(({ election }) => election).sort(), rounds.map(({ id }) => id).sort());
  const get = async (election: string) => GET(new Request("http://localhost/"), { params: Promise.resolve({ election }) });
  const up = await (await get("uttar-pradesh-assembly-2022")).text();
  assert.equal(JSON.parse(up).length, requireResults("uttar-pradesh-assembly-2022").seats.length);
  assert.ok(up.length < 200_000, `${up.length} characters`);
  assert.equal((await get("nothing")).status, 404);
});
