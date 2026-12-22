import assert from "node:assert/strict";
import test from "node:test";

import SeatResult from "../components/election/SeatResult";
import QuestMark from "../components/quests/QuestMark";
import { complete, doneCount, isOfficialSource, parseProgress, QUESTS } from "./quests";
import { findSeat } from "./results";

test("progress survives bad or foreign data in storage", () => {
  assert.deepEqual(parseProgress(null), {});
  assert.deepEqual(parseProgress("not json"), {});
  assert.deepEqual(parseProgress(JSON.stringify({ "read-a-result": { at: "2026-11-01T00:00:00.000Z" }, "hack": { at: "x" }, "trace-a-fact": { at: 5 } })), {
    "read-a-result": { at: "2026-11-01T00:00:00.000Z" },
  });
});

test("completing a quest keeps its first date and the latest detail", () => {
  const first = complete({}, "know-your-reps", "/share/reps/rajasthan/56-bagru", new Date("2026-11-01T00:00:00Z"));
  const again = complete(first, "know-your-reps", "/share/reps/rajasthan/54-malviya-nagar", new Date("2026-11-02T00:00:00Z"));
  assert.deepEqual(again["know-your-reps"], { at: "2026-11-01T00:00:00.000Z", detail: "/share/reps/rajasthan/54-malviya-nagar" });
  assert.equal(doneCount(again), 1);
  assert.equal(QUESTS.length, 5);
});

test("only official documents count as tracing a fact", () => {
  assert.equal(isOfficialSource("https://www.eci.gov.in/eci-backend/public/x.xlsx"), true);
  assert.equal(isOfficialSource("https://sansad.in/getFile/x.pdf"), true);
  assert.equal(isOfficialSource("https://election.rajasthan.gov.in/Form21E-27.pdf"), true);
  assert.equal(isOfficialSource("https://eci.gov.in.example.com/"), false);
  assert.equal(isOfficialSource("https://www.myneta.info/"), false);
  assert.equal(isOfficialSource("/seats"), false);
});

// The quests a page marks as done when it is shown.
function marks(node: unknown): { quest: string; detail?: string }[] {
  if (Array.isArray(node)) return node.flatMap(marks);
  const element = node as { type?: unknown; props?: { children?: unknown } } | null;
  if (!element?.props) return [];
  return element.type === QuestMark ? [element.props as { quest: string; detail?: string }] : marks(element.props.children);
}

test("knowing who represents you needs no PIN code: a Lok Sabha seat page completes it", () => {
  const quest = QUESTS.find((item) => item.id === "know-your-reps")!;
  assert.equal(quest.start.href, "/seats");
  assert.doesNotMatch(JSON.stringify(QUESTS), /PIN|my-area/, "PIN search is off in production");

  const page = (id: "lok-sabha-2024" | "lok-sabha-2019") => marks(SeatResult({ id, seat: findSeat(id, "rajasthan", "jaipur")! }));
  assert.deepEqual(page("lok-sabha-2024"), [{ quest: "read-a-result" }, { quest: "know-your-reps" }]);
  assert.deepEqual(page("lok-sabha-2019"), [{ quest: "read-a-result" }], "an old result does not name today's MP");

  // Someone who already finished it by PIN keeps the day and the card.
  const earlier = { "know-your-reps": { at: "2026-11-01T00:00:00.000Z", detail: "/share/reps/rajasthan/56-bagru" } };
  assert.deepEqual(complete(parseProgress(JSON.stringify(earlier)), "know-your-reps", undefined, new Date("2026-12-22T00:00:00Z")), earlier);
});
