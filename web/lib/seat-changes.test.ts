import assert from "node:assert/strict";
import { test } from "node:test";
import { requireResults } from "./results";
import { comparableStates, movesOf, NOT_COMPARED, SEATS_LEFT_OUT, stateChanges } from "./seat-changes";

test("every comparable state joins all its seats, except the ones named as left out", () => {
  let joined = 0;
  for (const { stateSlug, seats } of comparableStates()) {
    const changes = stateChanges(stateSlug)!;
    assert.equal(changes.leftOut.length, SEATS_LEFT_OUT[stateSlug]?.length ?? 0, `${stateSlug}: ${changes.leftOut}`);
    assert.equal(changes.seats.length + changes.leftOut.length, seats, stateSlug);
    joined += changes.seats.length;
  }
  // 543 seats, less Assam 14, Jammu and Kashmir 5, Ladakh 1 and the four left out.
  assert.equal(joined, 519);
});

test("no older seat is used twice", () => {
  // The party totals of a fully joined state are the totals its own report gives.
  for (const [stateSlug, year, step] of [["uttar-pradesh", 2014, 0], ["west-bengal", 2019, 1], ["maharashtra", 2014, 0], ["bihar", 2019, 1]] as const) {
    const report = requireResults(`lok-sabha-${year}`).seats.filter((seat) => seat.stateSlug === stateSlug).map((seat) => seat.candidates[0].name).sort();
    assert.deepEqual(stateChanges(stateSlug)!.seats.map((seat) => seat.then[step].winner).sort(), report, `${stateSlug} ${year}`);
  }
});

test("redrawn places are not compared", () => {
  for (const stateSlug of Object.keys(NOT_COMPARED)) {
    assert.equal(stateChanges(stateSlug), null);
    assert.ok(!comparableStates().some((state) => state.stateSlug === stateSlug));
    assert.ok(requireResults("lok-sabha-2024").seats.some((seat) => seat.stateSlug === stateSlug), `${stateSlug} is a real state`);
  }
});

test("one party under two codes is not a change, and a split party is", () => {
  const kept = (state: string, slug: string) => stateChanges(state)!.seats.find((seat) => seat.slug === slug)!.then.map((then) => then.party);
  assert.deepEqual(kept("odisha", "puri").slice(0, 2), ["BJD", "BJD"]);
  assert.deepEqual(kept("chhattisgarh", "raipur"), ["BJP", "BJP", "BJP"]);
  assert.equal(kept("maharashtra", "mumbai-south")[1], "SHS");
  assert.equal(kept("maharashtra", "mumbai-south")[2], "SHSUBT");
});

test("the moves add up to the seats that changed", () => {
  const { seats } = stateChanges("uttar-pradesh")!;
  const moves = movesOf(seats);
  for (const step of [0, 1] as const) {
    const changed = seats.filter((seat) => seat.then[step].party !== seat.then[step + 1].party).length;
    assert.equal(moves.filter((move) => move.step === step).reduce((sum, move) => sum + move.slugs.length, 0), changed);
  }
});
