import assert from "node:assert/strict";
import test from "node:test";

import { findSeat, requireResults, type ResultElectionId, type ResultSeat } from "./results";
import { countLargerGaps, dotField, gapStep, timesMargin, turnoutGap, whyNoTurnoutGap } from "./turnout-gap";

const goa = (slug: string) => findSeat("goa-assembly-2022", "goa", slug)!;
const changed = (change: Partial<ResultSeat>): ResultSeat => ({ ...goa("11-panaji"), ...change });

test("the two figures come straight from the published result", () => {
  assert.deepEqual(turnoutGap(goa("11-panaji")), { didNotVote: 4950, margin: 716 });
  assert.deepEqual(turnoutGap(goa("21-ponda")), { didNotVote: 6318, margin: 77 });
  assert.deepEqual(turnoutGap(goa("18-poriem")), { didNotVote: 3678, margin: 13943 });
});

test("the state counts match a separate count of the four 2022 results", () => {
  const count = (id: ResultElectionId) => countLargerGaps(requireResults(id).seats);
  assert.deepEqual(count("goa-assembly-2022"), { larger: 34, known: 40 });
  assert.deepEqual(count("manipur-assembly-2022"), { larger: 42, known: 60 });
  assert.deepEqual(count("punjab-assembly-2022"), { larger: 103, known: 117 });
  assert.deepEqual(count("uttarakhand-assembly-2022"), { larger: 70, known: 70 });
});

test("a seat without the figures has no comparison and says why", () => {
  const cases: [Partial<ResultSeat>, RegExp][] = [
    [{ unopposed: { winner: "A", party: "IND", nominated: 3, rejected: 1, withdrawn: 1 }, candidates: [] }, /No vote was held/],
    [{ winnerOnly: { winner: "A", party: "IND", margin: 900 }, electors: null, votesPolled: null, candidates: [] }, /names the winner/],
    [{ electors: null }, /voter list and the votes cast/],
    [{ votesPolled: null }, /voter list and the votes cast/],
    [{ votesPolled: 99_999_999 }, /more votes than people/],
    [{ candidates: goa("11-panaji").candidates.slice(0, 1) }, /winning margin/],
  ];
  for (const [change, why] of cases) {
    assert.equal(turnoutGap(changed(change)), null);
    assert.match(whyNoTurnoutGap(changed(change))!, why);
  }
  assert.equal(whyNoTurnoutGap(goa("11-panaji")), null);
  assert.deepEqual(countLargerGaps([goa("11-panaji"), changed({ electors: null })]), { larger: 1, known: 1 });
});

test("times the margin is rounded down, and a tie has none", () => {
  assert.equal(timesMargin({ didNotVote: 4950, margin: 716 }), "6.9x");
  assert.equal(timesMargin({ didNotVote: 999, margin: 1000 }), "0.9x");
  assert.equal(timesMargin({ didNotVote: 6318, margin: 77 }), "82x");
  assert.equal(timesMargin({ didNotVote: 100, margin: 0 }), null);
  assert.deepEqual([[10, 10], [11, 10], [49, 10], [50, 10], [5, 0]].map(([didNotVote, margin]) => gapStep({ didNotVote, margin })), [0, 1, 1, 2, 2]);
});

test("the dots add up to both numbers, whichever is bigger", () => {
  assert.deepEqual(dotField({ didNotVote: 4950, margin: 716 }), { scale: 10, lit: 72, rest: 423, beyond: 0 });
  assert.deepEqual(dotField({ didNotVote: 3678, margin: 13943 }), { scale: 50, lit: 74, rest: 0, beyond: 205 });
  assert.deepEqual(dotField({ didNotVote: 6318, margin: 77 }), { scale: 20, lit: 4, rest: 312, beyond: 0 });
  assert.deepEqual(dotField({ didNotVote: 90_000, margin: 5 }), { scale: 200, lit: 1, rest: 449, beyond: 0 });
  assert.deepEqual(dotField({ didNotVote: 0, margin: 40 }), { scale: 1, lit: 0, rest: 0, beyond: 40 });
  assert.deepEqual(dotField({ didNotVote: 40, margin: 0 }), { scale: 1, lit: 0, rest: 40, beyond: 0 });
  for (const id of ["goa-assembly-2022", "manipur-assembly-2022", "punjab-assembly-2022", "uttarakhand-assembly-2022"] as const) {
    for (const seat of requireResults(id).seats) {
      const dots = dotField(turnoutGap(seat)!);
      assert.ok(dots.lit + dots.rest + dots.beyond <= 501, seat.name);
    }
  }
});
