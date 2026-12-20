import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import ContestPage from "../app/elections/[id]/[state]/[seat]/page";
import AssemblySeat from "../components/election/AssemblySeat";
import { findSeat, requireResults, type ResultSeat } from "./results";

const page = async (id: string, state: string, seat: string) => renderToStaticMarkup(await ContestPage({ params: Promise.resolve({ id, state, seat }) }));
const goa = (slug: string) => findSeat("goa-assembly-2022", "goa", slug)!;
const draw = (change: Partial<ResultSeat>) => renderToStaticMarkup(createElement(AssemblySeat, { id: "goa-assembly-2022", seat: { ...goa("11-panaji"), ...change } }));

test("the seat page leads with who won, the margin and turnout, then who didn't vote", async () => {
  const html = await page("goa-assembly-2022", "goa", "11-panaji");
  const order = ["Won the seat in 2022", "Decided by", "Turnout", "Who didn&#x27;t vote in 2022", "Everyone who stood in 2022", "Where this comes from"].map((text) => html.indexOf(text));
  assert.ok(order.every((at, index) => at > 0 && (index === 0 || at > order[index - 1])), order.join());
  assert.match(html, /votes, the 10th closest of 40 seats in Goa/);
  assert.match(html, /17,458 of 22,408 people on the voter list voted/);
  assert.match(html, /href="\/share\/seat\/goa-assembly-2022\/goa\/11-panaji"/);
  assert.match(html, /worksheet rows 100 to 107/);
  assert.match(html, /href="\/elections\/goa-assembly-2022\/goa\/10-aldona"[\s\S]*href="\/elections\/goa-assembly-2022\/goa\/12-taleigao"/);
});

test("every candidate has a card and a row with the same fields, without JavaScript too", async () => {
  for (const [id, state] of [["goa-assembly-2022", "goa"], ["punjab-assembly-2022", "punjab"]] as const) {
    const most = [...requireResults(id).seats].sort((a, b) => b.candidates.length - a.candidates.length)[0];
    const html = await page(id, state, most.slug);
    const { length } = most.candidates;
    for (const field of ["Votes", "Share of valid votes"]) assert.equal(html.match(new RegExp(`<dt[^>]*>${field}</dt>`, "g"))!.length, length, field);
    assert.equal(html.match(/ the card of /g)!.length, length);
    assert.equal(html.match(/symbol: /g)!.length, length);
    assert.match(html, /None of the above \(NOTA\)/);
  }
});

test("a seat that voted again in a bye-election says so", async () => {
  assert.match(await page("goa-assembly-2022", "goa", "21-ponda"), /This seat voted again in a bye-election, counted on [^<]*<\/strong> The MLA may have changed/);
  assert.doesNotMatch(await page("goa-assembly-2022", "goa", "11-panaji"), /voted again/);
});

test("a seat with no vote, or only a winner, leaves out the figures it does not have", () => {
  const unopposed = draw({ unopposed: { winner: "A Person", party: "IND", nominated: 3, rejected: 1, withdrawn: 1 }, electors: null, votesPolled: null, candidates: [] });
  assert.match(unopposed, /Elected unopposed in 2022[\s\S]*3 people filed nominations/);
  assert.match(unopposed, /Not shown for this seat\. No vote was held/);
  assert.doesNotMatch(unopposed, /Decided by|Turnout|Everyone who stood/);
  const winnerOnly = draw({ winnerOnly: { winner: "A Person", party: "IND", margin: null }, electors: null, votesPolled: null, candidates: [] });
  assert.match(winnerOnly, /names the winner only; it gives no vote counts/);
  assert.doesNotMatch(winnerOnly, /Decided by|Turnout/);
});

test("Uttar Pradesh seats keep their page", async () => {
  const seat = requireResults("uttar-pradesh-assembly-2022").seats[0];
  const html = await page("uttar-pradesh-assembly-2022", seat.stateSlug, seat.slug);
  assert.match(html, /How close was it, compared with Uttar Pradesh/);
  assert.doesNotMatch(html, /Who didn&#x27;t vote/);
});
