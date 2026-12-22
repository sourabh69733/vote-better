import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import Home from "../app/page";
import { shortParty } from "./party-names";
import { requireResults, seatWinner } from "./results";

test("a party is never shown as a bare ECI code", () => {
  for (const id of ["goa-assembly-2022", "manipur-assembly-2022", "punjab-assembly-2022", "uttarakhand-assembly-2022"] as const) {
    const results = requireResults(id);
    for (const seat of results.seats) {
      const winner = seatWinner(seat);
      if (!winner) continue;
      const shown = shortParty(winner.party, results.parties[winner.party]?.name ?? winner.party);
      assert.ok(shown !== winner.party || ["BJP", "JD(U)", "NPF", "KPA", "SAD", "BSP"].includes(shown), `${id} ${seat.name}: ${shown}`);
    }
  }
  assert.equal(shortParty("AAAP", "Aam Aadmi Party"), "AAP");
  assert.equal(shortParty("RVLTGONP", "Revolutionary Goans Party"), "RGP");
  assert.equal(shortParty("IND", "Independent"), "Independent");
});

test("a party without a checked short name keeps its full name", () => {
  assert.equal(shortParty("UKKD", "Uttarakhand Kranti Dal"), "Uttarakhand Kranti Dal");
});

test("the home page names parties the way a voter does", () => {
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-22T06:00:00Z") });
  try {
    const html = renderToStaticMarkup(Home());
    const tiles = [...html.matchAll(/aria-label="2022: ([^"]+) of \d+ seats"/g)].map((match) => match[1]);
    assert.deepEqual(tiles, [
      "BJP 20, Congress 11, Independents 3, others 6",
      "BJP 32, NPP 7, JD(U) 6, others 15",
      "AAP 92, Congress 18, SAD 3, others 4",
      "BJP 47, Congress 19, Independents 2, others 2",
      "BJP 255, Samajwadi Party 111, Apna Dal (Soneylal) 12, others 25",
    ]);
    assert.doesNotMatch(html, /AAAP|NPEP|>(INC|SP) \d/);
  } finally {
    mock.timers.reset();
  }
});
