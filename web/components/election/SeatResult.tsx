import Link from "next/link";
import type { ReactNode } from "react";

import { Party } from "@/components/ballot/Ballot";
import { Bar, Button, Crumbs, Figures, Part, SeatRow } from "@/components/data/Data";
import QuestMark from "@/components/quests/QuestMark";
import { Head, Reading } from "@/components/reading/Reading";
import { assemblySeatsIn, candidateHref, ELECTION_INFO, findSeat, formatNumber, marginsInState, ordinal, requireResults, seatHref, seatWinner, turnout, yearOf, type ResultElectionId, type ResultSeat } from "@/lib/results";
import { partyColor } from "@/lib/party-colors";
import MarginStrip from "./MarginStrip";
import SeatHistory from "./SeatHistory";
import SeatNotices from "./SeatNotices";
import SeatSource from "./SeatSource";

export const RESERVATION: Record<string, string> = { GEN: "General seat", SC: "Reserved for Scheduled Castes", ST: "Reserved for Scheduled Tribes" };

// One seat in one election, Lok Sabha or assembly. 2024 Lok Sabha seats add candidate pages and a comparison.
export default function SeatResult({ id, seat, actions, aside }: { id: ResultElectionId; seat: ResultSeat; actions?: ReactNode; aside?: ReactNode }) {
  const results = requireResults(id);
  const year = yearOf(id);
  const info = ELECTION_INFO[id];
  const parent = seat.parliament ? findSeat("lok-sabha-2024", seat.stateSlug, seat.parliament.slug) : undefined;
  const segments = id === "lok-sabha-2024" ? assemblySeatsIn(seat.stateSlug, seat.slug) : [];
  const has2024Pages = id === "lok-sabha-2024";
  const party = (code: string) => results.parties[code]?.name ?? code;
  const winner = seatWinner(seat);
  const share = turnout(seat);
  const dots = marginsInState(results, seat.stateSlug).map(({ seat: other, margin }) => ({ key: other.slug, name: other.name, margin, href: seatHref(other, id) }));
  const rank = dots.findIndex((dot) => dot.key === seat.slug) + 1;
  const runnerUp = seat.candidates[1];
  const names = new Map<string, number>();
  for (const candidate of seat.candidates) names.set(candidate.name, (names.get(candidate.name) ?? 0) + 1);

  return (
    <Reading>
      <QuestMark quest="read-a-result" />
      {/* No detail here: someone who found their MP and MLA by PIN keeps the card that names both. */}
      {has2024Pages && winner && <QuestMark quest="know-your-reps" />}
      <Crumbs items={[{ href: "/elections", label: "Elections" }, { href: `/elections/${id}`, label: info.label }]} />
      <div className="mt-2">
        <Head kicker={<>{info.label}{seat.number ? ` · seat ${seat.number}` : ""}{info.body === "lok-sabha" ? ` · ${seat.state}` : ""}</>} title={seat.name}>
          <p className="d-meta">{RESERVATION[seat.reservation] ?? seat.reservation} · {results.election.name}</p>
          {parent && <p className="d-meta">Part of the <Link href={seatHref(parent)}>{parent.name} Lok Sabha seat</Link>.</p>}
        </Head>
      </div>

      <SeatNotices id={id} seat={seat} />

      {winner && (
        <section className="d-win" aria-labelledby="winner-heading">
          <div className="d-two">
            <div>
              <p className="r-kicker">{winner.how === "unopposed" ? "Elected unopposed" : "Won the seat"}</p>
              <h2 id="winner-heading" className="d-name">{winner.name}</h2>
              <p className="mt-2"><Party color={partyColor(winner.party)}>{party(winner.party)}</Party></p>
            </div>
            {winner.margin !== null && (
              <p>
                Won by <strong className="d-big">{formatNumber(winner.margin)} votes</strong>
                {runnerUp ? <> over {runnerUp.name} ({runnerUp.party})</> : null}.
                {rank && dots.length > 1 ? <> The {rank === 1 ? "widest" : `${ordinal(rank)} widest`} margin of {dots.length} seats in {seat.state}.</> : null}
              </p>
            )}
            {seat.unopposed && (
              <p>
                No vote was held. {seat.unopposed.nominated} people filed nominations, {seat.unopposed.rejected} were rejected and {seat.unopposed.withdrawn} withdrew, leaving one candidate.
              </p>
            )}
          </div>
          {actions ? <div className="d-go">{actions}</div> : null}
          {winner.how === "contested" && (
            <Figures items={[
              ["Vote share", winner.share === null ? "Not stated" : `${winner.share.toFixed(2)}%`],
              ["Votes", formatNumber(seat.candidates[0].votes)],
              ["Candidates", String(seat.candidates.length)],
              ["Turnout", share === null ? "Not stated" : `${share.toFixed(1)}%`],
            ]} />
          )}
          {winner.how === "winner-only" && (
            <p>
              <strong>Full results not available.</strong>{" "}
              {winner.margin === null
                ? "The official result gazette names the winner only; it gives no vote counts."
                : <>ECI&apos;s detailed {year} results file leaves out this seat. The winner and margin come from ECI&apos;s list of successful candidates.</>}
            </p>
          )}
        </section>
      )}

      {dots.length > 1 && (
        <Part headingId="close-heading" title={<>How close was it, compared with {seat.state}?</>} lead={<>Each dot is one seat in {seat.state} in {year}. Tap a dot to open that seat.</>}>
          <MarginStrip dots={dots} highlight={seat.slug} state={seat.state} />
        </Part>
      )}

      {aside}

      {segments.length > 0 && (
        <Part headingId="segments-heading" title="Assembly seats in this Lok Sabha seat" lead="Each elects its own MLA to the state assembly. Winners from the latest assembly election.">
          <ul className="d-rows two">
            {segments.map(({ id: assemblyId, seat: segment, winner: mla }) => (
              <li key={segment.slug}>
                <SeatRow href={seatHref(segment, assemblyId)} name={segment.name}
                  line={mla ? <>{mla.name}, <Party color={partyColor(mla.party)}>{mla.party}</Party> · {ELECTION_INFO[assemblyId].label}</> : "No result"} />
              </li>
            ))}
          </ul>
        </Part>
      )}

      {seat.candidates.length > 0 && (
        <Part headingId="candidates-heading" title="Everyone who contested" lead={`Ranked by votes. Share is of valid votes${has2024Pages ? "" : ", calculated from ECI's figures"}.`}>
          {has2024Pages && seat.candidates.length > 1 && <p className="mb-4"><Button href={`${seatHref(seat)}/compare`}>Compare two candidates</Button></p>}
          <ol className={`d-rows ${seat.candidates.length > 99 ? "many" : ""}`}>
            {seat.candidates.map((candidate) => {
              const body = (
                <>
                  <span className="no">{candidate.rank}.</span>
                  <span>
                    <span className="name">{candidate.name}</span>
                    <span className="sub"><Party color={partyColor(candidate.party)}>{party(candidate.party)}</Party>{candidate.partySymbol && candidate.party === "IND" ? ` · symbol: ${candidate.partySymbol}` : ""}</span>
                    {(names.get(candidate.name) ?? 0) > 1 && <span className="again">Another candidate here has the same name. Check the party.</span>}
                  </span>
                  <span className="side"><b className="over">{formatNumber(candidate.votes)}</b> {candidate.shareOfValidVotes.toFixed(2)}%</span>
                  <Bar percent={candidate.shareOfValidVotes} />
                </>
              );
              return (
                <li key={candidate.slug}>
                  {has2024Pages ? <Link href={candidateHref(seat, candidate)} className="d-row n">{body}</Link> : <div className="d-row n">{body}</div>}
                </li>
              );
            })}
            {seat.notaVotes !== null && (
              <li className="d-row"><span>None of the above (NOTA)</span> <span className="side"><b>{formatNumber(seat.notaVotes)}</b> votes</span></li>
            )}
          </ol>
          {seat.electors !== null && seat.votesPolled !== null && (
            <p className="d-small mt-4">{formatNumber(seat.votesPolled)} of {formatNumber(seat.electors)} registered voters cast a vote.</p>
          )}
        </Part>
      )}

      <SeatHistory stateSlug={seat.stateSlug} seatSlug={seat.slug} current={id} />
      <SeatSource results={results} seat={seat} />
    </Reading>
  );
}
