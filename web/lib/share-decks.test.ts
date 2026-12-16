import assert from "node:assert/strict";
import test from "node:test";

import { elections } from "../records/elections";
import { coverSize } from "./scenes";
import { imagePath, quizOptions, resolveDeck, upcomingDeck, type Deck } from "./share/decks";

const factFrames = (deck: Deck) => deck.scenes.filter((frame) => frame.kind !== "cta" && frame.kind !== "quiz");

test("a seat deck tells the result in order, with a source on every fact", () => {
  const deck = resolveDeck(["seat", "lok-sabha-2024", "rajasthan", "jaipur"])!;
  assert.deepEqual(deck.scenes.map((frame) => frame.kind), ["cover", "race", "big", "big", "list", "cta"]);
  assert.equal(deck.link, "/seats/rajasthan/jaipur");
  assert.ok(factFrames(deck).every((frame) => frame.source), "every fact frame names its source");
  const margin = deck.scenes[2];
  assert.ok(margin.kind === "big" && margin.value === "3,31,767" && margin.detail === "The 5th widest margin of 25 seats in Rajasthan.");
  assert.match(deck.caption.en, /won by 3,31,767 votes/);
  assert.match(deck.caption.hi, /3,31,767 votes se jeet haasil ki/);
  assert.ok(deck.hashtags.includes("#LokSabha2024"));
  assert.equal(imagePath(deck, "story", 0), "/share/image/story/1/seat/lok-sabha-2024/rajasthan/jaipur");
});

test("the quiz offers the true margin between a tenth and ten times it", () => {
  assert.deepEqual(quizOptions(1615), ["160", "1,615", "16,200"]);
  assert.deepEqual(quizOptions(331767), ["33,200", "3,31,767", "33,18,000"]);
  const deck = resolveDeck(["quiz", "lok-sabha-2024", "rajasthan", "jaipur-rural"])!;
  const [question, answer] = deck.scenes;
  assert.ok(question.kind === "quiz" && question.options.includes("1,615"));
  assert.ok(answer.kind === "big" && answer.value === "1,615" && answer.detail === "The closest result of 25 seats in Rajasthan.");
});

test("closest fights lists the five smallest margins in the state, closest first", () => {
  const deck = resolveDeck(["closest", "lok-sabha-2024", "rajasthan"])!;
  const list = deck.scenes[0];
  assert.ok(list.kind === "list");
  assert.deepEqual(list.rows.map((row) => row.label), ["Jaipur Rural", "Jhunjhunu", "Kota", "Nagaur", "Alwar"]);
  assert.equal(list.rows[0].value, "1,615");
});

test("unusual seats get honest decks: unopposed has no quiz, winner-only cites the winners list", () => {
  const surat = resolveDeck(["seat", "lok-sabha-2024", "gujarat", "surat"])!;
  assert.ok(surat.scenes.some((frame) => frame.kind === "big" && frame.unit === "votes cast"));
  assert.equal(resolveDeck(["quiz", "lok-sabha-2024", "gujarat", "surat"]), null);
  const cuttack = resolveDeck(["seat", "lok-sabha-2014", "odisha", "cuttack"])!;
  assert.ok(!cuttack.scenes.some((frame) => frame.kind === "race"));
  assert.match(cuttack.scenes[0].source!, /list of successful candidates/);
});

test("explainer decks carry their official sources", () => {
  for (const key of ["mp-role", "first-time-voter"]) {
    const deck = resolveDeck([key])!;
    assert.ok(factFrames(deck).every((frame) => frame.source), `${key} frames are sourced`);
  }
  assert.match(resolveDeck(["first-time-voter"])!.caption.en, /voters\.eci\.gov\.in/);
});

test("unknown or malformed deck keys resolve to nothing", () => {
  for (const parts of [["nope"], ["seat", "lok-sabha-1999", "x", "y"], ["seat", "lok-sabha-2024", "rajasthan"], ["seat", "lok-sabha-2024", "rajasthan", "jaipur", "extra"], ["closest", "lok-sabha-2024", "nowhere"], ["mp-role", "x"]]) {
    assert.equal(resolveDeck(parts), null, parts.join("/"));
  }
});

test("the my-representatives deck names the MP and MLA for an assembly seat", () => {
  const deck = resolveDeck(["reps", "rajasthan", "54-malviya-nagar"])!;
  assert.deepEqual(deck.scenes.map((scene) => scene.kind), ["cover", "points", "cta"]);
  const reps = deck.scenes[1];
  assert.ok(reps.kind === "points");
  assert.equal(reps.points[0].title, "MP · Manju Sharma (BJP)");
  assert.equal(reps.points[1].title, "MLA · Kalicharan Saraf (BJP)");
  assert.equal(reps.points[2].text, "Not on Vote Better yet.");
  assert.equal(deck.link, "/elections/rajasthan-assembly-2023/rajasthan/54-malviya-nagar");
  assert.equal(resolveDeck(["reps", "rajasthan"]), null);
  assert.equal(resolveDeck(["reps", "rajasthan", "999-nowhere"]), null);
});

test("each 2027 state has a deck, and it outlives the announcement of its dates", () => {
  for (const state of ["goa", "manipur", "punjab", "uttarakhand", "uttar-pradesh"]) {
    const deck = upcomingDeck(elections.find((election) => election.id === `${state}-assembly-2027`)!, "2026-12-16")!;
    assert.ok(deck, state);
    assert.ok(factFrames(deck).every((frame) => frame.source), `${state} frames are sourced`);
  }
  const punjab = elections.find((election) => election.id === "punjab-assembly-2027")!;
  const announced = { ...punjab, announcedOn: "2027-01-08", polls: [{ date: "2027-02-14" }], countingOn: "2027-03-10" };
  const deck = upcomingDeck(announced, "2027-01-09");
  const cover = deck?.scenes[0];
  assert.ok(cover?.kind === "cover" && cover.subtitle.startsWith("Polling from 14 Feb 2027."));
  assert.ok(upcomingDeck(announced, "2027-03-10"));
  assert.equal(upcomingDeck(announced, "2027-03-11"), null);
});

test("a party with a tenth of the vote is named even with few seats", () => {
  const list = upcomingDeck(elections.find((election) => election.id === "uttar-pradesh-assembly-2027")!, "2026-12-16")!.scenes[1];
  assert.ok(list.kind === "list");
  assert.deepEqual(list.rows.map((row) => row.label), ["Bharatiya Janata Party", "Samajwadi Party", "Apna Dal (Soneylal)", "Rashtriya Lok Dal", "Bahujan Samaj Party"]);
});

test("a long one-word seat name is set smaller so it stays in the frame", () => {
  assert.equal(coverSize("Jaipur", 150, 912), 150);
  assert.equal(coverSize("Uttar Pradesh votes in 2027", 104, 912), 104);
  const size = coverSize("Thattanchavady", 150, 912);
  assert.ok(size < 150 && size * 0.56 * "Thattanchavady".length <= 912);
});
