import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import StateBoard from "../components/election/StateBoard";
import { requireResults, seatHref, type ElectionResults, type ResultElectionId } from "./results";

const draw = (results: ElectionResults) => renderToStaticMarkup(createElement(StateBoard, { results, countedOn: "2022-03-10" }));
const tiles = (html: string) => [...html.matchAll(/<a class="b-tile" href="([^"]+)" aria-label="([^"]+)"/g)].map(([, href, label]) => ({ href, label }));

test("all four states have one tile per seat, in seat order, that links to the seat without any script", () => {
  for (const [state, count] of [["goa", 40], ["manipur", 60], ["uttarakhand", 70], ["punjab", 117]] as const) {
    const id: ResultElectionId = `${state}-assembly-2022`;
    const results = requireResults(id);
    const html = draw(results);
    const seats = [...results.seats].sort((a, b) => a.number! - b.number!);
    assert.equal(tiles(html).length, count);
    assert.deepEqual(tiles(html).map((tile) => tile.href), seats.map((seat) => seatHref(seat, id)));
    // Its name says what the tile stands for, and the figures are the published ones.
    tiles(html).forEach((tile, index) => {
      const { number, candidates } = seats[index];
      assert.ok(tile.label.startsWith(`${number}. `) && tile.label.includes(`won by ${(candidates[0].votes - candidates[1].votes).toLocaleString("en-IN")} vote`), tile.label);
    });
    assert.match(html, /This is not a map\./);
    // The keys stay, below the tiles.
    assert.equal(html.match(/class="b-key"/g)!.length, count);
    assert.ok(html.indexOf('class="b-tiles"') < html.indexOf('class="b-keys"'));
  }
});

test("a seat with no vote or no figures still has its tile, and claims nothing", () => {
  const goa = requireResults("goa-assembly-2022");
  const seats = goa.seats.map((seat, index) => (index === 0
    ? { ...seat, candidates: [], electors: null, votesPolled: null, unopposed: { winner: "A Person", party: "IND", nominated: 3, rejected: 1, withdrawn: 1 } }
    : index === 1 ? { ...seat, candidates: [], electors: null, votesPolled: null } : seat));
  const [unopposed, missing, ...others] = tiles(draw({ ...goa, seats }));
  assert.equal(others.length, 38);
  assert.match(unopposed.label, /^1\. \w+: no winning margin in the official record, A Person, Independent, won$/);
  assert.match(missing.label, /^2\. \w+: no winning margin in the official record$/);
});
