import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import SeatStory from "../components/election/SeatStory";
import { findSeat, formatNumber, requireResults, type ResultSeat } from "./results";
import { hasBoard } from "./seat-board";
import { boxSide, seatStory } from "./seat-story";

const STATES = ["goa", "manipur", "punjab", "uttarakhand"].map((state) => requireResults(`${state}-assembly-2022` as "goa-assembly-2022"));
const every = STATES.flatMap((results) => results.seats.map((seat) => ({ results, seat })));
const goa = (slug: string) => findSeat("goa-assembly-2022", "goa", slug)!;
const draw = (seat: ResultSeat, results = STATES[0]) => renderToStaticMarkup(createElement(SeatStory, { results, seat, year: 2022 }));
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} and ${b}`);

test("the numbers in every step add up to the published figures, for all 287 seats", () => {
  assert.equal(every.length, 287);
  for (const { results, seat } of every) {
    assert.ok(hasBoard(results));
    const { list, choices, zoom, gap, why } = seatStory(seat);
    const [first, second] = seat.candidates;
    assert.ok(list && choices && gap, seat.name);
    assert.equal(why, null);
    assert.equal(list.polled, seat.votesPolled);
    assert.equal(list.polled + list.home, seat.electors);
    assert.equal(choices.rows.reduce((sum, row) => sum + row.votes, 0), seat.votesPolled, `${seat.name}: the rows are everyone who voted`);
    assert.ok(choices.rows.every((row) => row.votes > 0 && row.votes <= choices.most) && choices.rows.length <= 7, seat.name);
    assert.equal(new Set(choices.rows.map((row) => row.key)).size, choices.rows.length);
    assert.equal(choices.stood, seat.candidates.length);
    assert.deepEqual(gap, { didNotVote: list.home, margin: first.votes - second.votes });
    // Zoomed in only when the gap is hard to see, never from 0, and always with both bars and the whole gap in view.
    assert.equal(zoom !== null, gap.margin > 0 && gap.margin < first.votes / 10, seat.name);
    if (zoom) {
      assert.ok(zoom.from > 0 && zoom.from < second.votes && zoom.second === second.votes && zoom.to === first.votes, seat.name);
      assert.ok(gap.margin / (zoom.to - zoom.from) > 0.25, `${seat.name}: the gap fills a good part of the picture`);
    }
    near(boxSide(gap) ** 2, Math.min(gap.margin, gap.didNotVote) / Math.max(gap.margin, gap.didNotVote), seat.name);
  }
});

test("every seat's page prints those numbers and takes no side", () => {
  for (const { results, seat } of every) {
    const html = draw(seat, results);
    const { list, choices, zoom, gap } = seatStory(seat);
    for (const value of [list!.polled, list!.electors, list!.home, gap!.margin, gap!.didNotVote, ...choices!.rows.map((row) => row.votes)]) assert.ok(html.includes(formatNumber(value)), `${seat.name}: ${value}`);
    assert.equal(html.includes("not 0"), zoom !== null, `${seat.name}: zoomed bars say they don't start at 0`);
    assert.match(html, /Voter lists can include people who have died or moved away/);
    assert.doesNotMatch(html, /would have|could have|changed the result|mandate|legitima/i, seat.name);
    assert.doesNotMatch(html, /NaN|undefined|Infinity/, seat.name);
    // No bar reaches past its frame, apart from the torn edge of a zoomed one.
    for (const [, x, w] of html.matchAll(/--x:([\d.-]+);--w:([\d.-]+)/g)) assert.ok(Number(w) >= 0 && Number(x) + Number(w) <= 1.0001, seat.name);
  }
});

test("Ponda gets every step", () => {
  const html = draw(goa("21-ponda"));
  for (const text of [/How Ponda was decided in 2022/, />77 votes apart, up close</, /At this size you can hardly see it/, />6,318 didn&#x27;t vote</, /Starts at [\d,]+, not 0/, /Two boxes on one scale: 77 votes that decided the seat, and 6,318 people on the voter list who didn&#x27;t vote/]) assert.match(html, text);
});

test("a margin that is easy to see is not zoomed, and one bigger than the people who didn't vote says so", () => {
  const html = draw(goa("18-poriem"));
  assert.doesNotMatch(html, /up close|not 0|hardly see/);
  assert.match(html, /Violet is the votes that decided the seat, the bigger number here/);
  assert.doesNotMatch(draw(goa("21-ponda")), /the bigger number here/);
});

test("a step the record can't fill is left out, and the page says why", () => {
  const panaji = goa("11-panaji");
  const [first, second, ...others] = panaji.candidates;
  // No voter list: the votes are still shown.
  const noList = draw({ ...panaji, electors: null });
  assert.match(noList, /people stood[\s\S]*Not shown for this seat\. The official record does not give both/);
  assert.doesNotMatch(noList, /people voted|b-boxes/);
  // A tie: nothing to zoom in on and no box for zero votes.
  const tie = draw({ ...panaji, candidates: [first, { ...second, votes: first.votes }, ...others], votesPolled: panaji.votesPolled! + first.votes - second.votes });
  assert.match(tie, /The top two got the same number of votes[\s\S]*a tie/);
  assert.doesNotMatch(tie, /up close|b-boxes|data-tone="gap"/);
  // Nobody stayed away.
  assert.doesNotMatch(draw({ ...panaji, electors: panaji.votesPolled }), /b-boxes|NaN/);
  // No vote, or only a winner's name.
  for (const change of [{ unopposed: { winner: "A", party: "IND", nominated: 3, rejected: 1, withdrawn: 1 } }, { winnerOnly: { winner: "A", party: "IND", margin: null } }]) {
    const html = draw({ ...panaji, ...change, electors: null, votesPolled: null, candidates: [] });
    assert.match(html, /Who didn&#x27;t vote<\/h2>[\s\S]*Not shown for this seat\./);
    assert.doesNotMatch(html, /b-story/);
  }
  // Two candidates, no NOTA figure: the rest of the votes cast still have a row.
  const { choices } = seatStory({ ...panaji, notaVotes: null });
  assert.equal(choices!.rows.at(-1)!.name, "NOTA, or cast but not counted");
});
