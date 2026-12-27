import Link from "next/link";

import { Party } from "@/components/ballot/Ballot";
import { Crumbs, Gap, Part } from "@/components/data/Data";
import BallotShare from "@/components/election/BallotShare";
import DeclaredSeatResult from "@/components/election/DeclaredSeatResult";
import { Head, Reading } from "@/components/reading/Reading";
import { SEAT_STATE, type DeclaredElection, type DeclaredSeat } from "@/lib/declared";
import { BODY_LABEL, formatDay, todayIso, type Election } from "@/lib/elections";
import { ballotIsShareable, CANDIDATE_STATUS, candidateGroups, NOT_ON_FINAL_LIST, seatPoll, sharingPause, soleCandidate, statusLabel, type NominationCandidate, type NominationSeat as Seat, type Nominations } from "@/lib/nominations";
import { partyColor } from "@/lib/party-colors";
import { ballotDeck } from "@/lib/share/decks";

export const KIND_LABEL: Record<Seat["kind"], string> = { assembly: "Assembly seat", "lok-sabha": "Lok Sabha seat" };

function BallotRow({ candidate, numbered }: { candidate: NominationCandidate; numbered: boolean }) {
  return (
    <li className={`d-row ${numbered ? "ballot" : ""}`}>
      {numbered && <span className="no">Ballot no. {candidate.ballot}</span>}
      <span>
        <span className="name">{candidate.name}</span>
        <span className="sub"><Party color={partyColor(candidate.party)}>{candidate.party}</Party></span>
        {candidate.nominations > 1 && <span className="sub">{candidate.nominations} nomination papers filed</span>}
      </span>
    </li>
  );
}

function OtherRow({ candidate, finalListOut }: { candidate: NominationCandidate; finalListOut: boolean }) {
  const status = statusLabel(candidate, finalListOut);
  return (
    <li className="d-row">
      <span>
        <span className="name">{candidate.name}</span>
        <span className="sub"><Party color={partyColor(candidate.party)}>{candidate.party}</Party></span>
      </span>
      <span className="side"><span className="r-tag" title={status.meaning}>{status.label}</span></span>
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
    if (!papers) return <><strong>This seat&apos;s list is not here yet.</strong> This site could not read it from ECI.</>;
    if (!papers.all) return <><strong>Nobody has filed a nomination here yet.</strong> Names appear here after candidates file their papers with the returning officer.</>;
    return (
      <>
        {sole === "uncontested" ? <><strong>This seat is uncontested.</strong> ECI&apos;s final list has one candidate, and nobody else&apos;s nomination still stands.</>
          : sole ? <><strong>ECI&apos;s list shows one candidate.</strong> {seat.unreadSince ? "It could not be re-read" : "It also shows other nominations that were not withdrawn or rejected"}, so this site cannot say whether the seat is uncontested.</>
          : <strong>{ballot.length ? `${ballot.length} candidates ${voted ? "were" : "are"} on the ballot.` : "No candidate is on the ballot yet."}</strong>}{" "}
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
    <Reading>
      <Crumbs items={[{ href: "/elections", label: "Elections" }, { href: `/elections/${election.id}`, label: election.name }]} />
      <div className="mt-2">
        <Head kicker={`${BODY_LABEL[election.body]} · ${KIND_LABEL[seat.kind]} ${seat.number} · ${seat.state}`} title={seat.name}>
          <p className="r-lead">{summary()}</p>
          {election.polls.length > 0 && (
            <p className="d-meta">
              {polling()}
              {voted && !result && (count || election.resultsUrl) && <a href={count?.seat.sourceUrl ?? election.resultsUrl} target="_blank" rel="noopener noreferrer">{count ? "See ECI's results site ↗" : "See the result on ECI ↗"}</a>}
            </p>
          )}
          {ballotIsShareable(seat) && (
            <BallotShare deck={voted ? null : ballotDeck(election, nominations, seat, today)} pause={sharingPause(election, seat)} today={today} />
          )}
        </Head>
      </div>

      {count && result && <DeclaredSeatResult seat={count.seat} result={result} source={count.source} />}

      {seat.unreadSince && !result && (
        <p role="note" className="d-gap mt-6">
          <strong>{papers ? "This list may be out of date." : "ECI's list could not be read."}</strong>{" "}
          {papers ? `ECI's list for this seat could not be read since ${formatDay(seat.unreadSince)}, so this is the last one this site read. ` : `This site has been trying since ${formatDay(seat.unreadSince)}. `}
          <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer">See ECI&apos;s list ↗</a>
        </p>
      )}

      {ballot.length > 0 && !result && (
        <Part headingId="ballot-heading" title={sole === "uncontested" ? "On ECI's final list" : sole ? "On ECI's list" : "On the ballot"} lead={sole ? "From the Election Commission's list of contesting candidates." : "In ballot order, the order on the voting machine. Set by law: recognised parties first, then other registered parties, then independents."}>
          <ol className="d-rows">
            {ballot.map((candidate) => <BallotRow key={`${candidate.sourceName}/${candidate.party}`} candidate={candidate} numbered={!sole} />)}
          </ol>
        </Part>
      )}

      {pending.length > 0 && (
        <Part headingId="pending-heading" title="Still being checked" lead="Their nominations are filed or accepted, but the final list is not out yet.">
          <ul className="d-rows">
            {pending.map((candidate) => <OtherRow key={`${candidate.sourceName}/${candidate.party}`} candidate={candidate} finalListOut={ballot.length > 0} />)}
          </ul>
        </Part>
      )}

      {seat.candidates.length > 0 && (
        <Gap title="Age, education, assets and criminal cases are not shown yet." className="mt-9">
          They come from each candidate&apos;s sworn affidavit. This site will add them once each affidavit has been checked by hand.
          Until then, <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer">read the affidavits on ECI&apos;s portal ↗</a>
        </Gap>
      )}

      <div className="d-groups mt-9">
        {out.length > 0 && (
          <details className="d-group">
            <summary className="title">{sole ? "Not on the final list" : "Not on the ballot"} ({out.length})</summary>
            <ul className="d-rows">
              {out.map((candidate) => <OtherRow key={`${candidate.sourceName}/${candidate.party}`} candidate={candidate} finalListOut={ballot.length > 0} />)}
            </ul>
          </details>
        )}
        <details className="d-group">
          <summary className="title">What these words mean</summary>
          <dl className="mb-5 grid max-w-[44rem] gap-3">
            {[...Object.values(CANDIDATE_STATUS), NOT_ON_FINAL_LIST].map((status) => (
              <div key={status.label}><dt className="font-bold">{status.label}</dt><dd>{status.meaning}</dd></div>
            ))}
          </dl>
        </details>
      </div>

      <p className="d-small mt-7">
        From the <a href={seat.sourceUrl} target="_blank" rel="noopener noreferrer">{nominations.source.publisher}&apos;s {nominations.source.title.toLowerCase()}, {seat.sourceName} ↗</a>.{" "}
        {papers && `List last changed on this site on ${formatDay(nominations.changedOn)}. `}{nominations.source.disclaimer}
      </p>
      <p className="mt-2"><Link href={`/elections/${election.id}`} className="b-link">Other seats in this election</Link></p>
    </Reading>
  );
}
