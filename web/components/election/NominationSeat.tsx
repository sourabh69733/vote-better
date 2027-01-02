import Link from "next/link";

import { Crumbs, Gap, Part } from "@/components/data/Data";
import BallotShare from "@/components/election/BallotShare";
import DeclaredSeatResult from "@/components/election/DeclaredSeatResult";
import NominationRows from "@/components/election/NominationRows";
import { Head, Reading } from "@/components/reading/Reading";
import { SEAT_STATE, type DeclaredElection, type DeclaredSeat } from "@/lib/declared";
import { BODY_LABEL, formatDay, todayIso, type Election } from "@/lib/elections";
import { ballotIsShareable, CANDIDATE_STATUS, candidateGroups, listStage, NOT_ON_FINAL_LIST, seatPoll, sharingPause, soleCandidate, type NominationSeat as Seat, type Nominations } from "@/lib/nominations";
import { ballotDeck } from "@/lib/share/decks";

export const KIND_LABEL: Record<Seat["kind"], string> = { assembly: "Assembly seat", "lok-sabha": "Lok Sabha seat" };

// One seat's candidates while a poll is on: who is on the ballot, who is still being checked, and who is out.
export default function NominationSeat({ election, nominations, seat, count }: { election: Election; nominations: Nominations; seat: Seat; count?: { seat: DeclaredSeat; source: DeclaredElection["source"] } }) {
  const { ballot, pending, out } = candidateGroups(seat);
  const { papers } = seat;
  const sole = soleCandidate(seat);
  const stage = listStage(seat);
  const today = todayIso();
  const poll = seatPoll(election, seat);
  const result = count?.seat.result;
  const lastDay = poll ?? election.polls.at(-1);
  const voted = lastDay !== undefined && today > lastDay.date;
  const when = poll
    ? `on ${formatDay(poll.date)}${seat.phase ? `, phase ${seat.phase} of ${election.polls.length}` : ""}`
    : election.polls.length ? `between ${formatDay(election.polls[0].date)} and ${formatDay(election.polls.at(-1)!.date)}` : "";

  const people = (count: number) => `${count} ${count === 1 ? "candidate" : "candidates"}`;
  const heads: Record<"filing" | "checked" | "cleared", [string, string]> = {
    filing: [`The list is not final yet. ${people(pending.length)} so far.`, "ECI has not checked every nomination, and names can still be added, withdrawn or rejected."],
    checked: [`The list is not final yet. ECI has accepted ${people(pending.length)}.`, "They can still withdraw, so this is not the ballot."],
    cleared: ["The list is not final yet, and no nomination on it still stands.", "Everyone listed so far withdrew or was rejected."],
  };

  function summary() {
    if (result && stage !== "final") return <><strong>ECI has declared the result, below.</strong> Its final candidate list for this seat is missing here.</>;
    if (!papers) return <><strong>This seat&apos;s candidate list is missing here.</strong> This site could not read it from ECI. That does not mean nobody {voted ? "stood" : "is standing"}.</>;
    // The last list read was from before the final one, so nobody on it can be called a candidate on the ballot.
    if (voted && stage !== "final") return <><strong>ECI&apos;s final list for this seat is missing here.</strong> The seat has voted, but this site last read the list before it was final, so it cannot say who was on the ballot.</>;
    if (stage === "none") return <><strong>ECI&apos;s list has no nominations for this seat yet.</strong> Names appear here after candidates file their papers and the returning officer enters them.</>;
    return (
      <>
        {sole === "uncontested" ? <><strong>This seat is uncontested.</strong> ECI&apos;s final list has one candidate, and nobody else&apos;s nomination still stands.</>
          : sole ? <><strong>ECI&apos;s list shows one candidate.</strong> {seat.unreadSince ? "It could not be re-read" : "It also shows other nominations that were not withdrawn or rejected"}, so this site cannot say whether the seat is uncontested.</>
          : stage === "final" ? <strong>{ballot.length} candidates {voted ? "were" : "are"} on the ballot.</strong>
          : <><strong>{heads[stage as keyof typeof heads][0]}</strong> {heads[stage as keyof typeof heads][1]}</>}{" "}
        {papers.all} nomination {papers.all === 1 ? "paper was" : "papers were"} filed: {papers.accepted} accepted, {papers.rejected} rejected and {papers.withdrawn} withdrawn. One person can file up to four papers.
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
        <Part headingId="ballot-heading" title={sole === "uncontested" ? "On ECI's final list" : sole ? "On ECI's list" : "On the ballot"} lead={sole ? "From the Election Commission's list of contesting candidates." : "In ballot order: the number is the place on the voting machine. The order is set by law: recognised parties first, then other registered parties, then independents."}>
          <NominationRows candidates={ballot} seat={seat} nominations={nominations} finalListOut numbered={!sole} />
        </Part>
      )}

      {pending.length > 0 && !result && (
        <Part headingId="pending-heading" title={voted ? "Before the final list" : stage === "checked" ? "Accepted so far" : "Filed so far"}
          lead={voted ? "In A to Z order. These nominations still stood when this site last read ECI's list. Some may not have reached the ballot."
            : "In A to Z order, not ballot order. ECI gives each candidate a ballot number only with the final list, and it is not out yet."}>
          <NominationRows candidates={pending} seat={seat} nominations={nominations} finalListOut={false} />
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
            <summary className="title">{sole ? "Not on the final list" : ballot.length ? "Not on the ballot" : "Withdrew or rejected"} ({out.length})</summary>
            <p className="d-small">In A to Z order.</p>
            <div className="mb-6"><NominationRows candidates={out} seat={seat} nominations={nominations} finalListOut={ballot.length > 0} /></div>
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
