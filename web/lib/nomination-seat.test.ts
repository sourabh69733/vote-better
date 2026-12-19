import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { dynamic as sharePage } from "../app/share/[...deck]/page";
import { GET as shareImage } from "../app/share/image/[format]/[frame]/[...deck]/route";
import ContestPage, { revalidate } from "../app/elections/[id]/[state]/[seat]/page";
import NominationSeat from "../components/election/NominationSeat";
import { elections } from "../records/elections";
import { loadNominations, seatProgress, type CandidateStatus, type NominationSeat as Seat } from "./nominations";

const listed = loadNominations("bye-elections-october-2026")!;
const bye = elections.find((election) => election.id === listed.electionId)!;
const contested = listed.seats.find((seat) => seat.slug === "thattanchavady")!;

// Thattanchavady voted on 6 Oct 2026. Times are UTC; the day changes in India at 18:30. This is the page as it
// was then, without the result that is here now.
const pageAt = (now: string) => seatPageAt(now, contested);

const SHARE = /Play story|\/share\/ballot\//;
const PAUSED = /Sharing is paused until the end of 6 Oct 2026/;

test("sharing a seat's ballot stops for the quiet period, with the reason, while the list stays up", () => {
  const before = pageAt("2026-10-03T18:29:00Z");
  assert.match(before, SHARE);
  assert.doesNotMatch(before, PAUSED);
  for (const now of ["2026-10-03T18:30:00Z", "2026-10-05T06:00:00Z", "2026-10-06T18:29:00Z"]) {
    const html = pageAt(now);
    assert.doesNotMatch(html, SHARE, now);
    assert.match(html, PAUSED, now);
    assert.match(html, /Ballot no. (<!-- -->)?11/, now);
  }
  const after = pageAt("2026-10-06T18:30:00Z");
  assert.doesNotMatch(after, SHARE);
  assert.doesNotMatch(after, PAUSED);
  assert.match(after, /Voted on 6 Oct 2026/);
});

test("the seat's page now shows its result in place of the ballot", async () => {
  const html = renderToStaticMarkup(await ContestPage({ params: Promise.resolve({ id: listed.electionId, state: "puducherry", seat: "thattanchavady" }) })).replace(/<!-- -->/g, "");
  assert.match(html, /Won the seat[\s\S]*Ashok Anand[\s\S]*8,482 votes/);
  assert.doesNotMatch(html, /Ballot no\.|Results are not on this site yet/);
});

test("the seat page is redrawn at least hourly, so its dates and buttons keep up", () => {
  assert.ok(revalidate <= 3600);
});

test("the ballot deck's page and images stop within an hour; other decks keep their long cache", async () => {
  const image = async (now: string, ...deck: string[]) => {
    mock.timers.enable({ apis: ["Date"], now: new Date(now) });
    try {
      return await shareImage(new Request("https://example.org/"), { params: Promise.resolve({ format: "story", frame: "1", deck }) });
    } finally {
      mock.timers.reset();
    }
  };
  const ballot = ["ballot", "bye-elections-october-2026", "puducherry", "thattanchavady"];
  const seconds = (response: Response, name: string) => Number(new RegExp(`(?:^|[ ,])${name}=(\\d+)`).exec(response.headers.get("cache-control")!)?.[1] ?? 0);

  const open = await image("2026-10-03T18:29:00Z", ...ballot);
  assert.equal(open.status, 200);
  // The host's copy can be handed out on its last second, and the browser then keeps it for its own time.
  assert.ok(seconds(open, "s-maxage") > 0 && seconds(open, "s-maxage") + seconds(open, "max-age") <= 3600);
  assert.equal(seconds(open, "stale-while-revalidate"), 0);
  assert.equal((await image("2026-10-03T18:30:00Z", ...ballot)).status, 404);
  assert.equal(sharePage, "force-dynamic");

  assert.equal(seconds(await image("2026-10-05T06:00:00Z", "mp-role"), "s-maxage"), 86400);
});

// One contesting candidate, as ECI's portal showed Surat in 2024: everyone else withdrew or was rejected.
const [first, ...others] = contested.candidates;
const withOthers = (status: CandidateStatus, change: Partial<Seat> = {}): Seat => ({ ...contested, candidates: [{ ...first, ballot: 1 }, ...others.map((candidate, index) => ({ ...candidate, ballot: null, status: index ? "withdrawn" as const : status }))],
  papers: { all: 15, accepted: first.nominations, rejected: 4, withdrawn: 11 - first.nominations }, ...change });

function seatPageAt(now: string, seat: Seat) {
  mock.timers.enable({ apis: ["Date"], now: new Date(now) });
  try {
    return renderToStaticMarkup(createElement(NominationSeat, { election: bye, nominations: listed, seat }));
  } finally {
    mock.timers.reset();
  }
}

test("a seat with one candidate left is called uncontested, with no poll day and no winner", () => {
  for (const status of ["rejected", "withdrawn"] as const) {
    for (const now of ["2026-09-25T06:00:00Z", "2026-10-10T06:00:00Z"]) {
      const html = seatPageAt(now, withOthers(status));
      assert.match(html, /This seat is uncontested/);
      assert.doesNotMatch(html, /Polling on|Voted on|candidate (is|was) on the ballot|Ballot no|elected|\bwon\b/i);
    }
  }
  assert.equal(seatProgress(withOthers("rejected")).label, "uncontested");
});

test("one candidate on the list is not called uncontested while ECI's data leaves room for doubt", () => {
  for (const seat of [withOthers("accepted"), withOthers("filed"), withOthers("rejected", { unreadSince: "2026-09-24" }), withOthers("rejected", { papers: contested.papers })]) {
    const html = seatPageAt("2026-09-25T06:00:00Z", seat);
    assert.doesNotMatch(html, /This seat is uncontested|Polling on/);
    assert.match(html, /cannot say whether the seat is uncontested/);
    assert.match(html, /The scheduled poll is on 6 Oct 2026/);
    assert.equal(seatProgress(seat).label, "on ECI's list");
  }
  assert.match(seatPageAt("2026-09-25T06:00:00Z", contested), /Polling on 6 Oct 2026/);
});
