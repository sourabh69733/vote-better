import type { ChipSource } from "@/components/profile/SourceChip";
import { adrMoney, findAdrWinner, readAdrWinners } from "./adr-winners";
import { sortableMpName } from "./mp-directory";
import { getMpFunds } from "./mp-funds";
import { getSeatFunds } from "./mp-funds-local";
import { findCandidacy2024, linkMpToSeat } from "./mp-seat-link";
import { NO_QUESTIONS_NOTE, WORK_NOTE, joinList, missingNote, mpWorkRecords } from "./mp-work";
import { getParliamentaryDebates } from "./parliamentary-debates";
import { getParliamentaryWork } from "./parliamentary-work";
import { debatesForProfile, eciChip, moneyStats, partyOf, questionsForProfile, resultStats, type ProfileModel, type ProfileMoney, type ProfileStat, type ProfileWork } from "./profile-model";
import { publicMpFact, type PublicMp, type PublicMpFact } from "./public-mps";
import { getJaipurVoteTraceId } from "./publication";
import { formatShort, requireResults, seatHref, summaryOf } from "./results";
import { sourceLabel } from "./source-label";
import { formatTermDuration } from "./term-duration";
import { getPersonByMemberId, getProfileSource, type PersonProfile } from "./verified-profile";

// Dates in records may be a full day, a timestamp, or just a year or phrase, which stays as written.
const day = (value: string) => /^\d{4}-\d{2}-\d{2}/.test(value)
  ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  : value;
const kindLabel = { career: "Public role", education: "Education", party: "Party role", work: "Work", election: "Election" } as const;

function chip(profile: PersonProfile, sourceId: string): ChipSource {
  const source = getProfileSource(profile, sourceId);
  return { label: sourceLabel(source.url, source.title), title: source.title, url: source.url, checkedOn: day(source.checkedOn) };
}

// The profile of a hand-checked person, from the records in this repository.
export function checkedProfileModel(profile: PersonProfile): ProfileModel {
  const data = requireResults("lok-sabha-2024");
  const partyName = (code: string) => data.parties[code]?.name ?? code;
  const office = profile.officeTerms.find((term) => !term.endedOn);
  const election = profile.candidacies[0];
  const electionYear = election?.election.match(/\d{4}/)?.[0];
  const row = findCandidacy2024(profile.name, election?.election);
  const disclosure = profile.disclosures[0];
  const background = profile.background;
  const questions = getParliamentaryWork(profile.slug);
  const debates = getParliamentaryDebates(profile.slug);
  const funds = getMpFunds(profile.slug);
  const voteTrace = getJaipurVoteTraceId(profile.slug);
  const eci = row ? eciChip(data, row.candidate, day(row.candidate.reviewedAt.slice(0, 10))) : undefined;
  const partyText = office?.party ?? election?.party ?? (row ? partyName(row.candidate.party) : undefined);
  const seatLine = office ? `${office.constituency}, ${office.state}` : row ? `${row.seat.name}, ${row.seat.state}` : "";

  const result = row ? summaryOf(row.seat, row.candidate, partyName) : "";
  const headline = office
    ? `Sitting MP for ${seatLine}, ${formatTermDuration(office.startedOn, office.reviewedOn)} into the term as of ${day(office.reviewedOn)}. ${result}`.trim()
    : result || "A hand-checked public profile. Only checked records are shown.";

  const money = disclosure ? {
    election: disclosure.election.match(/\d{4}/)?.[0] ?? disclosure.election,
    assets: disclosure.declaredAssetsRupees, liabilities: disclosure.declaredLiabilitiesRupees,
    cases: disclosure.declaredCases, education: disclosure.education, age: disclosure.ageAtFiling,
    source: chip(profile, disclosure.sourceId),
  } : undefined;
  const hasMoney = money && [money.assets, money.liabilities, money.cases, money.education, money.age].some((value) => value !== undefined);

  const work: ProfileWork | undefined = office || questions || debates ? {
    ...(questions ? {
      questions: questionsForProfile(questions, day),
    } : {}),
    ...(debates ? { debates: debatesForProfile(debates, day) } : {}),
    offices: profile.officeTerms.map((term) => ({
      title: term.title, current: !term.endedOn, source: chip(profile, term.statusSourceId),
      detail: `${term.constituency} · ${term.party} · ${day(term.startedOn)} to ${term.endedOn ? day(term.endedOn) : "present"}, checked ${day(term.reviewedOn)}`,
    })),
    note: "A question or debate record shows the MP raised a matter. It does not show that a project was delivered.",
  } : undefined;

  const stats: ProfileStat[] = [
    ...(row && eci ? resultStats(row.seat, row.candidate, eci).filter((stat) => stat.id === "share") : []),
    ...moneyStats(hasMoney ? money : undefined),
    ...(questions ? [{ id: "questions", label: "Questions asked", value: String(questions.questions.length), note: `Sessions ${questions.sessions[0].session}-${questions.sessions.at(-1)!.session}` }] : []),
    ...(!questions && money?.age !== undefined ? [{ id: "age", label: "Age at filing", value: String(money.age), source: money.source }] : []),
  ].slice(0, 4);

  return {
    name: profile.name,
    party: partyOf(partyText, row?.candidate.party, row?.candidate.partySymbol),
    role: office ? { label: "Sitting MP", tone: "sitting" }
      : election?.status === "elected" ? { label: `Won ${electionYear ?? ""}`.trim(), tone: "won" }
      : row ? { label: `Lost · ${row.candidate.rank} of ${row.seat.candidates.length}`, tone: "lost" }
      : { label: election?.status === "contesting" ? "Contesting" : "Candidate", tone: "candidate" },
    kicker: office ? "Member of Parliament · 18th Lok Sabha" : `Lok Sabha ${electionYear ?? ""} candidate`.replace("  ", " "),
    place: seatLine,
    headline,
    breadcrumb: [{ label: "All seats", href: "/seats" }, ...(row ? [{ label: row.seat.name, href: seatHref(row.seat) }] : [])],
    ...(row ? { contest: { seat: row.seat, candidate: row.candidate } } : {}),
    stats,
    work,
    ...(funds ? { funds } : {}),
    ...(hasMoney ? { money } : {}),
    timeline: [...profile.timeline].sort((a, b) => b.sortOn.localeCompare(a.sortOn)).map((event) => ({
      when: `${day(event.date)} · ${kindLabel[event.kind]}`,
      text: event.party ? `${event.title} (${event.party})` : event.title,
      source: chip(profile, event.sourceId), strong: event.kind === "election",
    })),
    timelineNote: "Selected dated records, not a continuous employment history. A gap means we have not found a dated source, not that nothing happened.",
    facts: [
      ...(partyText ? [[office ? `Current party · checked ${day(office.reviewedOn)}` : `Party at ${electionYear ?? "recorded"} election`, partyText] as [string, string]] : []),
      ...(background?.educationDetail ? [["Education", background.educationDetail] as [string, string]] : []),
      ...(background?.workDescription ? [["Work", background.workDescription] as [string, string]] : []),
      ...(election?.votes !== undefined ? [["Votes in the official return", election.votes.toLocaleString("en-IN")] as [string, string]] : []),
    ],
    links: profile.publicProfiles.map((item) => ({ label: item.label, url: getProfileSource(profile, item.sourceId).url })),
    related: voteTrace ? [{ label: "See how the vote total was checked against the official return", href: `/facts/${voteTrace}` }] : [],
    sources: profile.sources.map((source) => ({ title: source.title, url: source.url, checkedOn: day(source.checkedOn) })),
    coming: hasMoney ? [] : ["declared assets and cases"],
  };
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

// The profile of a sitting MP, from the local Digital Sansad export.
export async function sansadProfileModel(profile: PublicMp): Promise<ProfileModel> {
  const data = requireResults("lok-sabha-2024");
  const partyName = (code: string) => data.parties[code]?.name ?? code;
  const name = sortableMpName(profile.name);
  const birth = publicMpFact(profile, "person.birthDate");
  const education = publicMpFact(profile, "person.educationStatement");
  const profession = publicMpFact(profile, "person.profession");
  const positionsFact = publicMpFact(profile, "office.positionsHeld");
  const positions = (Array.isArray(positionsFact?.value) ? positionsFact.value : []) as Position[];
  const link = linkMpToSeat(profile);
  const winner = link.status === "won-2024" ? link.candidate : null;
  const seat = link.status === "unlinked" ? undefined : link.seat;
  const eci = winner ? eciChip(data, winner, day(winner.reviewedAt)) : undefined;
  const curated = getPersonByMemberId(profile.memberId);
  const seatLine = `${profile.constituency}, ${profile.state}`;
  const terms = positions.filter((position) => lokSabhaTerm.test(position.title)).length;
  const educationText = text(education)?.replace(/^[\s;,.]+|[\s;,]+$/g, "") || undefined;
  const record = mpWorkRecords(profile.memberId, day);
  // Local area fund works: the hand-checked file first, then the local all-seat archive.
  const funds = (curated ? getMpFunds(curated.slug) : null) ?? (seat ? getSeatFunds(seat, { names: [profile.name], winner2024: link.status === "won-2024" }) : null) ?? undefined;
  const missing = record.missing;
  const adr = await readAdrWinners();
  const declared = adr && findAdrWinner(adr.winners, profile);
  const adrFigures = declared && adr ? adrMoney(declared, day(adr.checkedOn)) : undefined;
  const adrSource = adrFigures?.source;
  const money: ProfileMoney | undefined = adrFigures?.money;

  const summary = link.status === "won-2024"
    ? `Sitting MP for ${seatLine}. ${winner ? summaryOf(link.seat, winner, partyName) : "Elected unopposed in 2024."}`
    : link.status === "by-election" ? `Sitting MP for ${seatLine}. ${link.note}` : `Sitting MP for ${seatLine}.`;

  const stats: ProfileStat[] = [
    ...(winner && eci && seat ? resultStats(seat, winner, eci).filter((stat) => stat.id !== "rank") : []),
    ...moneyStats(money),
    ...(terms ? [{ id: "terms", label: "Lok Sabha terms", value: String(terms), note: terms > 1 ? "including this one" : "first term", source: sansad(profile, positionsFact) }] : []),
    ...(text(birth) ? [{ id: "age", label: "Age", value: String(ageOn(text(birth)!)), note: `Born ${day(text(birth)!)}`, source: sansad(profile, birth) }] : []),
  ];

  const timeline = positions
    .filter((position) => milestone.test(position.title) && !(winner && /^elected to 18th lok sabha$/i.test(position.title)))
    .map((position) => ({ when: position.period ?? "Date not stated", text: position.title, source: sansad(profile, positionsFact), strong: /lok sabha/i.test(position.title) }));
  if (winner && eci && seat) {
    timeline.unshift({ when: "2024 · Lok Sabha election", text: `Won ${seat.name} with ${formatShort(winner.votes)} votes (${winner.shareOfValidVotes.toFixed(1)}%).`, source: eci, strong: true });
  }

  return {
    name, officialName: profile.name,
    party: partyOf(profile.party, winner?.party, winner?.partySymbol),
    role: { label: "Sitting MP", tone: "sitting" },
    kicker: "Member of Parliament · 18th Lok Sabha",
    place: seatLine,
    headline: summary,
    breadcrumb: [{ label: "All MPs", href: "/mps" }, ...(seat ? [{ label: seat.name, href: seatHref(seat) }] : [])],
    ...(seat ? { contest: { seat, candidate: winner ?? undefined, ...(link.status === "by-election" ? { note: `${link.note} By-election results are not collected yet; this is the 2024 general election.` } : {}) } } : {}),
    stats,
    work: positions.length || record.found ? {
      positions,
      ...record.work,
      note: record.noQuestions ? NO_QUESTIONS_NOTE : !missing.length ? WORK_NOTE : curated && !record.found ? undefined : missingNote(missing),
    } : undefined,
    ...(funds ? { funds } : {}),
    money,
    timeline,
    timelineNote: "From the positions Digital Sansad lists for this member.",
    facts: [
      ["Name in Sansad record", profile.name],
      ...(text(profession) ? [["Profession", text(profession)!] as [string, string]] : []),
      ...(educationText ? [["Education", educationText] as [string, string]] : []),
    ],
    links: profile.facts.filter((fact) => fact.predicate === "person.socialProfile" && typeof fact.value === "string")
      .map((fact) => ({ label: new URL(fact.value as string).hostname.replace(/^www\./, ""), url: fact.value as string })),
    related: curated ? [{ label: `Open ${curated.name}'s hand-checked profile: affidavit, questions and debates`, href: `/people/${curated.slug}` }] : [],
    sources: [
      { title: "Lok Sabha member list, Digital Sansad", url: `https://sansad.in/ls/members/biography/${profile.memberId}`, checkedOn: day(profile.rosterSource.capturedAt) },
      { title: "Member biography fields, Digital Sansad", url: `https://sansad.in/ls/members/biography/${profile.memberId}`, checkedOn: day(profile.sourceCheckedAt) },
      ...record.sources,
      ...(adrSource ? [
        { title: adrSource.title, url: adrSource.url, checkedOn: adrSource.checkedOn },
        { title: "Candidate affidavit portal, Election Commission of India", url: "https://affidavit.eci.gov.in/", checkedOn: adrSource.checkedOn },
      ] : []),
    ],
    coming: [...(money?.assets === undefined ? ["declared assets"] : []), ...(money?.cases === undefined ? ["declared cases"] : []), ...(curated || !missing.length ? [] : [joinList(missing)])],
  };
}
