import assert from "node:assert/strict";
import test, { mock } from "node:test";

import seatImage from "../app/elections/[id]/[state]/[seat]/opengraph-image";
import { elections } from "../records/elections";
import { loadNominations, type NominationSeat } from "./nominations";
import { candidatePreview } from "./share/previews";

const list = loadNominations("bye-elections-october-2026")!;
const election = elections.find((item) => item.id === list.electionId)!;
const seat = list.seats.find((item) => item.slug === "thattanchavady")!;
const previewOn = (today: string, change: Partial<NominationSeat> = {}) => candidatePreview(election, list, { ...seat, ...change }, { today });

test("a candidate seat's link preview gives the seat, the poll day and how many stand, and names nobody", () => {
  const preview = previewOn("2026-10-03")!;
  assert.deepEqual(preview, {
    kicker: "BYE-ELECTION · PUDUCHERRY", title: "Thattanchavady", stat: "11", statLabel: "on the ballot",
    line: "Voting on 6 Oct 2026. See every candidate, in ballot order.",
  });
  for (const candidate of seat.candidates) assert.ok(!JSON.stringify(preview).includes(candidate.name));
  assert.match(previewOn("2026-10-07")!.line, /^Voted on 6 Oct 2026/);
});

test("the preview gives no count before the final list, on a stale list, or with one candidate left", () => {
  const filed = seat.candidates.map((candidate) => ({ ...candidate, status: "filed" as const, ballot: null }));
  for (const change of [{ candidates: filed }, { unreadSince: "2026-10-01" }, { candidates: seat.candidates.slice(0, 1) }, { candidates: [], papers: null, unreadSince: "2026-10-01" }]) {
    const preview = previewOn("2026-10-03", change)!;
    assert.equal(preview.stat, undefined);
    assert.equal(preview.line, "Who is standing here, from the Election Commission's list.");
  }
});

test("the preview follows the same pause as the ballot deck", () => {
  assert.deepEqual(["2026-10-03", "2026-10-04", "2026-10-06", "2026-10-07"].map((today) => Boolean(previewOn(today))), [true, false, false, true]);
  // A list that is not final pauses too: it is still about this seat's candidates.
  assert.equal(previewOn("2026-10-05", { unreadSince: "2026-10-01" }), null);
});

async function imageAt(now: string, id: string, state: string, slug: string) {
  mock.timers.enable({ apis: ["Date"], now: new Date(now) });
  try {
    const response = await seatImage({ params: Promise.resolve({ id, state, seat: slug }) });
    return { cache: response.headers.get("cache-control")!, bytes: Buffer.from(await response.arrayBuffer()) };
  } finally {
    mock.timers.reset();
  }
}

test("the image itself turns generic for the pause, and no copy of it is kept", async () => {
  const address = ["bye-elections-october-2026", "puducherry", "thattanchavady"] as const;
  const open = await imageAt("2026-10-03T18:29:00Z", ...address);
  const paused = await imageAt("2026-10-03T18:30:00Z", ...address);
  const generic = await imageAt("2026-10-03T18:30:00Z", "bye-elections-october-2026", "puducherry", "nowhere");
  assert.ok(!open.bytes.equals(generic.bytes));
  assert.ok(paused.bytes.equals(generic.bytes));
  // Next.js tells hosts and browsers to ask again each time. If that default ever changes, the pause would start late.
  for (const { cache } of [open, paused]) assert.equal(cache, "public, max-age=0, must-revalidate");
});
