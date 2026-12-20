import assert from "node:assert/strict";
import test from "node:test";

import { elections } from "../records/elections";
import { GAP_STEPS, scaleSteps, STEPS, textOn, tileLook } from "./board-look";
import { requireResults } from "./results";
import { boardParties, boardSeats, hasBoard, plainTitle } from "./seat-board";

const goa = requireResults("goa-assembly-2022");
const seats = boardSeats(goa, "2022-03-10");
const panaji = seats.find((seat) => seat.name === "Panaji")!;
const colors = new Map(boardParties(seats).map((party) => [party.code, party.color]));

test("the four small states have a board, and nothing else does yet", () => {
  for (const id of ["goa", "manipur", "punjab", "uttarakhand"] as const) assert.ok(hasBoard(requireResults(`${id}-assembly-2022`)), id);
  for (const id of ["uttar-pradesh-assembly-2022", "rajasthan-assembly-2023", "lok-sabha-2019"] as const) assert.ok(!hasBoard(requireResults(id)), id);
});

test("a tile carries the published figures, in seat order", () => {
  assert.deepEqual(seats.map((seat) => seat.number), Array.from({ length: 40 }, (_, index) => index + 1));
  assert.equal(panaji.margin, 716);
  assert.equal(panaji.didNotVote, 4950);
  assert.equal(panaji.href, "/elections/goa-assembly-2022/goa/11-panaji");
  assert.equal(boardParties(seats).reduce((sum, party) => sum + party.seats, 0), 40);
  assert.ok(seats.find((seat) => seat.name === "Ponda")!.again);
});

test("every lens puts its fact on the tile in words", () => {
  const look = (lens: "won" | "close" | "turnout" | "gap" | "count") => tileLook(panaji, lens, lens === "won" || lens === "gap" ? new Map() : scaleSteps(seats, lens), colors);
  assert.equal(look("won").text, "BJP");
  assert.equal(look("close").text, "716");
  assert.match(look("turnout").text, /^\d\d\.\d%$/);
  assert.deepEqual(look("gap"), { background: GAP_STEPS[2], text: "6.9x" });
  assert.equal(look("count").text, String(panaji.count));
});

test("closer seats are darker, and a missing figure is a gap, not a step", () => {
  const steps = scaleSteps(seats, "close");
  const ordered = [...seats].sort((a, b) => a.margin! - b.margin!);
  assert.equal(steps.get(ordered[0].slug), 4);
  assert.equal(steps.get(ordered.at(-1)!.slug), 0);
  const unknown = { ...panaji, slug: "unknown", winner: null, margin: null, turnout: null, count: 0, didNotVote: null, times: null, gapStep: null };
  for (const lens of ["close", "turnout", "count"] as const) assert.equal(tileLook(unknown, lens, scaleSteps([...seats, unknown], lens), colors).background, null);
  assert.deepEqual(tileLook(unknown, "gap", new Map(), colors), { background: null, text: "Not known" });
  assert.deepEqual(tileLook(unknown, "won", new Map(), colors), { background: null, text: "No result" });
});

test("text on every tile colour reaches 4.5 to 1", () => {
  const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const light = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, at) => sum + weight * channel(parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16) / 255), 0);
  const ids = ["goa-assembly-2022", "manipur-assembly-2022", "punjab-assembly-2022", "uttarakhand-assembly-2022"] as const;
  for (const color of [...STEPS, ...ids.flatMap((id) => boardParties(boardSeats(requireResults(id), "2022-03-10")).map((party) => party.color))]) {
    const [a, b] = [light(color), light(textOn(color))].sort((x, y) => y - x);
    assert.ok((a + 0.05) / (b + 0.05) >= 4.5, color);
  }
});

test("the title says what a voter would", () => {
  const find = (id: string) => elections.find((election) => election.id === id)!;
  assert.equal(plainTitle(find("goa-assembly-2027"), "due"), "Goa votes in 2027");
  assert.equal(plainTitle(find("punjab-assembly-2022"), "counted"), "Punjab voted in 2022");
  assert.equal(plainTitle({ states: ["Goa"], polls: [] }, "due"), "Goa votes next");
});
