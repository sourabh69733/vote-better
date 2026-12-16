import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import ElectionPage from "../app/elections/[id]/page";
import { loadNominations, type Nominations } from "./nominations";
import { loadResults } from "./results";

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
  assert.match(html, /Who won each seat in 2022/);
  assert.equal(html.match(/data-state-group/g)!.length, 26);
});

test("before any candidate list, last time's winners are open on the page", async () => {
  const html = await render("goa-assembly-2027");
  assert.doesNotMatch(html, /id="candidate-list"|group\/winners/);
  assert.match(html, /id="winner-list"/);
});
