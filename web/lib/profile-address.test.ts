import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import MpDirectory from "../app/mps/page";
import OldMpProfilePage from "../app/mps/[memberId]/page";
import PersonPage, { generateMetadata, generateStaticParams } from "../app/people/[slug]/page";
import CandidatePage from "../app/seats/[state]/[seat]/[candidate]/page";
import { mpProfileSlug } from "./profile-address";

// Invented Sansad records, supplied only to the tests that need the local export.
const hidden = "/nonexistent/hidden.json";
for (const name of ["VOTE_BETTER_MP_EXPORT", "VOTE_BETTER_ADR_EXPORT", "VOTE_BETTER_ADR_CANDIDATES", "VOTE_BETTER_ATTENDANCE_FILE", "SANSAD_QUESTIONS_FILE", "SANSAD_DEBATES_FILE", "MPLADS_ALL_FILE"]) {
  process.env[name] = hidden;
}
const mp = (memberId: number, name: string, constituency: string) => ({
  memberId, name, constituency, state: "Rajasthan", party: "Example Party", membershipStatus: "Sitting", sourceCheckedAt: "2026-10-08T00:00:00.000Z", facts: [],
  rosterSource: { url: "https://sansad.in/api_ls/member?page=1", contentHash: `sha256:${"a".repeat(64)}`, capturedAt: "2026-10-06T00:00:00.000Z" },
});
const file = join(mkdtempSync(join(tmpdir(), "vote-better-address-")), "mps.json");
writeFileSync(file, JSON.stringify({ schemaVersion: 1, sourceLabel: "Digital Sansad", profiles: [mp(5619, "Smt. Manju Sharma", "Jaipur"), mp(900001, "Shri Om Birla", "Kota")] }));

async function withExport(run: () => Promise<void>) {
  process.env.VOTE_BETTER_MP_EXPORT = file;
  try { await run(); } finally { process.env.VOTE_BETTER_MP_EXPORT = hidden; }
}

const person = async (slug: string) => renderToStaticMarkup(await PersonPage({ params: Promise.resolve({ slug }) }));
const oldMp = (memberId: string) => OldMpProfilePage({ params: Promise.resolve({ memberId }) });
const candidate = async (seat: string, slug: string) => renderToStaticMarkup(await CandidatePage({ params: Promise.resolve({ state: "rajasthan", seat, candidate: slug }) }));
const ends = (digest: RegExp) => (error: { digest?: string }) => digest.test(error.digest ?? "");
const missing = ends(/;404$/);
const goesTo = (path: string, status: number) => ends(new RegExp(`^NEXT_REDIRECT;[a-z]+;${path};${status};`));

test("a slug is the checked one, or the name and member ID", () => {
  assert.equal(mpProfileSlug({ memberId: 5619, name: "Smt. Manju Sharma" }), "manju-sharma");
  assert.equal(mpProfileSlug({ memberId: 900001, name: "Shri Om Birla" }), "om-birla-900001");
  assert.equal(mpProfileSlug({ memberId: 900002, name: "Dr. A. B.  D'Souza (Example)" }), "a-b-d-souza-example-900002");
});

test("with the export, every MP has one page and a wrong name part goes to it", () => withExport(async () => {
  assert.match(await person("om-birla-900001"), /Sitting MP for Kota, Rajasthan/);
  assert.match(await person("manju-sharma"), /Name in Sansad record/);
  await assert.rejects(person("someone-else-900001"), goesTo("/people/om-birla-900001", 307));
  await assert.rejects(person("900001"), goesTo("/people/om-birla-900001", 307));
  await assert.rejects(person("manju-sharma-5619"), goesTo("/people/manju-sharma", 307));
  await assert.rejects(person("om-birla-999999"), missing);
  await assert.rejects(person("om-birla"), missing);
  assert.equal((await generateMetadata({ params: Promise.resolve({ slug: "om-birla-900001" }) })).title, "Om Birla, MP for Kota | Vote Better");
}));

test("old /mps links go to the one profile, and an unknown member is a 404", () => withExport(async () => {
  await assert.rejects(oldMp("5619"), goesTo("/people/manju-sharma", 308));
  await assert.rejects(oldMp("900001"), goesTo("/people/om-birla-900001", 308));
  await assert.rejects(oldMp("999999"), missing);
  await assert.rejects(oldMp("om-birla"), missing);
}));

test("the MP list and candidate pages link to the one profile", () => withExport(async () => {
  const pages = [
    renderToStaticMarkup(await MpDirectory({ searchParams: Promise.resolve({}) })),
    await candidate("jaipur", "manju-sharma"), await candidate("kota", "om-birla"), await person("manju-sharma"), await person("om-birla-900001"),
  ];
  for (const html of pages) assert.doesNotMatch(html, /href="\/mps\/\d/);
  const profiles = (html: string) => [...new Set([...html.matchAll(/href="(\/people\/[^"#]+)/g)].map((match) => match[1]))];
  assert.deepEqual(pages.map(profiles), [["/people/manju-sharma", "/people/om-birla-900001"], ["/people/manju-sharma"], ["/people/om-birla-900001"], [], []]);
}));

test("without the export, only hand-checked people have a page", async () => {
  await assert.rejects(person("om-birla-900001"), missing);
  await assert.rejects(person("manju-sharma-5619"), missing);
  await assert.rejects(oldMp("5619"), missing);
  await assert.rejects(MpDirectory({ searchParams: Promise.resolve({}) }), missing);
  assert.doesNotMatch(await person("manju-sharma"), /Name in Sansad record|Attendance register|href="\/mps/);
  assert.doesNotMatch(await candidate("kota", "om-birla"), /href="\/people\//);
  assert.match(await person("jaipur-lok-sabha-2024-candidate-row-01"), /Lost · 2 of 13/);
});

test("no local-only MP is listed for building ahead of time", () => withExport(async () => {
  assert.ok(!generateStaticParams().some(({ slug }) => slug.endsWith("-900001")));
}));
