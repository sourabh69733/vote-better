import Link from "next/link";
import type { ReactNode } from "react";

import CandidateDeck from "@/components/election/CandidateDeck";
import MarginBars from "@/components/election/MarginBars";
import NonVoters from "@/components/election/NonVoters";
import SeatHistory from "@/components/election/SeatHistory";
import SeatNotices from "@/components/election/SeatNotices";
import { RESERVATION } from "@/components/election/SeatResult";
import SeatSource from "@/components/election/SeatSource";
import QuestMark from "@/components/quests/QuestMark";
import { Breadcrumb, Eyebrow, FactTile, NotCollected, SectionHeading, Sticker } from "@/components/ui";
import { declaredAfter } from "@/lib/declared";
import { formatDay } from "@/lib/elections";
import { partyColor } from "@/lib/party-colors";
import { ELECTION_INFO, findSeat, formatNumber, latestResult, marginsInState, ordinal, pendingByElections, requireResults, seatHref, seatWinner, turnout, yearOf, type ResultElectionId, type ResultSeat } from "@/lib/results";
import { votedAgain } from "@/lib/seat-board";
import { elections } from "@/records/elections";

// One assembly seat in a state that has a board: who won, how close it was, how many voted, then everyone who stood.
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
  // Only when nothing on the site says more about it: a newer result and a pending return have their own notice.
  const held = countedOn && !declaredAfter(seat, id) && latestResult(seat.stateSlug, seat.slug, "assembly")?.id === id && !pendingByElections(seat, id).length ? votedAgain(seat, countedOn) : undefined;
  const names = new Map<string, number>();
  for (const candidate of seat.candidates) names.set(candidate.name, (names.get(candidate.name) ?? 0) + 1);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <QuestMark quest="read-a-result" />
      <Breadcrumb items={[{ href: "/elections", label: "Elections" }, { href: `/elections/${id}`, label: info.label }]} />

      <header className="mt-6">
        <Eyebrow>{info.label}{seat.number ? ` · seat ${seat.number}` : ""}</Eyebrow>
        <h1 className="mt-3 text-[clamp(2.4rem,9vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">{seat.name}</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {RESERVATION[seat.reservation] ?? seat.reservation}
          {parent && <>, part of the <Link href={seatHref(parent)} className="font-semibold text-link underline underline-offset-4">{parent.name} Lok Sabha seat</Link></>}
        </p>
      </header>

      <SeatNotices id={id} seat={seat} />
      {held && (
        <NotCollected title={`This seat voted again in a bye-election, counted on ${formatDay(held.countedOn)}.`} className="mt-6">
          The MLA may have changed. ECI has taken down that result, so it is not on this site yet.{" "}
          <a href={held.source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">{held.source.title} ↗</a>
        </NotCollected>
      )}

      {winner && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Sticker labelledBy="winner-heading" edge={partyColor(winner.party)} className="md:col-span-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">{winner.how === "unopposed" ? `Elected unopposed in ${year}` : `Won the seat in ${year}`}</p>
            <h2 id="winner-heading" className="mt-1.5 text-[clamp(1.6rem,6vw,2.3rem)] font-extrabold leading-tight tracking-[-0.035em]">{winner.name}</h2>
            <p className="mt-1 text-body">{party(winner.party)}</p>
            {winner.how === "contested" && (
              <p className="mt-3 max-w-2xl text-[15px] leading-7 text-body">
                {formatNumber(seat.candidates[0].votes)} votes{winner.share === null ? "" : `, ${winner.share.toFixed(2)}% of valid votes`}.
                {runnerUp ? ` Second was ${runnerUp.name} (${party(runnerUp.party)}) with ${formatNumber(runnerUp.votes)}.` : ""}
              </p>
            )}
            {seat.unopposed && <p className="mt-3 max-w-2xl text-[15px] leading-7 text-body">No vote was held. {seat.unopposed.nominated} people filed nominations, {seat.unopposed.rejected} were rejected and {seat.unopposed.withdrawn} withdrew, leaving one candidate.</p>}
            {winner.how === "winner-only" && (
              <p className="mt-3 max-w-2xl text-[15px] leading-7 text-body">
                <strong className="text-ink">Full results not available.</strong>{" "}
                {winner.margin === null ? "The official result gazette names the winner only; it gives no vote counts." : `ECI's detailed ${year} results file leaves out this seat. The winner and margin come from ECI's list of successful candidates.`}
              </p>
            )}
            {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
          </Sticker>

          {winner.margin !== null && (
            <FactTile id="margin-heading" tone="dark" label="Decided by" value={formatNumber(winner.margin)}>
              <p className="mt-2 text-sm leading-6">
                {winner.margin === 1 ? "vote" : "votes"}{at >= 0 && margins.length > 1 ? `, the ${at === 0 ? "closest" : at === margins.length - 1 ? "widest win" : `${ordinal(at + 1)} closest`} of ${margins.length} seats in ${seat.state}.` : "."}
              </p>
              {at >= 0 && margins.length > 1 && (
                <>
                  <MarginBars margins={margins.map((row) => row.margin)} marked={at} light className="mt-4 h-16 w-full" />
                  <p className="mt-2 text-xs leading-5 text-white/85">One bar per seat, the closest on the left. <Link href={`/elections/${id}?show=close&seat=${seat.slug}#winner-list`} className="font-bold text-white underline underline-offset-4">See it on the {seat.state} board</Link></p>
                </>
              )}
            </FactTile>
          )}
          {cast !== null && (
            <FactTile id="turnout-heading" label="Turnout" value={`${cast.toFixed(1)}%`}>
              <p className="mt-2 text-sm leading-6 text-body">{formatNumber(seat.votesPolled!)} of {formatNumber(seat.electors!)} people on the voter list voted.</p>
              <div className="mt-4 h-6 overflow-hidden rounded-full border-2 border-ink bg-track" aria-hidden="true"><i className="block h-full border-r-2 border-ink bg-pop" style={{ width: `${Math.min(cast, 100)}%` }} /></div>
            </FactTile>
          )}
          <NonVoters seat={seat} year={year} className="md:col-span-2" />
        </div>
      )}

      {seat.candidates.length > 0 && (
        <section className="mt-10" aria-labelledby="candidates-heading">
          <SectionHeading id="candidates-heading" title={`Everyone who stood in ${year}`} lead={`${seat.candidates.length} candidates, most votes first, the same card for each. Share is of valid votes, calculated from ECI's figures.`} />
          <CandidateDeck nota={seat.notaVotes} year={year} candidates={seat.candidates.map((candidate) => ({
            slug: candidate.slug, rank: candidate.rank, name: candidate.name, party: party(candidate.party), color: partyColor(candidate.party),
            votes: candidate.votes, share: candidate.shareOfValidVotes, postal: candidate.postalVotes, symbol: candidate.partySymbol, age: candidate.age,
            source: candidate.locator.replace(/^Worksheet, r/, "R"), sameName: names.get(candidate.name)! > 1,
          }))} />
        </section>
      )}

      <SeatHistory stateSlug={seat.stateSlug} seatSlug={seat.slug} current={id} />

      {(previous || next) && (
        <nav aria-label="Seats next to this one by number" className="mt-8 flex flex-wrap justify-between gap-3 text-sm font-bold">
          {previous ? <Link href={seatHref(previous, id)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-surface px-4 text-ink hover:bg-pop"><span aria-hidden="true">←</span> {previous.name}</Link> : <span />}
          {next && <Link href={seatHref(next, id)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-surface px-4 text-ink hover:bg-pop">{next.name} <span aria-hidden="true">→</span></Link>}
        </nav>
      )}

      <div className="mt-8"><SeatSource results={results} seat={seat} /></div>
    </div>
  );
}
