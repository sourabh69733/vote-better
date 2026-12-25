import assert from "node:assert/strict";
import { test } from "node:test";
import { peopleText, seatHundred, toHundred } from "./hundred";
import { findSeat, loadResults, RESULT_ELECTIONS } from "./results";

const sum = (list: readonly number[]) => list.reduce((total, value) => total + value, 0);

test("rounding always comes to 100 and never moves anyone by a whole person", () => {
  assert.deepEqual(toHundred([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(toHundred([5, 0, 5]), [50, 0, 50]);
  assert.deepEqual(toHundred([999, 1]), [100, 0]);
  assert.throws(() => toHundred([0, 0]));
  assert.throws(() => toHundred([5, -1]));
});

test("Ponda is 23, 23, 33, 1 and 20, though the top two are 77 votes apart", () => {
  const ponda = seatHundred(findSeat("goa-assembly-2022", "goa", "21-ponda")!)!;
  assert.deepEqual(ponda.groups.map((group) => [group.key, group.votes, group.people]), [
    ["winner", 7514, 23], ["second", 7437, 23], ["others", 10558, 33], ["none", 333, 1], ["home", 6318, 20],
  ]);
  assert.equal(ponda.margin, 77);
  assert.equal(ponda.each, 321.6);
});

test("every published seat with full counts makes exactly 100, each within one person of its share", () => {
  let checked = 0;
  for (const id of RESULT_ELECTIONS) {
    for (const seat of loadResults(id)?.seats ?? []) {
      const hundred = seatHundred(seat);
      if (!hundred) continue;
      checked += 1;
      const where = `${id} ${seat.slug}`;
      assert.equal(sum(hundred.groups.map((group) => group.people)), 100, where);
      assert.equal(sum(hundred.groups.map((group) => group.votes)), seat.electors, where);
      for (const group of hundred.groups) assert.ok(Math.abs(group.people - (group.votes * 100) / hundred.electors) < 1, `${where} ${group.key}`);
    }
  }
  assert.ok(checked > 1500, `${checked} seats checked`);
});

test("a seat without full counts has no hundred", () => {
  assert.equal(seatHundred(findSeat("lok-sabha-2024", "gujarat", "surat")!), null);
  assert.equal(seatHundred(findSeat("lok-sabha-2014", "odisha", "puri")!), null);
});

test("a group too small for a figure is said, not shown as nobody", () => {
  assert.equal(peopleText({ votes: 40, people: 0 }), "fewer than 1");
  assert.equal(peopleText({ votes: 0, people: 0 }), "0");
  assert.equal(peopleText({ votes: 400, people: 3 }), "3");
});
