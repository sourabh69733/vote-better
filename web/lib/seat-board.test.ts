import assert from "node:assert/strict";
import test from "node:test";

import { elections } from "../records/elections";
import { requireResults } from "./results";
import { boardParties, boardSeats, hasBoard, plainTitle } from "./seat-board";

const goa = requireResults("goa-assembly-2022");
const seats = boardSeats(goa, "2022-03-10");
const panaji = seats.find((seat) => seat.name === "Panaji")!;

test("the four small states have keys, and nothing else does yet", () => {
  for (const id of ["goa", "manipur", "punjab", "uttarakhand"] as const) assert.ok(hasBoard(requireResults(`${id}-assembly-2022`)), id);
  for (const id of ["uttar-pradesh-assembly-2022", "rajasthan-assembly-2023", "lok-sabha-2019"] as const) assert.ok(!hasBoard(requireResults(id)), id);
});

test("a key carries the published figures, in seat order", () => {
  assert.deepEqual(seats.map((seat) => seat.number), Array.from({ length: 40 }, (_, index) => index + 1));
  assert.equal(panaji.margin, 716);
  assert.equal(panaji.didNotVote, 4950);
  assert.equal(panaji.href, "/elections/goa-assembly-2022/goa/11-panaji");
  assert.equal(boardParties(seats).reduce((sum, party) => sum + party.seats, 0), 40);
  assert.ok(seats.find((seat) => seat.name === "Ponda")!.again);
  assert.equal(panaji.times, "6.9x");
  assert.deepEqual(boardParties(seats).map((party) => party.short), ["BJP", "Congress", "Independent", "AAP", "MGP", "Goa Forward", "RGP"]);
});

test("the title says what a voter would", () => {
  const find = (id: string) => elections.find((election) => election.id === id)!;
  assert.equal(plainTitle(find("goa-assembly-2027"), "due"), "Goa votes in 2027");
  assert.equal(plainTitle(find("punjab-assembly-2022"), "counted"), "Punjab voted in 2022");
  assert.equal(plainTitle({ states: ["Goa"], polls: [] }, "due"), "Goa votes next");
});
