import Link from "next/link";
import type { ReactNode } from "react";

import { Ballot, Party, Slip, SlipLine, Status } from "@/components/ballot/Ballot";
import CandidateRows from "@/components/election/CandidateRows";
import SeatHistory from "@/components/election/SeatHistory";
import SeatNotices from "@/components/election/SeatNotices";
import { RESERVATION } from "@/components/election/SeatResult";
import SeatSource from "@/components/election/SeatSource";
import SeatStory from "@/components/election/SeatStory";
import QuestMark from "@/components/quests/QuestMark";
import { declaredAfter } from "@/lib/declared";
import { electionStatus, formatDay, todayIso } from "@/lib/elections";
import { ECI_LISTS, listStage, loadNominations, nominationSeatHref } from "@/lib/nominations";
import { partyColor } from "@/lib/party-colors";
import { ELECTION_INFO, findSeat, formatNumber, latestResult, marginsInState, ordinal, pendingByElections, requireResults, seatHref, seatWinner, turnout, yearOf, type ResultElectionId, type ResultSeat } from "@/lib/results";
import { votedAgain } from "@/lib/seat-board";
import { elections } from "@/records/elections";

const votes = (value: number) => `${formatNumber(value)} ${value === 1 ? "vote" : "votes"}`;

// The state's next general election, when this result is the newest one for the seat: what the voter came for.
function nextVote(id: ResultElectionId, seat: ResultSeat) {
  const countedOn = elections.find((election) => election.id === id)?.countingOn ?? "";
  const next = elections.filter((election) => election.body === "assembly" && election.states.length === 1 && election.states[0] === seat.state
    && /-assembly-\d{4}$/.test(election.id) && (election.termEndsOn ?? election.polls[0]?.date ?? "") > countedOn && electionStatus(election, todayIso()) !== "counted")
    .sort((a, b) => (a.termEndsOn ?? "").localeCompare(b.termEndsOn ?? ""))[0];
  if (!next) return undefined;
  const listed = loadNominations(next.id)?.seats.find((item) => item.kind === "assembly" && item.stateSlug === seat.stateSlug && item.number === seat.number);
  const lastPoll = next.polls.at(-1)?.date;
  return {
    year: (next.polls[0]?.date ?? next.termEndsOn)?.slice(0, 4), scheduled: next.polls.length > 0, voted: lastPoll !== undefined && todayIso() > lastPoll,
    listed: listed && { href: nominationSeatHref(next.id, listed), stage: listStage(listed) },
  };
}

// What is known about who stands next time. A list this site does not have is called missing: that is not the same as
// nobody standing.
function NextVote({ state, next }: { state: string; next: NonNullable<ReturnType<typeof nextVote>> }) {
  const { listed, scheduled, voted, year } = next;
  const lead = voted ? `${state} voted again in ${year}. That result is not on this site yet.` : `${state} votes again in ${year}.`;
  if (listed && listed.stage !== "missing") {
    return <>{lead} <Link href={listed.href}>{listed.stage === "none" ? "See its page: ECI has no nominations on its list yet" : voted ? "See who stood" : "See who is standing"}</Link>.</>;
  }
  if (!scheduled) return <>{lead} Candidates are not announced yet. They can file only after ECI announces the dates.</>;
  return (
    <>
      {lead} This seat&apos;s candidate list is missing here. That does not mean nobody {voted ? "stood" : "is standing"}.{" "}
      <a href={ECI_LISTS} target="_blank" rel="noopener noreferrer">See ECI&apos;s candidate lists ↗</a>
    </>
  );
}

// One assembly seat in a state small enough for keys: the result slip first, then how it was decided, then everyone who stood.
export default function AssemblySeat({ id, seat, actions }: { id: ResultElectionId; seat: ResultSeat; actions?: ReactNode }) {
  const results = requireResults(id);
  const info = ELECTION_INFO[id];
  const year = yearOf(id);
  const parent = seat.parliament ? findSeat("lok-sabha-2024", seat.stateSlug, seat.parliament.slug) : undefined;
  const winner = seatWinner(seat);
  const runnerUp = seat.candidates[1];
  const cast = turnout(seat);
  const party = (code: string) => (code === "IND" ? "Independent" : results.parties[code]?.name ?? code);
  const margins = marginsInState(results, seat.stateSlug).reverse();
  const at = margins.findIndex((row) => row.seat.slug === seat.slug);
  const beside = (step: number) => results.seats.find((other) => other.stateSlug === seat.stateSlug && other.number === (seat.number ?? 0) + step);
  const [previous, next] = [beside(-1), beside(1)];
  const countedOn = elections.find((election) => election.id === id)?.countingOn;
  const newest = latestResult(seat.stateSlug, seat.slug, "assembly")?.id === id;
  // Only when nothing on the site says more about it: a newer result and a pending return have their own notice.
  const held = countedOn && !declaredAfter(seat, id) && newest && !pendingByElections(seat, id).length ? votedAgain(seat, countedOn) : undefined;
  const upcoming = newest && !declaredAfter(seat, id) ? nextVote(id, seat) : undefined;
  const names = new Map<string, number>();
  for (const candidate of seat.candidates) names.set(candidate.name, (names.get(candidate.name) ?? 0) + 1);
  const rank = at < 0 || margins.length < 2 ? null
    : at === 0 ? `The closest of ${margins.length} seats in ${seat.state}` : at === margins.length - 1 ? `The widest win of ${margins.length} seats in ${seat.state}` : `${ordinal(at + 1)} closest of ${margins.length} seats in ${seat.state}`;

  return (
    <Ballot className="mx-auto w-full max-w-[1100px] px-4 pb-14 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      <QuestMark quest="read-a-result" />
      <nav className="b-crumbs" aria-label="Breadcrumb">
        <Link href={`/elections/${id}`}><span aria-hidden="true">←</span> All {seat.state} seats in {year}</Link>
      </nav>

      <header className="mt-2">
        <p className="b-kicker">{seat.state} assembly{seat.number ? ` seat ${seat.number}` : ""} · {RESERVATION[seat.reservation] ?? seat.reservation}</p>
        <h1 className="b-h1 mt-1">{seat.name}</h1>
        {parent && <p className="b-note">Part of the <Link href={seatHref(parent)}>{parent.name} Lok Sabha seat</Link>.</p>}
      </header>

      {upcoming && (
        <Status title={`This is the ${year} result.`}>
          <NextVote state={seat.state} next={upcoming} />
        </Status>
      )}
      <SeatNotices id={id} seat={seat} />
      {held && (
        <Status strong title={`This seat voted again in a bye-election, counted on ${formatDay(held.countedOn)}.`}>
          The MLA may have changed. ECI has taken down that result, so it is not on this site yet.{" "}
          <a href={held.source.url} target="_blank" rel="noopener noreferrer">{held.source.title} ↗</a>
        </Status>
      )}

      {winner && (
        <div className="mt-7 grid gap-9 md:grid-cols-2 md:gap-16">
          <section aria-labelledby="result-heading" className="b-beside">
            <h2 id="result-heading" className="b-h2">Who won in {year}</h2>
            <Slip title="Result slip" place={<><b>{seat.name}</b> · {info.label}{seat.number ? `, seat ${seat.number}` : ""}</>}
              after={held ? <b>This seat voted again in a bye-election, counted on {formatDay(held.countedOn)}.</b> : undefined}
              source={<>Source: <a href={results.source.url} target="_blank" rel="noopener noreferrer">{results.source.authority}, {results.source.title}</a>.</>}>
              <SlipLine first label={winner.how === "unopposed" ? `Elected unopposed in ${year}` : `Won the seat in ${year}`} big={winner.name}>
                <Party color={partyColor(winner.party)}>{party(winner.party)}</Party>
              </SlipLine>
              {winner.how === "contested" && <SlipLine label="Votes">{votes(seat.candidates[0].votes)}{winner.share === null ? "" : `, ${winner.share.toFixed(2)}% of valid votes`}</SlipLine>}
              {seat.unopposed && <SlipLine label="Why">No vote was held. {seat.unopposed.nominated} people filed nominations, {seat.unopposed.rejected} were rejected and {seat.unopposed.withdrawn} withdrew, leaving one candidate.</SlipLine>}
              {winner.how === "winner-only" && (
                <SlipLine label="Full results not available">
                  {winner.margin === null ? "The official result gazette names the winner only; it gives no vote counts." : `ECI's detailed ${year} results file leaves out this seat. The winner and margin come from ECI's list of successful candidates.`}
                </SlipLine>
              )}
              {winner.margin !== null && <SlipLine label="Won by" big={votes(winner.margin)}>{rank ?? undefined}</SlipLine>}
              {cast !== null && <SlipLine label="Turnout" big={`${cast.toFixed(1)}%`}>{formatNumber(seat.votesPolled!)} of {formatNumber(seat.electors!)} people on the voter list voted</SlipLine>}
              {winner.how === "contested" && runnerUp && <SlipLine label="Second">{runnerUp.name} ({party(runnerUp.party)}), {votes(runnerUp.votes)}</SlipLine>}
            </Slip>
            {actions ? <div className="b-actions">{actions}</div> : null}
          </section>
          <SeatStory results={results} seat={seat} year={year} />
        </div>
      )}

      {seat.candidates.length > 0 && (
        <section className="mt-10" aria-labelledby="candidates-heading">
          <h2 id="candidates-heading" className="b-h2">Everyone who stood in {year}</h2>
          <CandidateRows nota={seat.notaVotes} year={year} candidates={seat.candidates.map((candidate) => ({
            slug: candidate.slug, name: candidate.name, party: party(candidate.party), color: partyColor(candidate.party),
            votes: candidate.votes, share: candidate.shareOfValidVotes, postal: candidate.postalVotes, symbol: candidate.partySymbol, age: candidate.age,
            source: candidate.locator.replace(/^Worksheet, r/, "R"), sameName: names.get(candidate.name)! > 1,
          }))} />
          <p className="b-src">Share is of valid votes, worked out from ECI&apos;s figures.</p>
        </section>
      )}

      <SeatHistory stateSlug={seat.stateSlug} seatSlug={seat.slug} current={id} />

      {(previous || next) && (
        <nav aria-label="Seats next to this one by number" className="b-crumbs mt-8">
          {previous ? <Link href={seatHref(previous, id)}><span aria-hidden="true">←</span> {previous.name}</Link> : <span />}
          {next && <Link href={seatHref(next, id)}>{next.name} <span aria-hidden="true">→</span></Link>}
        </nav>
      )}

      <SeatSource results={results} seat={seat} />
    </Ballot>
  );
}
