import Link from "next/link";

import BallotShare from "@/components/election/BallotShare";
import DeclaredSeatResult from "@/components/election/DeclaredSeatResult";
import { Breadcrumb, Eyebrow, NotCollected, SectionHeading } from "@/components/ui";
import { SEAT_STATE, type DeclaredElection, type DeclaredSeat } from "@/lib/declared";
import { BODY_LABEL, formatDay, todayIso, type Election } from "@/lib/elections";
import { ballotIsShareable, CANDIDATE_STATUS, candidateGroups, NOT_ON_FINAL_LIST, seatPoll, sharingPause, soleCandidate, statusLabel, type NominationCandidate, type NominationSeat as Seat, type Nominations } from "@/lib/nominations";
import { partyColor } from "@/lib/party-colors";
import { ballotDeck } from "@/lib/share/decks";

export const KIND_LABEL: Record<Seat["kind"], string> = { assembly: "Assembly seat", "lok-sabha": "Lok Sabha seat" };

function BallotCard({ candidate, numbered }: { candidate: NominationCandidate; numbered: boolean }) {
  return (
    <li className="flex gap-4 rounded-2xl border border-line-soft bg-surface p-4 sm:p-5">
      <span className="w-1.5 shrink-0 rounded-full" style={{ background: partyColor(candidate.party) }} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {numbered && <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-subtle">Ballot no. {candidate.ballot}</p>}
        <p className="text-lg font-semibold leading-snug tracking-[-0.02em] text-ink">{candidate.name}</p>
        <p className="mt-0.5 text-sm text-body">{candidate.party}</p>
        {candidate.nominations > 1 && <p className="mt-2 text-xs text-muted">{candidate.nominations} nomination papers filed</p>}
      </div>
    </li>
  );
}

function OtherRow({ candidate, finalListOut }: { candidate: NominationCandidate; finalListOut: boolean }) {
  const status = statusLabel(candidate, finalListOut);
  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{candidate.name}</span>
        <span className="block truncate text-sm text-body">{candidate.party}</span>
      </span>
      <span className="shrink-0 rounded-full bg-track px-3 py-1 text-xs font-bold text-body" title={status.meaning}>{status.label}</span>
    </li>
  );
}

// One seat's candidates while a poll is on: who is on the ballot, who is still being checked, and who is out.
export default function NominationSeat({ election, nominations, seat, count }: { election: Election; nominations: Nominations; seat: Seat; count?: { seat: DeclaredSeat; source: DeclaredElection["source"] } }) {
  const { ballot, pending, out } = candidateGroups(seat);
  const { papers } = seat;
  const sole = soleCandidate(seat);
  const today = todayIso();
  const poll = seatPoll(election, seat);
  const result = count?.seat.result;
  const lastDay = poll ?? election.polls.at(-1);
  const voted = lastDay !== undefined && today > lastDay.date;
  const when = poll
    ? `on ${formatDay(poll.date)}${seat.phase ? `, phase ${seat.phase} of ${election.polls.length}` : ""}`
    : election.polls.length ? `between ${formatDay(election.polls[0].date)} and ${formatDay(election.polls.at(-1)!.date)}` : "";

  function summary() {
    if (!papers) return <><strong className="text-ink">This seat&apos;s list is not here yet.</strong> This site could not read it from ECI.</>;
    if (!papers.all) return <><strong className="text-ink">Nobody has filed a nomination here yet.</strong> Names appear here after candidates file their papers with the returning officer.</>;
    return (
      <>
        {sole === "uncontested" ? <><strong className="text-ink">This seat is uncontested.</strong> ECI&apos;s final list has one candidate, and nobody else&apos;s nomination still stands.</>
          : sole ? <><strong className="text-ink">ECI&apos;s list shows one candidate.</strong> {seat.unreadSince ? "It could not be re-read" : "It also shows other nominations that were not withdrawn or rejected"}, so this site cannot say whether the seat is uncontested.</>
          : <strong className="text-ink">{ballot.length ? `${ballot.length} candidates ${voted ? "were" : "are"} on the ballot.` : "No candidate is on the ballot yet."}</strong>}{" "}
        {papers.all} nomination papers were filed: {papers.accepted} accepted, {papers.rejected} rejected and {papers.withdrawn} withdrawn. One person can file up to four papers.
      </>
    );
  }

  function polling() {
    const voting = sole === "uncontested" ? "" : `Voted ${when}. `;
    if (count && count.seat.status !== "declared") return `${voting}${SEAT_STATE[count.seat.status].line} `;
    if (count) return voting;
    if (sole === "uncontested") return "With one candidate there is no vote here. This site names a winner only after ECI publishes the result. ";
    if (sole) return `The scheduled poll ${voted ? "was" : "is"} ${when}. `;
    return voted ? `Voted ${when}. Results are not on this site yet. ` : `Polling ${when}.`;
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <Breadcrumb items={[{ href: "/elections", label: "Elections" }, { href: `/elections/${election.id}`, label: election.name }]} />

      <header className="mt-6">
        <Eyebrow>{BODY_LABEL[election.body]} · {KIND_LABEL[seat.kind]} {seat.number} · {seat.state}</Eyebrow>
        <h1 className="mt-3 text-[clamp(2.4rem,6vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">{seat.name}</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-7 text-body">{summary()}</p>
        {election.polls.length > 0 && (
          <p className="mt-2 text-sm text-muted">
            {polling()}
            {voted && !result && (count || election.resultsUrl) && <a href={count?.seat.sourceUrl ?? election.resultsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">{count ? "See ECI's results site ↗" : "See the result on ECI ↗"}</a>}
          </p>
        )}
        {ballotIsShareable(seat) && (
          <BallotShare deck={voted ? null : ballotDeck(election, nominations, seat, today)} pause={sharingPause(election, seat)} today={today} />
        )}
      </header>

      {count && result && <DeclaredSeatResult seat={count.seat} result={result} source={count.source} />}

      {seat.unreadSince && !result && (
        <p role="note" className="mt-6 rounded-2xl border border-you/30 bg-you-soft/40 p-4 text-sm leading-6 text-body">
          <strong className="text-ink">{papers ? "This list may be out of date." : "ECI's list could not be read."}</strong>{" "}
          {papers ? `ECI's list for this seat could not be read since ${formatDay(seat.unreadSince)}, so this is the last one this site read. ` : `This site has been trying since ${formatDay(seat.unreadSince)}. `}
          <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">See ECI&apos;s list ↗</a>
        </p>
      )}

      {ballot.length > 0 && !result && (
        <section className="mt-8" aria-labelledby="ballot-heading">
          <SectionHeading id="ballot-heading" title={sole === "uncontested" ? "On ECI's final list" : sole ? "On ECI's list" : "On the ballot"} lead={sole ? "From the Election Commission's list of contesting candidates." : "In ballot order, the order on the voting machine. Set by law: recognised parties first, then other registered parties, then independents."} />
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ballot.map((candidate) => <BallotCard key={`${candidate.sourceName}/${candidate.party}`} candidate={candidate} numbered={!sole} />)}
          </ol>
        </section>
      )}

      {pending.length > 0 && (
        <section className="mt-8" aria-labelledby="pending-heading">
          <SectionHeading id="pending-heading" title="Still being checked" lead="Their nominations are filed or accepted, but the final list is not out yet." />
          <ul className="mt-4 divide-y divide-line-soft rounded-2xl border border-line-soft bg-surface">
            {pending.map((candidate) => <OtherRow key={`${candidate.sourceName}/${candidate.party}`} candidate={candidate} finalListOut={ballot.length > 0} />)}
          </ul>
        </section>
      )}

      {seat.candidates.length > 0 && (
        <NotCollected title="Age, education, assets and criminal cases are not shown yet." className="mt-8">
          They come from each candidate&apos;s sworn affidavit. This site will add them once each affidavit has been checked by hand.
          Until then, <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">read the affidavits on ECI&apos;s portal ↗</a>
        </NotCollected>
      )}

      {out.length > 0 && (
        <details className="mt-8 rounded-2xl border border-line bg-surface">
          <summary className="cursor-pointer px-5 py-4 font-semibold text-ink">{sole ? "Not on the final list" : "Not on the ballot"} ({out.length})</summary>
          <ul className="divide-y divide-line-soft border-t border-line-soft">
            {out.map((candidate) => <OtherRow key={`${candidate.sourceName}/${candidate.party}`} candidate={candidate} finalListOut={ballot.length > 0} />)}
          </ul>
        </details>
      )}

      <details className="mt-4 rounded-2xl border border-line bg-surface text-sm">
        <summary className="cursor-pointer px-5 py-4 font-semibold text-ink">What these words mean</summary>
        <dl className="grid gap-3 border-t border-line-soft px-5 py-4">
          {[...Object.values(CANDIDATE_STATUS), NOT_ON_FINAL_LIST].map((status) => (
            <div key={status.label}><dt className="font-semibold text-ink">{status.label}</dt><dd className="text-body">{status.meaning}</dd></div>
          ))}
        </dl>
      </details>

      <p className="mt-8 text-xs leading-5 text-subtle">
        From the <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{nominations.source.publisher}&apos;s {nominations.source.title.toLowerCase()}, {seat.sourceName} ↗</a>.
        {papers && `List last changed on this site on ${formatDay(nominations.changedOn)}. `}{nominations.source.disclaimer}
      </p>
      <p className="mt-2 text-sm"><Link href={`/elections/${election.id}`} className="font-semibold text-link underline underline-offset-4">Other seats in this election</Link></p>
    </div>
  );
}
