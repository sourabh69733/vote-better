import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import NonVoters from "../components/election/NonVoters";
import { partyColor } from "./party-colors";
import { findSeat, type ResultSeat } from "./results";

const goa = (slug: string) => findSeat("goa-assembly-2022", "goa", slug)!;
const draw = (seat: ResultSeat) => renderToStaticMarkup(createElement(NonVoters, { seat, year: 2022 }));

test("the picture has a text version with both numbers and says what a dot stands for", () => {
  const html = draw(goa("11-panaji"));
  assert.match(html, /aria-label="4,950 people on the voter list didn&#x27;t vote\. 716 votes decided the seat\."/);
  assert.match(html, /One dot is about 10 people\. All the dots are people who didn[^.]*\. As many as the winning margin are violet/);
  assert.match(html, /Voter lists can include people who have died or moved away/);
  assert.ok((html.match(/<path/g) ?? []).length <= 5, "a few hundred dots are a few elements");
});

test("a margin bigger than the number who didn't vote is shown the same way", () => {
  const html = draw(goa("18-poriem"));
  assert.match(html, />3,678<[\s\S]*>13,943</);
  assert.match(html, /Empty ones are the rest of the winning margin, which was the bigger number here/);
});

test("the picture uses no party colour and takes no side", () => {
  for (const slug of ["11-panaji", "18-poriem", "21-ponda"]) {
    const html = draw(goa(slug));
    for (const { party } of goa(slug).candidates) assert.ok(!html.includes(partyColor(party)), party);
    for (const { name } of goa(slug).candidates) assert.ok(!html.includes(name), name);
    assert.doesNotMatch(html, /would have|could have|changed the result|mandate|legitima/i);
  }
});

test("a seat without the figures says why instead", () => {
  const html = draw({ ...goa("11-panaji"), electors: null });
  assert.match(html, /Not shown for this seat\. The official record does not give both/);
  assert.doesNotMatch(html, /<svg/);
});
