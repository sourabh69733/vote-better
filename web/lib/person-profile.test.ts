import assert from "node:assert/strict";
import test from "node:test";

import { checkedProfileModel, sansadProfileModel } from "./person-profile";
import type { PublicMp } from "./public-mps";
import { getPersonProfile } from "./verified-profile";

// Invented records: no figures here come from the local export. Every local file is hidden, so the
// results do not depend on what is on this machine.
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

test("a hand-checked MP's profile is built from their checked records", () => {
  const model = checkedProfileModel(getPersonProfile("manju-sharma")!);
  assert.equal(model.name, "Manju Sharma");
  assert.deepEqual(model.stats.map((stat) => stat.id), ["share", "assets", "cases", "questions"]);
  assert.equal(model.work?.questions?.total, 137);
  assert.equal(model.work?.attendance, undefined);
  assert.deepEqual(model.coming, []);
});

test("a Sansad MP's profile links their 2024 win and says what is not collected", async () => {
  const model = await sansadProfileModel(mp(900001, "Shri Om Birla", "Kota", "Rajasthan"));
  assert.equal(model.name, "Om Birla");
  assert.equal(model.contest?.candidate?.rank, 1);
  assert.equal(model.stats.find((stat) => stat.id === "terms")?.value, "2");
  assert.equal(model.work?.positions?.length, 3);
  assert.match(model.timeline[0].text, /^Won Kota with/);
  assert.equal(model.money, undefined);
  assert.deepEqual(model.coming, ["declared assets", "declared cases", "attendance, questions and debates"]);
});

test("a by-election MP is not given the 2024 winner's votes", async () => {
  const model = await sansadProfileModel(mp(5836, "Smt. Priyanka Gandhi Vadra", "Wayanad", "Kerala"));
  assert.equal(model.contest?.candidate, undefined);
  assert.match(model.contest?.note ?? "", /this is the 2024 general election/);
  assert.ok(!model.stats.some((stat) => stat.id === "share" || stat.id === "votes"));
});
