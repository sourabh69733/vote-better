import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { personProfileModel } from "./person-profile";
import type { PublicMp } from "./public-mps";
import { getPersonProfile } from "./verified-profile";

// Invented records: no figures here come from the local files. Every local file starts hidden, so the
// results do not depend on what is on this machine, and tests add the ones they need with supply().
for (const name of ["VOTE_BETTER_MP_EXPORT", "VOTE_BETTER_ADR_EXPORT", "VOTE_BETTER_ATTENDANCE_FILE", "SANSAD_QUESTIONS_FILE", "SANSAD_DEBATES_FILE", "MPLADS_ALL_FILE"]) {
  process.env[name] = "/nonexistent/hidden.json";
}

const source = { url: "https://sansad.in/api_ls/member/1?locale=en", contentHash: `sha256:${"a".repeat(64)}`, capturedAt: "2026-10-07T00:00:00.000Z" };
const mp = (memberId: number, name: string, constituency: string, state: string): PublicMp => ({
  memberId, name, constituency, state, party: "Example Party", membershipStatus: "Sitting", sourceCheckedAt: "2026-10-08T00:00:00.000Z",
  rosterSource: { ...source, url: "https://sansad.in/api_ls/member?page=1" },
  facts: [
    { predicate: "person.birthDate", value: "1970-01-01", source: { ...source, locator: `member[mpsno=${memberId}].dateOfBirth` } },
    { predicate: "person.profession", value: "Example profession", source: { ...source, locator: `member[mpsno=${memberId}].mainProfessionName` } },
    { predicate: "office.positionsHeld", source: { ...source, locator: `member[mpsno=${memberId}].positions` }, value: [
      { title: "Member, Committee on Examples", period: "2024 onwards" },
      { title: "Elected to 18th Lok Sabha", period: "June 2024" },
      { title: "Elected to 17th Lok Sabha", period: "May 2019" },
    ] },
  ],
});

const manju = () => getPersonProfile("manju-sharma")!;
const manjuMp = mp(5619, "Smt. Manju Sharma", "Jaipur", "Rajasthan");
const birla = mp(900001, "Shri Om Birla", "Kota", "Rajasthan");

// Archives are kept once read, so each is supplied once, after the tests that need it missing.
const directory = mkdtempSync(join(tmpdir(), "vote-better-profile-"));
function supply(variable: string, value: object) {
  const file = join(directory, `${variable}.json`);
  writeFileSync(file, JSON.stringify(value));
  process.env[variable] = file;
}

const adrRow = { state: "Rajasthan", party: "EX", byElection: false, education: "Graduate", age: 50, cases: 7, assets: 1234, liabilities: 0, figuresFrom: "both", sourceUrl: "https://www.myneta.info/LokSabha2024/" };

test("a hand-checked MP without the Sansad export shows only their checked records", async () => {
  const model = await personProfileModel({ person: manju() });
  assert.equal(model.name, "Manju Sharma");
  assert.deepEqual(model.stats.map((stat) => stat.id), ["share", "assets", "cases", "questions"]);
  assert.equal(model.work?.questions?.total, 137);
  assert.equal(model.work?.debates?.total, 48);
  assert.equal(model.work?.attendance, undefined);
  assert.equal(model.work?.positions, undefined);
  assert.equal(model.officialName, undefined);
  assert.deepEqual(model.breadcrumb[0], { label: "All seats", href: "/seats" });
  assert.deepEqual(model.sources.map((item) => item.title), manju().sources.map((item) => item.title));
  assert.deepEqual(model.coming, []);
});

test("a hand-checked MP with the Sansad export keeps checked facts first and adds the rest", async () => {
  const model = await personProfileModel({ person: manju(), mp: manjuMp });
  assert.equal(model.party?.name, "Bharatiya Janata Party");
  assert.match(model.headline, /into the term as of/);
  assert.equal(model.money?.assets, 23661843);
  // Checked events only, so the 2024 win appears once.
  assert.equal(model.timeline.length, manju().timeline.length);
  assert.ok(!model.timeline.some((item) => item.source?.label === "Sansad"));
  assert.equal(model.facts.filter(([label]) => label === "Education").length, 1);
  assert.ok(!model.facts.some(([label]) => label === "Profession"));
  assert.equal(model.work?.positions?.length, 3);
  assert.equal(model.work?.offices?.length, 1);
  assert.ok(!model.related.some((item) => /^\/(people|mps)\//.test(item.href)));
});

test("each kind of Parliament record falls back to the published file on its own", async () => {
  const published = await personProfileModel({ person: manju(), mp: manjuMp });
  assert.equal(published.work?.questions?.total, 137);
  assert.equal(published.work?.debates?.total, 48);
  assert.deepEqual(published.coming, ["attendance"]);

  supply("SANSAD_QUESTIONS_FILE", { lokSabha: 18, sessions: [{ session: 9, collectedAt: "2026-12-01T00:00:00.000Z", source: "https://sansad.in/ls/questions/questions-and-answers", sourcePages: [], totalSessionQuestions: 1, members: [
    { personId: "sansad-5619", questions: [{ id: "q1", date: "2026-11-30", number: 1, type: "STARRED", subject: "Example", ministry: "EXAMPLES", listedMembers: [], sourceUrl: "https://sansad.in/q1.pdf" }] },
    { personId: "sansad-900001", questions: [] },
  ] }] });
  const local = await personProfileModel({ person: manju(), mp: manjuMp });
  assert.equal(local.work?.questions?.total, 1, "the local archive wins when it has the member");
  assert.equal(local.work?.debates?.total, 48, "debates still come from the published file");
  assert.equal((await personProfileModel({ person: manju() })).work?.questions?.total, 137, "and nothing local shows without the export");

  // An MP listed with no questions, as ministers are, is not shown as a gap.
  const none = await personProfileModel({ mp: birla });
  assert.equal(none.work?.questions, undefined);
  assert.match(none.work?.note ?? "", /Ministers and the Speaker answer questions/);
});

test("ADR figures fill in only for an MP with no hand-checked affidavit", async () => {
  supply("VOTE_BETTER_ADR_EXPORT", { schemaVersion: 1, sourceLabel: "ADR/MyNeta", checkedOn: "2026-11-02", winners: [
    { ...adrRow, constituency: "Jaipur", name: "Manju Sharma" }, { ...adrRow, constituency: "Kota", name: "Om Birla" }, { ...adrRow, constituency: "Jaipur Rural", name: "Rao Rajendra Singh" },
  ] });
  const checked = await personProfileModel({ person: manju(), mp: manjuMp });
  assert.deepEqual([checked.money?.assets, checked.money?.cases], [23661843, 0]);
  assert.ok(!checked.sources.some((item) => /ADR \/ MyNeta/.test(item.title)));
  assert.equal((await personProfileModel({ mp: birla })).money?.assets, 1234);
  const rao = getPersonProfile("rao-rajendra-singh")!;
  assert.equal((await personProfileModel({ person: rao, mp: mp(5632, "Shri Rao Rajendra Singh", "Jaipur Rural", "Rajasthan") })).money?.assets, 1234);
  assert.equal((await personProfileModel({ person: rao })).money, undefined, "and never without the export");
});

test("a Sansad-only MP's profile links their 2024 win and lists each source once", async () => {
  const model = await personProfileModel({ mp: birla });
  assert.equal(model.name, "Om Birla");
  assert.equal(model.contest?.candidate?.rank, 1);
  assert.equal(model.stats.find((stat) => stat.id === "terms")?.value, "2");
  assert.match(model.timeline[0].text, /^Won Kota with/);
  assert.ok(!model.timeline.some((item) => /18th Lok Sabha/.test(item.text)));
  const keys = model.sources.map((item) => item.title + item.url);
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(model.coming, ["attendance and debates"]);
});

test("a by-election MP is not given the 2024 winner's votes", async () => {
  const model = await personProfileModel({ mp: mp(5836, "Smt. Priyanka Gandhi Vadra", "Wayanad", "Kerala") });
  assert.equal(model.contest?.candidate, undefined);
  assert.match(model.contest?.note ?? "", /this is the 2024 general election/);
  assert.ok(!model.stats.some((stat) => stat.id === "share"));
});

test("a losing candidate gets no office, Parliament work or Sansad facts", async () => {
  const model = await personProfileModel({ person: getPersonProfile("jaipur-lok-sabha-2024-candidate-row-01") });
  assert.equal(model.role.tone, "lost");
  assert.equal(model.work, undefined);
  assert.equal(model.funds, undefined);
  assert.ok(!model.facts.some(([label]) => label === "Name in Sansad record"));
});
