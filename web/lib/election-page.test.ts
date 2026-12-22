import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import ElectionPage from "../app/elections/[id]/page";
import { loadNominations, type Nominations } from "./nominations";
import { loadResults, marginsInState, RESULT_ELECTIONS, statesOf } from "./results";
import { resolveDeck } from "./share/decks";

const render = async (id: string) => renderToStaticMarkup(await ElectionPage({ params: Promise.resolve({ id }) }));

// A made-up candidate list for all of Punjab: the bye-election's candidates under every 2022 seat.
const template = loadNominations("bye-elections-october-2026")!;
const listed = template.seats.find((seat) => seat.kind === "assembly")!;
const punjab: Nominations = {
  ...template, electionId: "punjab-assembly-2027",
  seats: loadResults("punjab-assembly-2022")!.seats.map((seat) => ({
    ...listed, state: seat.state, stateSlug: seat.stateSlug, number: seat.number!, name: seat.name, slug: seat.slug.replace(/^\d+-/, ""),
  })),
};
Object.assign(punjab.seats[0], { unreadSince: "2027-01-20" });
// Records are read from the working folder, so the page runs in one that has the real results and this list.
const folder = mkdtempSync(join(tmpdir(), "election-page-"));
mkdirSync(join(folder, "records", "imported", "nominations"), { recursive: true });
symlinkSync(join(process.cwd(), "records", "generated"), join(folder, "records", "generated"));
writeFileSync(join(folder, "records", "imported", "nominations", "punjab-assembly-2027.json"), JSON.stringify(punjab));
process.chdir(folder);
// A day before the 2027 polls, whenever this runs.
mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-16T06:00:00Z") });

test("a state with candidate lists is searchable by area and still shows last time's winners", async () => {
  const html = await render("punjab-assembly-2027");
  const candidates = html.slice(html.indexOf('id="candidate-list"'), html.indexOf('id="winners-heading"'));
  assert.equal(candidates.match(/data-state-group/g)!.length, 13);
  assert.equal(candidates.match(/data-search=/g)!.length, 117);
  assert.match(candidates, /May be out of date, not re-read since 20 Jan 2027/);
  assert.match(html, /could not be read for 1 seat, marked below/);
  assert.ok(html.indexOf("Last time") < html.indexOf('id="candidate-list"'));
  assert.match(html, /All \d+ seats, as they voted in 2022/);
  const winners = html.slice(html.indexOf('id="winner-list"'));
  assert.equal(winners.match(/data-slug=/g)!.length, 117);
  assert.match(html, /group\/winners/);
});

test("before any candidate list, last time's winners are open on the page", async () => {
  const html = await render("goa-assembly-2027");
  assert.doesNotMatch(html, /id="candidate-list"|group\/winners/);
  assert.match(html, /id="winner-list"/);
});

test("a state's keys are a plain link for every seat, and say what the figures are", async () => {
  const html = await render("goa-assembly-2027");
  assert.match(html, /<h1[^>]*>Goa votes in 2027<\/h1><p[^>]*>Legislative Assembly of Goa<\/p>/);
  assert.match(html, /All 40 seats, as they voted in 2022/);
  assert.match(html, /Dates not announced yet\./);
  assert.doesNotMatch(html, /Schedule not announced yet/);
  assert.equal(html.match(/data-slug=/g)!.length, 40);
  for (const seat of loadResults("goa-assembly-2022")!.seats) assert.ok(html.includes(`href="/elections/goa-assembly-2022/goa/${seat.slug}"`), seat.name);
  assert.match(html, /In <b>34 of 40 seats<\/b>, more people on the voter list didn/);
  assert.match(html, /All figures: <a href="https:/);
  // Ponda voted again in a bye-election, so its 2022 winner may not be its MLA.
  assert.match(html, /Ponda<\/span>[\s\S]*?Voted again, May 2026/);
  // Without JavaScript the keys still show who won; only the controls are hidden.
  assert.match(html, /<noscript><style>\.b-needs-js/);
  // A party is shown by the name a voter knows, never by a bare ECI code.
  assert.doesNotMatch(html, />(AAAP|RVLTGONP|MAG)</);
  assert.match(html, /<dt>RGP<\/dt><dd>Revolutionary Goans Party<\/dd>/);
});

test("a result already on the site has keys too, and Uttar Pradesh keeps its list", async () => {
  const goa = await render("goa-assembly-2022");
  assert.match(goa, /<h1[^>]*>Goa voted in 2022<\/h1>/);
  assert.equal(goa.match(/data-slug=/g)!.length, 40);
  assert.match(goa, /\/share\/closest\/goa-assembly-2022\/goa/);
  const up = await render("uttar-pradesh-assembly-2027");
  assert.doesNotMatch(up, /data-slug=/);
  assert.equal(up.match(/data-state-group/g)!.length, 80);
});

test("every election links to the closest fights only in states that have that deck", async () => {
  for (const id of RESULT_ELECTIONS) {
    const results = loadResults(id);
    if (!results) continue;
    const links = [...(await render(id)).matchAll(/href="\/share\/(closest\/[^"]+)"/g)].map((match) => match[1]);
    for (const link of links) assert.ok(resolveDeck(link.split("/")), link);
    const enough = statesOf(results).filter((state) => marginsInState(results, state.stateSlug).length >= 3);
    assert.equal(links.length, enough.length, id);
  }
});
