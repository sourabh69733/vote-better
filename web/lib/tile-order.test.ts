import assert from "node:assert/strict";
import { test } from "node:test";
import { requireResults, type ResultElectionId } from "./results";
import { boardSeats } from "./seat-board";
import { TILE_VIEWS, tileGroups } from "./tile-order";

const seat = (number: number, margin: number | null, turnout: number | null, party = "AAA") =>
  ({ slug: `${number}-x`, number, margin, turnout, party, partyName: `Party ${party}`, winner: "Someone" });
const flat = (groups: ReturnType<typeof tileGroups>) => groups.flatMap((group) => group.slugs);

test("every view of every state shows each seat exactly once", () => {
  for (const id of ["goa", "manipur", "punjab", "uttarakhand"].map((state) => `${state}-assembly-2022` as ResultElectionId)) {
    const seats = boardSeats(requireResults(id), "2022-03-10");
    for (const view of TILE_VIEWS) {
      assert.deepEqual(flat(tileGroups(seats, view)).sort(), seats.map((item) => item.slug).sort(), `${id} ${view}`);
    }
  }
});

test("ties and unknown numbers have a fixed place", () => {
  const seats = [seat(3, 50, 70), seat(1, 50, 70), seat(2, null, null), seat(4, 0, 91)];
  assert.deepEqual(flat(tileGroups(seats, "close")), ["4-x", "1-x", "3-x", "2-x"]);
  assert.deepEqual(flat(tileGroups(seats, "turnout")), ["4-x", "1-x", "3-x", "2-x"]);
  assert.equal(tileGroups(seats, "close").at(-1)!.label, "No figure in the official record");
});

test("a margin sits in the band it reaches", () => {
  const seats = [seat(1, 999, 70), seat(2, 1000, 74.9), seat(3, 25000, 75)];
  assert.deepEqual(tileGroups(seats, "close").map((group) => group.label), ["Won by under 1,000 votes", "1,000 to 4,999 votes", "25,000 votes or more"]);
  assert.deepEqual(tileGroups(seats, "turnout").map((group) => [group.label, group.slugs.length]), [["75% to 79.9% voted", 1], ["70% to 74.9% voted", 2]]);
});

test("by winner groups seats, biggest group first, then by name", () => {
  const groups = tileGroups([seat(1, 1, 1, "BBB"), seat(2, 1, 1, "AAA"), seat(3, 1, 1, "CCC"), seat(4, 1, 1, "CCC")], "winner");
  assert.deepEqual(groups.map((group) => group.party), ["CCC", "AAA", "BBB"]);
});
