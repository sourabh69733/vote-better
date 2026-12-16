import assert from "node:assert/strict";
import test from "node:test";

import { candidateGroups, findNominationSeat, loadNominations, nominationElectionIds, nominationSeatHref, seatPoll, seatProgress, statusLabel, validateNominations } from "./nominations";

test("the October 2026 bye-election candidate lists load and pass validation", () => {
  assert.ok(nominationElectionIds().includes("bye-elections-october-2026"));
  const nominations = loadNominations("bye-elections-october-2026");
  assert.ok(nominations);
  assert.equal(nominations.seats.length, 6);
  const seat = findNominationSeat("bye-elections-october-2026", "puducherry", "thattanchavady");
  assert.ok(seat);
  assert.equal(nominationSeatHref("bye-elections-october-2026", seat), "/elections/bye-elections-october-2026/puducherry/thattanchavady");
  const { ballot, out } = candidateGroups(seat);
  assert.deepEqual(ballot.map((candidate) => candidate.ballot), ballot.map((_, index) => index + 1));
  assert.equal(ballot.length + out.length, seat.candidates.length);
  assert.equal(loadNominations("not-an-election"), undefined);
  assert.equal(loadNominations("../generated/jaipur"), undefined);
});

test("validation rejects a list with a gap in the ballot numbers", () => {
  const broken = structuredClone(loadNominations("bye-elections-october-2026")!);
  broken.seats[0].candidates[1].ballot = 9;
  assert.throws(() => validateNominations(broken, "bye-elections-october-2026"), /ballot numbers/);
  assert.throws(() => validateNominations(broken, "another-election"), /not for another-election/);
});

test("a seat's progress line never calls people who only filed \"on the ballot\"", () => {
  const seat = structuredClone(findNominationSeat("bye-elections-october-2026", "puducherry", "thattanchavady")!);
  const ballot = seat.candidates.filter((candidate) => candidate.status === "contesting").length;
  assert.deepEqual(seatProgress(seat), { count: ballot, label: "on the ballot" });
  const filed = { ...seat, candidates: seat.candidates.map((candidate, index) => ({ ...candidate, status: index ? "filed" as const : "withdrawn" as const, ballot: null })) };
  assert.deepEqual(seatProgress(filed), { count: seat.candidates.length - 1, label: "filed so far" });
  const empty = { ...seat, papers: { all: 0, accepted: 0, rejected: 0, withdrawn: 0 }, candidates: [] };
  assert.deepEqual(seatProgress(empty), { count: 0, label: "filed yet" });
});

test("a seat where nobody has filed yet is valid", () => {
  const data = structuredClone(loadNominations("bye-elections-october-2026")!);
  Object.assign(data.seats[0], { candidates: [], papers: { all: 0, accepted: 0, rejected: 0, withdrawn: 0 } });
  assert.doesNotThrow(() => validateNominations(data, "bye-elections-october-2026"));
  assert.equal(seatProgress(data.seats[0]).label, "filed yet");
});

test("a seat that could not be read must be marked, and is never shown as a zero", () => {
  const data = structuredClone(loadNominations("bye-elections-october-2026")!);
  Object.assign(data.seats[0], { candidates: [], papers: null });
  assert.throws(() => validateNominations(data, "bye-elections-october-2026"), /not marked as unread/);
  data.seats[0].unreadSince = "2026-09-20";
  assert.doesNotThrow(() => validateNominations(data, "bye-elections-october-2026"));
  assert.deepEqual(seatProgress(data.seats[0]), { count: null, label: "List not read yet" });
});

test("a seat in a phased election gets its own poll day, and never a guess", () => {
  const polls = [{ date: "2022-02-28", covers: "Phase 1, 38 seats" }, { date: "2022-03-05", covers: "Phase 2, 22 seats" }];
  assert.equal(seatPoll({ polls }, { phase: 2 })?.date, "2022-03-05");
  assert.equal(seatPoll({ polls }, {}), undefined);
  assert.equal(seatPoll({ polls }, { phase: 3 }), undefined);
  assert.equal(seatPoll({ polls: [{ date: "2027-02-14" }] }, {})?.date, "2027-02-14");
});

test("an accepted paper left off the final list is out, not still being checked", () => {
  const seat = structuredClone(findNominationSeat("bye-elections-october-2026", "puducherry", "thattanchavady")!);
  const spare = { ...seat.candidates[0], party: "Independent", status: "accepted" as const, ballot: null };
  seat.candidates.push(spare);
  const groups = candidateGroups(seat);
  assert.deepEqual(groups.pending, []);
  assert.ok(groups.out.includes(spare));
  assert.equal(statusLabel(spare, true).label, "Not on final list");
  const before = candidateGroups({ ...seat, candidates: [spare] });
  assert.deepEqual([before.pending, before.out], [[spare], []]);
  assert.equal(statusLabel(spare, false).label, "Accepted");
});
