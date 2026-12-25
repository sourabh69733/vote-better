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

test("the seat page leads with the result slip, then how it was decided, then everyone who stood", async () => {
  const html = await page("goa-assembly-2022", "goa", "11-panaji");
  const order = ["This is the 2022 result", "Result slip", "Won the seat in 2022", "Won by", "Turnout", "How Panaji was decided in 2022", "beside who didn&#x27;t vote", "Everyone who stood in 2022", "Where this comes from"].map((text) => html.indexOf(text));
  assert.ok(order.every((at, index) => at > 0 && (index === 0 || at > order[index - 1])), order.join());
  assert.match(html, /Vote Better · not official/);
  assert.match(html, /716 votes<\/dd><dd>10th closest of 40 seats in Goa/);
  assert.match(html, /17,458 of 22,408 people on the voter list voted/);
  assert.match(html, /Goa votes again in 2027\. Candidates are not announced yet/);
  assert.match(html, /href="\/share\/seat\/goa-assembly-2022\/goa\/11-panaji"/);
  assert.match(html, /worksheet rows 100 to 107/);
  assert.match(html, /href="\/elections\/goa-assembly-2022\/goa\/10-aldona"[\s\S]*href="\/elections\/goa-assembly-2022\/goa\/12-taleigao"/);
});

test("every candidate has a row that opens to the same fields, without JavaScript too", async () => {
  for (const [id, state] of [["goa-assembly-2022", "goa"], ["punjab-assembly-2022", "punjab"]] as const) {
    const most = [...requireResults(id).seats].sort((a, b) => b.candidates.length - a.candidates.length)[0];
    const html = await page(id, state, most.slug);
    const { length } = most.candidates;
    assert.equal(html.match(/<details class="b-row">/g)!.length, length);
    for (const field of ["Share of valid votes", "Symbol", "Age in 2022", "Votes by post", "In ECI&#x27;s file", "Declared assets and cases"]) assert.equal(html.match(new RegExp(`<dt>${field}</dt>`, "g"))!.length, length, field);
    // Nothing beside a name looks like a button that votes.
    assert.doesNotMatch(html.slice(html.indexOf('class="b-rows"')), /<button[^>]*>(Open|Vote)/);
    assert.match(html, /None of the above \(NOTA\)/);
  }
});

test("a seat that voted again in a bye-election says so", async () => {
  const ponda = await page("goa-assembly-2022", "goa", "21-ponda");
  assert.match(ponda, /This seat voted again in a bye-election, counted on [^<]*<\/b> The MLA may have changed/);
  // The slip says it too, because a slip can be shared without its page.
  assert.match(ponda.slice(ponda.indexOf('class="b-slip"')), /^[\s\S]*?b-slip-after"><b>This seat voted again/);
  assert.doesNotMatch(await page("goa-assembly-2022", "goa", "11-panaji"), /voted again/);
});

test("a seat with no vote, or only a winner, leaves out the figures it does not have", () => {
  const unopposed = draw({ unopposed: { winner: "A Person", party: "IND", nominated: 3, rejected: 1, withdrawn: 1 }, electors: null, votesPolled: null, candidates: [] });
  assert.match(unopposed, /Elected unopposed in 2022[\s\S]*3 people filed nominations/);
  assert.match(unopposed, /Not shown for this seat\. No vote was held/);
  assert.doesNotMatch(unopposed, /Won by|Turnout|Everyone who stood|was decided/);
  const winnerOnly = draw({ winnerOnly: { winner: "A Person", party: "IND", margin: null }, electors: null, votesPolled: null, candidates: [] });
  assert.match(winnerOnly, /names the winner only; it gives no vote counts/);
  assert.doesNotMatch(winnerOnly, /Won by|Turnout/);
});

test("Uttar Pradesh seats keep their page", async () => {
  const seat = requireResults("uttar-pradesh-assembly-2022").seats[0];
  const html = await page("uttar-pradesh-assembly-2022", seat.stateSlug, seat.slug);
  assert.match(html, /How close was it, compared with Uttar Pradesh/);
  assert.doesNotMatch(html, /Who didn&#x27;t vote|was decided in/);
});
