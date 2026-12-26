import assert from "node:assert/strict";
import test from "node:test";

import { elections } from "../records/elections";
import { findNominationSeat, loadNominations, sharingPause } from "./nominations";
import { formatNumber, loadResults, RESULT_ELECTIONS } from "./results";
import { coverSize, textWidth, titleSize } from "./scenes";
import { ballotDeck, imagePath, quizOptions, relatedLinks, resolveDeck, upcomingDeck, type Deck } from "./share/decks";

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

test("an assembly seat's deck carries the gap beside who didn't vote, for all 287 seats and no others", () => {
  let seen = 0;
  for (const id of RESULT_ELECTIONS) {
    for (const seat of loadResults(id)?.seats ?? []) {
      const scenes = resolveDeck(["seat", id, seat.stateSlug, seat.slug])!.scenes.filter((scene) => scene.kind === "gap");
      const shown = /^(goa|manipur|punjab|uttarakhand)-assembly-2022$/.test(id);
      assert.equal(scenes.length, shown ? 1 : 0, `${id} ${seat.name}`);
      for (const scene of scenes) {
        seen += 1;
        const margin = seat.candidates[0].votes - seat.candidates[1].votes;
        const home = seat.electors! - seat.votesPolled!;
        assert.equal(scene.margin, formatNumber(margin));
        assert.equal(scene.home, formatNumber(home));
        assert.equal(scene.marginIsMore, margin > home);
        assert.ok(Math.abs(scene.side ** 2 - Math.min(margin, home) / Math.max(margin, home)) < 1e-9, seat.name);
        assert.match(scene.source!, /^Election Commission of India/);
        assert.match(scene.note, /Voter lists can include people who have died or moved away/);
        assert.doesNotMatch(JSON.stringify(scene), /would have|could have|changed the result/i);
      }
    }
  }
  assert.equal(seen, 287);
  const note = (slug: string) => resolveDeck(["seat", "goa-assembly-2022", "goa", slug])!.scenes.find((scene) => scene.kind === "gap")!.note;
  assert.match(note("21-ponda"), /Ponda voted again in a bye-election, counted on 4 May 2026/);
  assert.doesNotMatch(note("11-panaji"), /voted again/);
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

test("a my area deck names the assembly of the seat's own state", () => {
  const mlaLine = (state: string, seat: string) => {
    const points = resolveDeck(["reps", state, seat])?.scenes[1];
    return points?.kind === "points" ? points.points[1].text : undefined;
  };
  assert.equal(mlaLine("rajasthan", "54-malviya-nagar"), "Represents Malviya Nagar in the Rajasthan Assembly. Won Rajasthan Assembly 2023.");
  assert.equal(mlaLine("uttar-pradesh", "250-raniganj"), "Represents Raniganj in the Uttar Pradesh Assembly. Won Uttar Pradesh Assembly 2022.");

  // Every seat with a deck, in every state. A seat waiting on a bye-election result has a different line.
  const states = new Set<string>();
  for (const id of RESULT_ELECTIONS) for (const seat of loadResults(id)?.seats ?? []) {
    const line = mlaLine(seat.stateSlug, seat.slug);
    if (!line?.startsWith("Represents")) continue;
    states.add(seat.state);
    assert.ok(line.includes(` in the ${seat.state} Assembly. Won ${seat.state} Assembly `), `${seat.stateSlug}/${seat.slug}: ${line}`);
  }
  assert.deepEqual([...states].sort(), ["Goa", "Manipur", "Punjab", "Rajasthan", "Uttar Pradesh", "Uttarakhand"]);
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

const byeElection = elections.find((election) => election.id === "bye-elections-october-2026")!;
const candidateLists = loadNominations("bye-elections-october-2026")!;
const thattanchavady = findNominationSeat("bye-elections-october-2026", "puducherry", "thattanchavady")!;

test("the ballot deck lists every contesting candidate in ballot order, each with the same fields", () => {
  const deck = resolveDeck(["ballot", "bye-elections-october-2026", "puducherry", "thattanchavady"])!;
  const contesting = thattanchavady.candidates.filter((candidate) => candidate.status === "contesting");
  const rows = deck.scenes.flatMap((scene) => (scene.kind === "ballot" ? scene.rows : []));
  assert.deepEqual(rows, contesting.map((candidate, index) => ({ number: index + 1, name: candidate.name, party: candidate.party })));
  assert.ok(deck.scenes.every((scene) => scene.source?.startsWith("Election Commission of India, candidate affidavit portal")), "every frame names its source");
  for (let total = 2; total <= 80; total++) {
    const candidates = Array.from({ length: total }, (_, index) => ({ ...contesting[0], ballot: index + 1 }));
    const sizes = ballotDeck(byeElection, candidateLists, { ...thattanchavady, candidates })!.scenes.flatMap((scene) => (scene.kind === "ballot" ? [scene.rows.length] : []));
    assert.equal(sizes.reduce((sum, size) => sum + size, 0), total);
    assert.ok(Math.max(...sizes) <= 6 && Math.max(...sizes) - Math.min(...sizes) <= 1, `${total} candidates are shared out evenly: ${sizes}`);
  }
  assert.equal(deck.link, "/elections/bye-elections-october-2026/puducherry/thattanchavady");
  for (const caption of Object.values(deck.caption)) {
    assert.match(caption, new RegExp(`${contesting.length} candidates`));
    assert.match(caption, /6 Oct 2026/);
    for (const candidate of contesting) assert.ok(!caption.includes(candidate.name), "a caption singles nobody out");
  }
});

test("no ballot deck before the final list, on a stale list, or without a vote", () => {
  const deckFor = (change: Partial<typeof thattanchavady>) => ballotDeck(byeElection, candidateLists, { ...thattanchavady, ...change });
  assert.ok(deckFor({}));
  assert.equal(deckFor({ candidates: thattanchavady.candidates.map((candidate) => ({ ...candidate, status: "accepted", ballot: null })) }), null);
  assert.equal(deckFor({ unreadSince: "2026-10-01" }), null);
  assert.equal(deckFor({ candidates: thattanchavady.candidates.slice(0, 1) }), null);
  assert.equal(resolveDeck(["ballot", "bye-elections-october-2026", "puducherry", "nowhere"]), null);
  assert.equal(resolveDeck(["ballot", "puducherry-assembly-2026", "puducherry", "thattanchavady"]), null);
  assert.equal(resolveDeck(["ballot", "bye-elections-october-2026", "puducherry"]), null);
});

test("the ballot deck is gone from two days before the poll until the poll day is over", () => {
  const deckOn = (today: string, election = byeElection, seat = thattanchavady) => Boolean(ballotDeck(election, candidateLists, seat, today));
  assert.deepEqual(["2026-10-03", "2026-10-04", "2026-10-05", "2026-10-06", "2026-10-07"].map((today) => deckOn(today)), [true, false, false, false, true]);
  // With several poll days a seat follows its own, or all of them when its own is not known.
  const phased = { ...byeElection, polls: [{ date: "2027-02-10", covers: "Phase 1, 20 seats" }, { date: "2027-03-01", covers: "Phase 2, 20 seats" }] };
  assert.deepEqual(sharingPause(phased, { phase: 2 }), { from: "2027-02-27", until: "2027-03-01" });
  assert.deepEqual(sharingPause(phased, {}), { from: "2027-02-08", until: "2027-03-01" });
  assert.ok(deckOn("2027-02-10", phased, { ...thattanchavady, phase: 2 }));
  assert.ok(!deckOn("2027-02-20", phased));
  assert.equal(sharingPause({ polls: [] }, {}), undefined);
});

test("a ballot deck says which of two seats with one name it is about", () => {
  const twin = { ...thattanchavady, number: 181, slug: "181-thattanchavady" };
  const deck = ballotDeck(byeElection, { ...candidateLists, seats: [...candidateLists.seats, twin] }, twin, "2026-10-01")!;
  assert.equal(deck.key, "ballot/bye-elections-october-2026/puducherry/181-thattanchavady");
  assert.equal(deck.title, "On the ballot: Thattanchavady (assembly seat 181)");
  assert.match(deck.caption.hi, /^Thattanchavady \(assembly seat 181\), Puducherry/);
});

test("a long one-word seat name is set smaller so it stays in the frame", () => {
  assert.equal(coverSize("Jaipur", 150, 912), 150);
  assert.equal(coverSize("Uttar Pradesh votes in 2027", 104, 912), 104);
  // Archivo at 75% width: capitals such as M and W are the widest, at 0.8 of the size.
  assert.equal(textWidth("MW"), 1.6);
  const size = coverSize("THATTANCHAVADY", 150, 912);
  assert.ok(size < 150 && size * textWidth("THATTANCHAVADY") <= 912);
  // A title that has to fit two lines is set smaller than the same title on three.
  const [two, three] = [2, 3].map((lines) => titleSize("DADAR & NAGAR HAVELI", 290, 800, lines));
  assert.ok(two < three && three < 290);
});

test("a share page never links to a deck that does not exist", () => {
  const labels = (key: string) => relatedLinks({ key }).map((link) => link.label);
  // Two seats in Goa and Manipur: no closest fights. No vote in Surat: no quiz.
  for (const key of ["seat/lok-sabha-2024/goa/north-goa", "seat/lok-sabha-2024/manipur/inner-manipur"]) {
    assert.ok(resolveDeck(key.split("/")), key);
    assert.deepEqual(labels(key), ["Make it a quiz", "First-time voter guide", "What does an MP do?"]);
  }
  assert.deepEqual(labels("seat/lok-sabha-2024/gujarat/surat"), ["Closest fights in this state", "First-time voter guide", "What does an MP do?"]);
  assert.ok(labels("seat/lok-sabha-2024/rajasthan/jaipur").includes("Closest fights in this state"));

  // One seat from every state in every election is enough: the closest-fights link depends only on the state.
  for (const id of RESULT_ELECTIONS) {
    const byState = new Map(loadResults(id)?.seats.map((seat) => [seat.stateSlug, seat]));
    for (const seat of byState.values()) {
      for (const template of ["seat", "quiz"]) {
        for (const { href } of relatedLinks({ key: `${template}/${id}/${seat.stateSlug}/${seat.slug}` })) {
          if (href.startsWith("/share/")) assert.ok(resolveDeck(href.split("/").slice(2)), `${id} ${seat.name}: ${href}`);
        }
      }
    }
  }
});
