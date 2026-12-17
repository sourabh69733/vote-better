import type { ChipSource } from "@/components/profile/SourceChip";
import { adrMoney, findAdrWinner, readAdrWinners } from "./adr-winners";
import { sortableMpName } from "./mp-directory";
import { getMpFunds } from "./mp-funds";
import { getSeatFunds } from "./mp-funds-local";
import { findCandidacy2024, linkMpToSeat } from "./mp-seat-link";
import { NO_QUESTIONS_NOTE, WORK_NOTE, joinList, missingNote, mpWorkRecords } from "./mp-work";
import { eciChip, moneyStats, partyOf, resultStats, type ProfileModel, type ProfileMoney } from "./profile-model";
import { publicMpFact, type PublicMp, type PublicMpFact } from "./public-mps";
import { getJaipurVoteTraceId } from "./publication";
import { formatShort, requireResults, seatHref, summaryOf } from "./results";
import { sourceLabel } from "./source-label";
import { formatTermDuration } from "./term-duration";
import { getProfileSource, type PersonProfile } from "./verified-profile";

// Dates in records may be a full day, a timestamp, or just a year or phrase, which stays as written.
const day = (value: string) => /^\d{4}-\d{2}-\d{2}/.test(value)
  ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  : value;
const kindLabel = { career: "Public role", education: "Education", party: "Party role", work: "Work", election: "Election" } as const;

function chip(profile: PersonProfile, sourceId: string): ChipSource {
  const source = getProfileSource(profile, sourceId);
  return { label: sourceLabel(source.url, source.title), title: source.title, url: source.url, checkedOn: day(source.checkedOn) };
}

type Position = { title: string; period?: string };

function ageOn(birthDate: string, today = new Date()) {
  const [year, month, date] = birthDate.split("-").map(Number);
  const passed = today.getUTCMonth() + 1 > month || (today.getUTCMonth() + 1 === month && today.getUTCDate() >= date);
  return today.getUTCFullYear() - year - (passed ? 0 : 1);
}

// Elections, terms and offices tell the story. Committee seats belong under Work.
const milestone = /elected|^member, (lok|rajya) sabha|minister|speaker|chairperson|leader|member, .*legislative (assembly|council)/i;
const lokSabhaTerm = /^(re-)?elected to \d+(st|nd|rd|th) lok sabha/i;

const text = (fact: PublicMpFact | undefined) => (fact && typeof fact.value === "string" ? fact.value : undefined);

function sansad(profile: PublicMp, fact: PublicMpFact | undefined): ChipSource | undefined {
  return fact && {
    label: "Sansad", title: "Digital Sansad member record", url: `https://sansad.in/ls/members/biography/${profile.memberId}`,
    locator: fact.source.locator.replace(/^member\[mpsno=\d+\]\./, "field "), checkedOn: day(profile.sourceCheckedAt),
  };
}

const unique = (sources: ProfileModel["sources"]) =>
  [...new Map(sources.map((source) => [`${source.title} ${source.url}`, source])).values()];

// One profile for a person, from their hand-checked records, their Digital Sansad record, or both.
// The Sansad record comes from a local export and carries every other local-only source with it: without
// `mp`, nothing here reads a local file, so the page shows only what is public.
// Which source wins for each section is set in docs/architecture/one-mp-profile.md.
export async function personProfileModel({ person, mp }: { person?: PersonProfile | null; mp?: PublicMp }): Promise<ProfileModel> {
  const data = requireResults("lok-sabha-2024");
  const partyName = (code: string) => data.parties[code]?.name ?? code;

  // Hand-checked records.
  const office = person?.officeTerms.find((term) => !term.endedOn);
  const election = person?.candidacies[0];
  const electionYear = election?.election.match(/\d{4}/)?.[0];
  const row = person ? findCandidacy2024(person.name, election?.election) : undefined;
  const background = person?.background;
  const voteTrace = person ? getJaipurVoteTraceId(person.slug) : null;

  // Digital Sansad record.
  const birth = mp && publicMpFact(mp, "person.birthDate");
  const profession = mp && text(publicMpFact(mp, "person.profession"));
  const education = mp && text(publicMpFact(mp, "person.educationStatement"))?.replace(/^[\s;,.]+|[\s;,]+$/g, "");
  const positionsFact = mp && publicMpFact(mp, "office.positionsHeld");
  const positions = (Array.isArray(positionsFact?.value) ? positionsFact.value : []) as Position[];
  const terms = positions.filter((position) => lokSabhaTerm.test(position.title)).length;
  const link = mp ? linkMpToSeat(mp) : undefined;
  const linked = link && link.status !== "unlinked" ? link : undefined;
  const byElection = linked?.status === "by-election" ? linked.note : undefined;

  // The 2024 contest.
  const seat = row?.seat ?? linked?.seat;
  const candidate = row?.candidate ?? (linked?.status === "won-2024" ? linked.candidate : null) ?? undefined;
  const eci = candidate ? eciChip(data, candidate, day(candidate.reviewedAt)) : undefined;
  const result = seat && candidate ? summaryOf(seat, candidate, partyName) : "";

  // Name, party and office: hand-checked, then Sansad.
  const name = person?.name ?? (mp ? sortableMpName(mp.name) : "");
  const checkedParty = office?.party ?? election?.party ?? (row ? partyName(row.candidate.party) : undefined);
  const place = office ? `${office.constituency}, ${office.state}` : mp ? `${mp.constituency}, ${mp.state}` : row ? `${row.seat.name}, ${row.seat.state}` : "";
  const sittingLine = byElection ?? (result || (linked?.seat.unopposed ? "Elected unopposed in 2024." : ""));
  const headline = office
    ? `Sitting MP for ${place}, ${formatTermDuration(office.startedOn, office.reviewedOn)} into the term as of ${day(office.reviewedOn)}. ${result}`.trim()
    : mp ? `Sitting MP for ${place}. ${sittingLine}`.trim()
    : result || "A hand-checked public profile. Only checked records are shown.";

  // Declared money and cases: the hand-checked affidavit, or else ADR. One card, one source.
  const disclosure = person?.disclosures[0];
  const checkedMoney: ProfileMoney | undefined = person && disclosure &&
    [disclosure.declaredAssetsRupees, disclosure.declaredLiabilitiesRupees, disclosure.declaredCases, disclosure.education, disclosure.ageAtFiling].some((value) => value !== undefined) ? {
      election: disclosure.election.match(/\d{4}/)?.[0] ?? disclosure.election,
      assets: disclosure.declaredAssetsRupees, liabilities: disclosure.declaredLiabilitiesRupees,
      cases: disclosure.declaredCases, education: disclosure.education, age: disclosure.ageAtFiling,
      source: chip(person, disclosure.sourceId),
    } : undefined;
  const adr = mp && !checkedMoney ? await readAdrWinners() : null;
  const declared = mp && adr ? findAdrWinner(adr.winners, mp) : undefined;
  const adrFigures = adr && declared ? adrMoney(declared, day(adr.checkedOn)) : undefined;
  const money = checkedMoney ?? adrFigures?.money;
  const moneyGaps = checkedMoney ? [] : [...(money?.assets === undefined ? ["assets"] : []), ...(money?.cases === undefined ? ["cases"] : [])];

  // Work in Parliament, then fund works: the published file, or else the local archive.
  const record = mpWorkRecords({ memberId: mp?.memberId, slug: person?.slug }, day);
  const questions = record.work.questions;
  const funds = (person ? getMpFunds(person.slug) : null) ??
    (mp && linked ? getSeatFunds(linked.seat, { names: [mp.name], winner2024: linked.status === "won-2024" }) : null) ?? undefined;

  // Hand-checked events, or else Sansad's. Joining them would show the same event twice.
  const checkedTimeline: ProfileModel["timeline"] = person ? [...person.timeline].sort((a, b) => b.sortOn.localeCompare(a.sortOn)).map((event) => ({
    when: `${day(event.date)} · ${kindLabel[event.kind]}`,
    text: event.party ? `${event.title} (${event.party})` : event.title,
    source: chip(person, event.sourceId), strong: event.kind === "election",
  })) : [];
  const won = candidate?.rank === 1 ? candidate : undefined;
  const sansadTimeline: ProfileModel["timeline"] = mp ? [
    ...(won && eci && seat ? [{ when: "2024 · Lok Sabha election", text: `Won ${seat.name} with ${formatShort(won.votes)} votes (${won.shareOfValidVotes.toFixed(1)}%).`, source: eci, strong: true }] : []),
    ...positions
      .filter((position) => milestone.test(position.title) && !(won && /^elected to 18th lok sabha$/i.test(position.title)))
      .map((position) => ({ when: position.period ?? "Date not stated", text: position.title, source: sansad(mp, positionsFact), strong: /lok sabha/i.test(position.title) })),
  ] : [];

  return {
    name, ...(mp ? { officialName: mp.name } : {}),
    party: partyOf(office?.party ?? mp?.party ?? checkedParty, candidate?.party, candidate?.partySymbol),
    role: office || mp ? { label: "Sitting MP", tone: "sitting" }
      : election?.status === "elected" ? { label: `Won ${electionYear ?? ""}`.trim(), tone: "won" }
      : row ? { label: `Lost · ${row.candidate.rank} of ${row.seat.candidates.length}`, tone: "lost" }
      : { label: election?.status === "contesting" ? "Contesting" : "Candidate", tone: "candidate" },
    kicker: office || mp ? "Member of Parliament · 18th Lok Sabha" : `Lok Sabha ${electionYear ?? ""} candidate`.replace("  ", " "),
    place,
    headline,
    // The MP list needs the Sansad export, so link to it only when there is one.
    breadcrumb: [mp ? { label: "All MPs", href: "/mps" } : { label: "All seats", href: "/seats" }, ...(seat ? [{ label: seat.name, href: seatHref(seat) }] : [])],
    ...(seat ? { contest: { seat, candidate, ...(byElection ? { note: `${byElection} By-election results are not collected yet; this is the 2024 general election.` } : {}) } } : {}),
    stats: [
      ...(seat && candidate && eci ? resultStats(seat, candidate, eci).filter((stat) => stat.id === "share") : []),
      ...moneyStats(money),
      ...(questions ? [{ id: "questions", label: "Questions asked", value: String(questions.total), note: questions.bySession.length > 1 ? `Sessions ${questions.bySession[0].label.replace("Session ", "")}-${questions.bySession.at(-1)!.label.replace("Session ", "")}` : questions.bySession[0].label }] : []),
      ...(mp && terms ? [{ id: "terms", label: "Lok Sabha terms", value: String(terms), note: terms > 1 ? "including this one" : "first term", source: sansad(mp, positionsFact) }] : []),
      ...(mp && text(birth) ? [{ id: "age", label: "Age", value: String(ageOn(text(birth)!)), note: `Born ${day(text(birth)!)}`, source: sansad(mp, birth) }]
        : !questions && money?.age !== undefined ? [{ id: "age", label: "Age at filing", value: String(money.age), source: money.source }] : []),
    ],
    work: office || positions.length || record.found ? {
      ...record.work,
      ...(positions.length ? { positions } : {}),
      ...(person ? {
        offices: person.officeTerms.map((term) => ({
          title: term.title, current: !term.endedOn, source: chip(person, term.statusSourceId),
          detail: `${term.constituency} · ${term.party} · ${day(term.startedOn)} to ${term.endedOn ? day(term.endedOn) : "present"}, checked ${day(term.reviewedOn)}`,
        })),
      } : {}),
      note: mp && record.noQuestions ? NO_QUESTIONS_NOTE : mp && record.missing.length ? missingNote(record.missing) : WORK_NOTE,
    } : undefined,
    ...(funds ? { funds } : {}),
    ...(money ? { money } : {}),
    ...(checkedTimeline.length ? {
      timeline: checkedTimeline,
      timelineNote: "Selected dated records, not a continuous employment history. A gap means we have not found a dated source, not that nothing happened.",
    } : { timeline: sansadTimeline, timelineNote: "From the positions Digital Sansad lists for this member." }),
    facts: [
      ...(checkedParty ? [[office ? `Current party · checked ${day(office.reviewedOn)}` : `Party at ${electionYear ?? "recorded"} election`, checkedParty] as [string, string]] : []),
      ...(background?.educationDetail ? [["Education", background.educationDetail] as [string, string]] : []),
      ...(background?.workDescription ? [["Work", background.workDescription] as [string, string]] : []),
      ...(election?.votes !== undefined ? [["Votes in the official return", election.votes.toLocaleString("en-IN")] as [string, string]] : []),
      ...(mp ? [["Name in Sansad record", mp.name] as [string, string]] : []),
      ...(profession && !background?.workDescription ? [["Profession", profession] as [string, string]] : []),
      ...(education && !background?.educationDetail ? [["Education", education] as [string, string]] : []),
    ],
    links: [
      ...(person ? person.publicProfiles.map((item) => ({ label: item.label, url: getProfileSource(person, item.sourceId).url })) : []),
      ...(mp ? mp.facts.filter((fact) => fact.predicate === "person.socialProfile" && typeof fact.value === "string")
        .map((fact) => ({ label: new URL(fact.value as string).hostname.replace(/^www\./, ""), url: fact.value as string })) : []),
    ],
    related: voteTrace ? [{ label: "See how the vote total was checked against the official return", href: `/facts/${voteTrace}` }] : [],
    sources: unique([
      ...(person ? person.sources.map((source) => ({ title: source.title, url: source.url, checkedOn: day(source.checkedOn) })) : []),
      ...(mp ? [
        { title: "Lok Sabha member list, Digital Sansad", url: `https://sansad.in/ls/members/biography/${mp.memberId}`, checkedOn: day(mp.rosterSource.capturedAt) },
        { title: "Member biography fields, Digital Sansad", url: `https://sansad.in/ls/members/biography/${mp.memberId}`, checkedOn: day(mp.sourceCheckedAt) },
        ...record.sources,
        ...(funds ? [{ title: funds.source.title, url: funds.source.url, checkedOn: day(funds.collectedOn) }] : []),
      ] : []),
      ...(adrFigures ? [
        { title: adrFigures.source.title, url: adrFigures.source.url, checkedOn: adrFigures.source.checkedOn },
        { title: "Candidate affidavit portal, Election Commission of India", url: "https://affidavit.eci.gov.in/", checkedOn: adrFigures.source.checkedOn },
      ] : []),
    ]),
    coming: [
      ...(moneyGaps.length ? [`declared ${joinList(moneyGaps)}`] : []),
      ...(mp && record.missing.length ? [joinList(record.missing)] : []),
    ],
  };
}
