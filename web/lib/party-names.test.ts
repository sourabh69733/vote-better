import assert from "node:assert/strict";
import test from "node:test";

import { homeSeats } from "./home";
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

test("the home page's seats name parties the way a voter does", () => {
  const named = (id: "goa-assembly-2022" | "manipur-assembly-2022" | "punjab-assembly-2022") => new Set(homeSeats(id).flatMap((seat) => seat.top.map((person) => person.party)));
  for (const name of ["BJP", "Congress", "MGP", "RGP", "Independent"]) assert.ok(named("goa-assembly-2022").has(name), name);
  for (const name of ["NPP", "JD(U)"]) assert.ok(named("manipur-assembly-2022").has(name), name);
  for (const name of ["AAP", "SAD"]) assert.ok(named("punjab-assembly-2022").has(name), name);
  for (const code of ["AAAP", "NPEP", "INC", "RVLTGONP", "MAG"]) assert.ok(!["goa-assembly-2022", "manipur-assembly-2022", "punjab-assembly-2022"].some((id) => named(id as "goa-assembly-2022").has(code)), code);
});
