import assert from "node:assert/strict";
import test from "node:test";
import { getPersonByMemberId, getPersonProfile, listPersonSlugs } from "./verified-profile";

test("person profiles resolve by slug without route-specific names", () => {
  assert.equal(listPersonSlugs().length, 14);
  assert.equal(getPersonProfile("manju-sharma")?.name, "Manju Sharma");
  assert.equal(getPersonProfile("rao-rajendra-singh")?.candidacies[0].votes, 617877);
  assert.equal(getPersonProfile("unknown-person"), null);
});

test("every published Jaipur result has a sourced candidate profile", async () => {
  const { jaipurPublication } = await import("./publication");
  for (const row of jaipurPublication.dataset.candidacies) {
    const profile = getPersonProfile(row.personId);
    assert.ok(profile, row.name);
    assert.equal(profile.name.toLowerCase(), row.name.toLowerCase());
    assert.equal(profile.candidacies[0].votes, row.votes);
    assert.equal(profile.candidacies[0].resultDate, "2024-06-04");
    assert.ok(profile.sources.some((source) => source.url === row.sourceUrl));
  }
});

test("affidavit summaries keep filing-time details and their individual sources", () => {
  const manju = getPersonProfile("manju-sharma");
  assert.ok(manju);
  assert.deepEqual(manju.disclosures[0], {
    election: "Jaipur Lok Sabha, 2024",
    ageAtFiling: 64,
    education: "Post Graduate",
    declaredCases: 0,
    declaredAssetsRupees: 23661843,
    declaredLiabilitiesRupees: 4169859,
    sourceId: "adr-jaipur-2024-417",
  });
  assert.equal(manju.sources.find((item) => item.id === manju.disclosures[0].sourceId)?.url,
    "https://www.myneta.info/LokSabha2024/candidate.php?candidate_id=417");
  const pradeep = getPersonProfile("jaipur-lok-sabha-2024-candidate-row-07");
  assert.equal(pradeep?.disclosures[0]?.ageAtFiling, 29);
  assert.equal(pradeep?.disclosures[0]?.education, undefined);
  assert.match(pradeep?.sources.find((item) => item.id === pradeep.disclosures[0].sourceId)?.url ?? "", /^https:\/\/affidavit\.eci\.gov\.in\/show-profile\//);
});

test("office status keeps its own review date, separate from later profile sources", () => {
  const manju = getPersonProfile("manju-sharma");
  assert.ok(manju);
  assert.equal(manju.officeTerms[0].reviewedOn, "2026-10-02");
  assert.equal(manju.reviewedOn, "2026-10-06");
});

test("public life timeline identifies the party at each sourced event without inferring a switch", () => {
  const manju = getPersonProfile("manju-sharma");
  assert.ok(manju);
  assert.deepEqual(manju.timeline.filter((event) => event.kind === "election").map(({ date, party }) => ({ date, party })), [
    { date: "2024-06-04", party: "Bharatiya Janata Party" },
    { date: "2008", party: "Bharatiya Janata Party" },
  ]);
  assert.equal(manju.timeline[0].sourceId, "jaipur-election-2024");
  const pratap = getPersonProfile("jaipur-lok-sabha-2024-candidate-row-01");
  assert.deepEqual(pratap?.timeline.map(({ kind, party }) => ({ kind, party })), [
    { kind: "election", party: "Indian National Congress" },
    { kind: "career", party: undefined },
    { kind: "career", party: "Indian National Congress" },
  ]);
});

test("official public profile is shown only when attached to a verified office", () => {
  const manju = getPersonProfile("manju-sharma");
  assert.deepEqual(manju?.publicProfiles, [{ sourceId: "manju-member", label: "Official profile" }]);
  const pratap = getPersonProfile("jaipur-lok-sabha-2024-candidate-row-01");
  assert.deepEqual(pratap?.publicProfiles, []);
});

test("education and occupation retain the source and filing context", () => {
  const manju = getPersonProfile("manju-sharma");
  assert.equal(manju?.background?.educationDetail, "M.A., Rajasthan University, 1983");
  assert.equal(manju?.background?.workDescription, "Jewellery business");
  assert.equal(manju?.background?.context, "2024 election affidavit");
  assert.equal(manju?.background?.sourceId, "adr-jaipur-2024-417");
  const rao = getPersonProfile("rao-rajendra-singh");
  assert.equal(rao?.background?.educationDetail, "Honours in Public Administration, Rajasthan University");
  assert.equal(rao?.background?.workDescription, "Agriculturist");
  assert.equal(rao?.background?.sourceId, "rao-member");
  assert.equal(getPersonProfile("jaipur-lok-sabha-2024-candidate-row-07")?.background, null);
});

test("reviewed career milestones can show earlier public roles without claiming party changes", () => {
  const rao = getPersonProfile("rao-rajendra-singh");
  assert.ok(rao?.career.some((event) => event.title === "Member, Rajasthan Legislative Assembly" && event.period === "2003-2018"));
  const pratap = getPersonProfile("jaipur-lok-sabha-2024-candidate-row-01");
  assert.ok(pratap?.career.some((event) => event.title === "Elected MLA, Civil Lines" && event.period === "2018"));
  assert.ok(pratap?.career.every((event) => pratap.sources.some((source) => source.id === event.sourceId)));
});

test("Manju's dated life record excludes uncorroborated party claims", () => {
  const profile = getPersonProfile("manju-sharma");
  assert.ok(profile);
  assert.deepEqual(profile.timeline.toReversed().map(({ date, kind }) => ({ date, kind })), [
    { date: "1983", kind: "education" },
    { date: "2004", kind: "education" },
    { date: "2008", kind: "election" },
    { date: "By March 2024", kind: "party" },
    { date: "2024", kind: "work" },
    { date: "2024-06-04", kind: "election" },
  ]);
  assert.ok(profile.timeline.every((event) => profile.sources.some((source) => source.id === event.sourceId)));
  assert.ok(!profile.sources.some((source) => source.url === "https://manjusharma.in/about-us/"));
});

test("a Sansad member finds their hand-checked person by member ID, as cited in their own source", () => {
  for (const slug of ["manju-sharma", "rao-rajendra-singh"]) {
    const profile = getPersonProfile(slug)!;
    assert.ok(profile.sansadMemberId);
    assert.equal(getPersonByMemberId(profile.sansadMemberId)?.slug, slug);
    assert.ok(profile.sources.some((source) => source.url.includes(`/members/biography/${profile.sansadMemberId}?`)), slug);
  }
  assert.equal(getPersonByMemberId(999999), null);
  // Losing candidates have no member ID, so no Sansad record can attach to them.
  assert.equal(getPersonProfile("jaipur-lok-sabha-2024-candidate-row-01")?.sansadMemberId, undefined);
});
