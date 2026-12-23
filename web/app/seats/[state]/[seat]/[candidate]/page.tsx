import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { candidateHref, findCandidate, formatNumber, requireResults, seatHref, summaryOf } from "@/lib/results";
import { findMpForSeat } from "@/lib/mp-seat-link";
import { adrMoney, findAdrCandidate, readAdrCandidates } from "@/lib/adr-winners";
import { eciChip, moneyStats, partyOf, resultStats, type ProfileModel } from "@/lib/profile-model";
import { checkedPersonFor, mpProfileHref } from "@/lib/profile-address";
import { getMpFunds } from "@/lib/mp-funds";
import { getSeatFunds } from "@/lib/mp-funds-local";
import { NO_QUESTIONS_NOTE, WORK_NOTE, missingNote, mpWorkRecords } from "@/lib/mp-work";
import { mainAddress } from "@/lib/site";
import ProfileView from "@/components/profile/ProfileView";

interface PageProps {
  params: Promise<{ state: string; seat: string; candidate: string }>;
}

// 8,359 candidates: render each profile on first visit, then cache it.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state, seat, candidate } = await params;
  const found = findCandidate("lok-sabha-2024", state, seat, candidate);
  if (!found) return { title: "Candidate not found" };
  // A person has one profile, at /people. Where a hand-checked one exists it holds this result and more, so
  // it is the main address; everyone else has only this page.
  const person = checkedPersonFor(found.seat, found.candidate);
  return {
    title: `${found.candidate.name}, ${found.seat.name} 2024 | Vote Better`,
    alternates: mainAddress(person ? `/people/${person.slug}` : candidateHref(found.seat, found.candidate)),
    description: `${found.candidate.name} (${found.candidate.party}) in ${found.seat.name}, ${found.seat.state}: votes, result and the official ECI source.`,
  };
}

const genderLabel = { female: "Female", male: "Male", third: "Third gender" } as const;
const categoryLabel: Record<string, string> = { GENERAL: "General", SC: "Scheduled Caste", ST: "Scheduled Tribe" };
const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function CandidatePage({ params }: PageProps) {
  const { state, seat: seatSlug, candidate: slug } = await params;
  const found = findCandidate("lok-sabha-2024", state, seatSlug, slug);
  if (!found) notFound();
  const { seat, candidate } = found;
  const data = requireResults("lok-sabha-2024");
  const partyName = (code: string) => data.parties[code]?.name ?? code;
  const party = data.parties[candidate.party];
  const won = candidate.rank === 1;
  const eci = eciChip(data, candidate, day(candidate.reviewedAt));
  const curatedPerson = checkedPersonFor(seat, candidate);
  const sittingMp = won ? await findMpForSeat(seat) : undefined;
  // The winner's record in Parliament, the same as on their MP page, and their local area fund works.
  const record = sittingMp ? mpWorkRecords({ memberId: sittingMp.memberId, slug: curatedPerson?.slug }, day) : undefined;
  const funds = (curatedPerson ? getMpFunds(curatedPerson.slug) : null) ??
    (won ? getSeatFunds(seat, { names: [candidate.sourceName, ...(sittingMp ? [sittingMp.name] : [])], winner2024: true }) : null) ?? undefined;
  const namesake = seat.candidates.some((other) => other.slug !== candidate.slug && other.name === candidate.name);
  // ADR's summary of the 2024 affidavit, from a local export only; without it the page shows no such figures.
  const adr = await readAdrCandidates();
  const declared = adr ? findAdrCandidate(adr.candidates, seat, candidate) : undefined;
  const adrFigures = declared && adr ? adrMoney(declared, day(adr.checkedOn)) : undefined;
  const money = adrFigures?.money;

  const model: ProfileModel = {
    name: candidate.name,
    party: partyOf(party?.name ?? candidate.party, candidate.party, candidate.partySymbol),
    role: won ? { label: "Won 2024", tone: "won" } : { label: `Lost · ${candidate.rank} of ${seat.candidates.length}`, tone: "lost" },
    kicker: "Lok Sabha 2024 candidate",
    place: `${seat.name}, ${seat.state} · seat ${seat.number}`,
    headline: summaryOf(seat, candidate, partyName),
    breadcrumb: [{ label: "All seats", href: "/seats" }, { label: seat.name, href: seatHref(seat) }],
    contest: { seat, candidate },
    stats: [
      ...resultStats(seat, candidate, eci),
      ...(candidate.age !== null ? [{ id: "age", label: "Age at election", value: String(candidate.age), note: candidate.gender ? genderLabel[candidate.gender] : undefined, source: eci }] : []),
      ...moneyStats(money),
    ],
    money,
    ...(record?.found ? {
      work: {
        ...record.work,
        note: record.noQuestions ? NO_QUESTIONS_NOTE : record.missing.length ? missingNote(record.missing) : WORK_NOTE,
      },
    } : {}),
    ...(funds ? { funds } : {}),
    timeline: [{
      when: "2024 · Lok Sabha", strong: won, source: eci,
      text: `${won ? "Won" : "Contested"} ${seat.name} for ${party?.name ?? candidate.party} with ${formatNumber(candidate.votes)} votes.`,
    }],
    facts: [
      ...(party && party.type !== party.name ? [["Party type", party.type] as [string, string]] : []),
      ...(candidate.partySymbol ? [["Election symbol", candidate.partySymbol] as [string, string]] : []),
      ...(candidate.gender ? [["Gender", genderLabel[candidate.gender]] as [string, string]] : []),
      ...(candidate.category ? [["Category", categoryLabel[candidate.category] ?? candidate.category] as [string, string]] : []),
    ],
    links: [],
    related: [
      ...(curatedPerson ? [{ label: "Open the hand-checked profile: affidavit, career and parliamentary work", href: `/people/${curatedPerson.slug}` }] : []),
      ...(sittingMp && !curatedPerson ? [{ label: "Open the full MP profile: career and committees", href: mpProfileHref(sittingMp) }] : []),
    ],
    sources: [
      ...(adrFigures ? [
        { title: adrFigures.source.title, url: adrFigures.source.url, checkedOn: adrFigures.source.checkedOn },
        { title: "Candidate affidavit portal, Election Commission of India", url: "https://affidavit.eci.gov.in/", checkedOn: adrFigures.source.checkedOn },
      ] : []),
      ...(record?.sources ?? []),
    ],
    coming: [
      ...(money?.assets === undefined ? ["declared assets"] : []), ...(money?.cases === undefined ? ["declared cases"] : []),
      ...(money?.education ? [] : ["education"]), "earlier elections", ...(won && !record?.found ? ["parliamentary work"] : []),
    ],
    ...(namesake ? { warning: `Another candidate in ${seat.name} has the same name. This profile is the ${party?.name ?? candidate.party} candidate.` } : {}),
  };

  return <ProfileView model={model} data={data} />;
}
