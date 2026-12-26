import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import Home from "../app/page";
import SeatCrowd from "../components/home/SeatCrowd";
import { homeExample, homeRounds, homeSeats, votingNext } from "./home";
import type { HomeSeat } from "./home-seat";
import { elections } from "@/records/elections";

const TODAY = "2026-12-26";
const rounds = homeRounds(votingNext(TODAY), TODAY);
const example = homeExample(rounds)!;
const ponda = homeSeats("goa-assembly-2022").find((seat) => seat.slug === "21-ponda")!;
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const crowd = (seat: HomeSeat) => renderToStaticMarkup(createElement(SeatCrowd, { seat: { ...seat, counts: seat.counts!, margin: seat.margin! }, id: seat.slug }));

test("the crowd is 100 figures, a tie lights none of them, and a group too small for a figure is still named", () => {
  for (const seat of [ponda, example.seat]) assert.equal(crowd(seat).match(/class="h-one"/g)?.length, 100);
  assert.ok(crowd(ponda).includes("--lit"));
  assert.ok(!crowd({ ...ponda, counts: [7514, 7514, 10481, 333, 6318], margin: 0 }).includes("--lit"));
  assert.ok(words(crowd(example.seat)).includes("fewer than 1 chose NOTA, or weren't counted"));
});

function page(now: string) {
  mock.timers.enable({ apis: ["Date"], now: Date.parse(now) });
  try { return renderToStaticMarkup(Home()); } finally { mock.timers.reset(); }
}

test("without a script the page has the example, links to every state, and a search of all seats", () => {
  const html = page("2026-12-26T06:00:00Z");
  assert.match(words(html), /An example · Manipur assembly 2022 Wabgai as 100 people/);
  for (const round of rounds) assert.ok(html.includes(`<a class="b-chip" href="${round.href}">${round.state}</a>`), round.state);
  const form = html.match(/<form [^>]*>/)?.[0] ?? "";
  assert.ok(form.includes('action="/seats"') && form.includes('method="get"'), form);
  assert.ok(/<input [^>]*name="q"/.test(html), "the box is sent as q");
  // Only the example is in the page, not 690 seats.
  assert.ok(html.length < 60_000, `${html.length} characters`);
  assert.ok(!/Ponda|Panaji/.test(html), "no other seat");
  assert.ok(!/early 2027/.test(words(html)), "no dates are announced");
});

test("the page follows an election from its dates to polling and counting", () => {
  const due = elections.find((election) => election.id === "goa-assembly-2027")!;
  const before = { ...due };
  Object.assign(due, { announcedOn: "2027-01-08", polls: [{ date: "2027-02-14" }], countingOn: "2027-03-10" });
  try {
    const on = (day: string) => ({ text: words(page(`${day}T06:00:00Z`)), next: homeRounds(votingNext(day), day)[0].next });
    assert.equal(on("2027-01-20").next, "Goa votes on 14 Feb 2027.");
    assert.match(on("2027-01-20").text, /Goa Announced Polling on 14 Feb 2027, counting on 10 Mar 2027/);
    assert.equal(on("2027-02-14").next, "Goa is voting now. Counting is on 10 Mar 2027.");
    assert.match(on("2027-02-14").text, /Polling: Goa\. Open this election/);
    assert.equal(on("2027-03-10").next, "Goa is being counted today.");
    assert.match(on("2027-03-10").text, /Counting today: Goa\. Open this election/);
    // Counted, and no longer next.
    assert.doesNotMatch(on("2027-03-11").text, /Goa/);
  } finally {
    for (const key of ["announcedOn", "countingOn"] as const) if (!(key in before)) delete due[key];
    Object.assign(due, before);
  }
});
