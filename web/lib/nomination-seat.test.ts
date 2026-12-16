import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import ContestPage, { revalidate } from "../app/elections/[id]/[state]/[seat]/page";

// Thattanchavady voted on 6 Oct 2026. Times are UTC; the day changes in India at 18:30.
async function pageAt(now: string) {
  mock.timers.enable({ apis: ["Date"], now: new Date(now) });
  try {
    return renderToStaticMarkup(await ContestPage({ params: Promise.resolve({ id: "bye-elections-october-2026", state: "puducherry", seat: "thattanchavady" }) }));
  } finally {
    mock.timers.reset();
  }
}

const SHARE = /Play story|\/share\/ballot\//;
const PAUSED = /Sharing is paused until the end of 6 Oct 2026/;

test("sharing a seat's ballot stops for the quiet period, with the reason, while the list stays up", async () => {
  const before = await pageAt("2026-10-03T18:29:00Z");
  assert.match(before, SHARE);
  assert.doesNotMatch(before, PAUSED);
  for (const now of ["2026-10-03T18:30:00Z", "2026-10-05T06:00:00Z", "2026-10-06T18:29:00Z"]) {
    const html = await pageAt(now);
    assert.doesNotMatch(html, SHARE, now);
    assert.match(html, PAUSED, now);
    assert.match(html, /Ballot no. (<!-- -->)?11/, now);
  }
  const after = await pageAt("2026-10-06T18:30:00Z");
  assert.doesNotMatch(after, SHARE);
  assert.doesNotMatch(after, PAUSED);
  assert.match(after, /Voted on 6 Oct 2026/);
});

test("the seat page is redrawn at least hourly, so its dates and buttons keep up", () => {
  assert.ok(revalidate <= 3600);
});
