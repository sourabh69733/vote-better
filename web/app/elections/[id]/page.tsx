import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import CountBoard from "@/components/election/CountBoard";
import DeclaredResults from "@/components/election/DeclaredResults";
import MarginStrip from "@/components/election/MarginStrip";
import NominationSeats from "@/components/election/NominationSeats";
import ScheduleTimeline from "@/components/election/ScheduleTimeline";
import SeatFilter from "@/components/election/SeatFilter";
import StateBoard from "@/components/election/StateBoard";
import { Ballot, Party, Status } from "@/components/ballot/Ballot";
import { Button, Crumbs, Figures, Gap, Part, SeatRow, Sources } from "@/components/data/Data";
import { Head, Reading } from "@/components/reading/Reading";
import { countBoard } from "@/lib/count-board";
import { isSettled, loadDeclared } from "@/lib/declared";
import { BODY_LABEL, STATUS_LABEL, electionStatus, formatDay, todayIso, type Election } from "@/lib/elections";
import { seatHref, electionTotals, formatNumber, formatShort, isResultElection, leadingParties, loadResults, type ElectionResults, marginsInState, previousResult, seatWinner, statesOf } from "@/lib/results";
import { ECI_LISTS, loadNominations } from "@/lib/nominations";
import { partyColor } from "@/lib/party-colors";
import { hasBoard, plainTitle } from "@/lib/seat-board";
import { closestHref, upcomingDeck } from "@/lib/share/decks";
import { mainAddress } from "@/lib/site";
import { elections } from "@/records/elections";
import { heldByeElections } from "@/records/held-bye-elections";

interface PageProps { params: Promise<{ id: string }> }

export const revalidate = 3600;

export function generateStaticParams() {
  return elections.map((election) => ({ id: election.id }));
}

const find = (id: string) => elections.find((election) => election.id === id);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const election = find((await params).id);
  if (!election) return { title: "Election not found" };
  return {
    title: `${election.name} | Vote Better`,
    alternates: mainAddress(`/elections/${election.id}`),
    description: `${election.name}: ${election.polls.length ? "the schedule, with its sources" : "when its term ends, with the source"}${isResultElection(election.id) ? ", and every seat's result with its source" : ""}.`,
  };
}

// Who won the last one: before a poll to show what is at stake, and beside the new results to compare with.
function LastTime({ election, dated }: { election: Election; dated?: boolean }) {
  const last = previousResult(election);
  if (!last) return null;
  const top = leadingParties(last.parties);
  const others = last.parties.filter((party) => !top.includes(party));
  const rest = others.reduce((sum, party) => sum + party.seats, 0);
  const restShare = others.reduce((sum, party) => sum + (party.share ?? 0), 0);
  const share = (value: number | null) => (value === null ? "" : `${value.toFixed(1)}%`);
  const href = last.election.siteHref ?? `/elections/${last.election.id}`;
  return (
    <Part headingId="last-time-heading" title={dated ? `Last time, in ${last.election.countingOn!.slice(0, 4)}` : "Last time"} lead={<>Seats won and share of the vote in {last.election.name.replace(/^General Election to /, "the ")}, counted {formatDay(last.election.countingOn!)}.</>}>
      <ul className="d-rows two">
        {top.map((party) => (
          <li key={party.code} className="d-row">
            <Party color={partyColor(party.code)}>{party.name}</Party>{" "}
            <span className="side"><b className="over">{party.seats} {party.seats === 1 ? "seat" : "seats"}</b> {share(party.share)} of votes</span>
          </li>
        ))}
        {others.length > 0 && (
          <li className="d-row">
            <span>Others</span>{" "}
            <span className="side"><b className="over">{rest} {rest === 1 ? "seat" : "seats"}</b> {share(restShare)} of votes</span>
          </li>
        )}
      </ul>
      <p className="d-small mt-3">Vote share counts NOTA in the total, as ECI&apos;s party report does.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        {upcomingDeck(election) && <Button href={`/share/upcoming/${election.id}`}><span aria-hidden="true">↗</span> Share this on Instagram or YouTube</Button>}
        <Link href={href} className="b-link">Every seat&apos;s result, with its ECI source</Link>
      </div>
    </Part>
  );
}

const monthYear = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

// Before a poll: who won each seat last time, grouped by Lok Sabha seat so a voter finds their area fast.
// Once candidate lists or new results are on the page they come first, and this section is folded below them.
// Seats that held a bye-election since are marked: their results are not on the site, so the MLA may differ.
// A state small enough for a phone shows them as a board of tiles instead.
function LastWinners({ election, folded }: { election: Election; folded: boolean }) {
  const last = previousResult(election);
  if (!last) return null;
  const board = hasBoard(last.results);
  const year = last.election.countingOn!.slice(0, 4);
  const held = heldByeElections.filter((item) => election.states.includes(item.state) && item.countedOn > last.election.countingOn!)
    .sort((a, b) => a.countedOn.localeCompare(b.countedOn));
  const heldAt = new Map(held.map((item) => [`${item.state}/${item.seat}`, item]));
  const notices = [...new Map(held.map((item) => [item.source.title, item.source])).values()];
  const groups = new Map<string, { name: string; seats: typeof last.results.seats }>();
  for (const seat of last.results.seats) {
    const key = seat.parliament?.slug ?? seat.stateSlug;
    if (!groups.has(key)) groups.set(key, { name: seat.parliament?.name ?? seat.state, seats: [] });
    groups.get(key)!.seats.push(seat);
  }
  const ordered = [...groups.values()].sort((a, b) => (a.seats[0].number ?? 0) - (b.seats[0].number ?? 0));
  const title = board ? `All ${last.results.seats.length} seats, as they voted in ${year}` : `Who won each seat in ${year}`;
  const lead = board ? null : (
    <>
      {ordered.length > 1 ? "Grouped by Lok Sabha seat. " : ""}Tap a seat for every candidate and the votes.
      {held.length > 0
        ? <> <b>{held.length} {held.length === 1 ? "seat has" : "seats have"} voted again</b> in a bye-election since {year}, so the MLA there may have changed. {held.length === 1 ? "It is" : "They are"} marked below. ECI has taken down those results, so they are not on this site yet.</>
        : null}
    </>
  );
  const content = board ? <StateBoard results={last.results} countedOn={last.election.countingOn!} /> : (
    <>
      <SeatFilter target="winner-list" placeholder={`Type a seat, area or name, e.g. ${ordered[0].name}`} />
      <div id="winner-list" className="d-groups">
        {ordered.map((group) => {
          const count = group.seats.filter((seat) => heldAt.has(`${seat.state}/${seat.number}`)).length;
          return (
            <details key={group.name} data-state-group className="d-group">
              <summary>
                <span className="title">{group.name}</span> <span className="count">{group.seats.length} {group.seats.length === 1 ? "seat" : "seats"}</span>
                {count ? <> <span className="r-tag ml-2">{count} bye-election{count === 1 ? "" : "s"}</span></> : null}
              </summary>
              <ul className="d-rows two">
                {group.seats.map((seat) => {
                  const winner = seatWinner(seat);
                  const again = heldAt.get(`${seat.state}/${seat.number}`);
                  return (
                    <li key={seat.slug} data-search={`${seat.name} ${group.name} ${winner?.name ?? ""} ${winner ? last.results.parties[winner.party]?.name ?? winner.party : ""} ${winner?.party ?? ""} ${again ? "bye-election" : ""}`.toLocaleLowerCase("en-IN")}>
                      <SeatRow href={seatHref(seat, last.results.election.id)} name={seat.name}
                        line={winner ? <>{again ? `${year}: ` : ""}{winner.name}, <Party color={partyColor(winner.party)}>{winner.party}</Party></> : "No result"}
                        note={again && `Bye-election, counted ${monthYear(again.countedOn)}. MLA may have changed.`}
                        side={winner?.margin !== null && winner?.margin !== undefined ? <>by <b>{formatShort(winner.margin)}</b></> : null} />
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
      {notices.length > 0 && (
        <details className="d-more mt-3">
          <summary>{notices.length === 1 ? "The ECI notice that called this bye-election" : `The ${notices.length} ECI notices that called these bye-elections`}</summary>
          <ul className="d-lines">
            {notices.map((notice) => <li key={notice.title}><a href={notice.url} target="_blank" rel="noopener noreferrer" className="tap">{notice.title} ↗</a></li>)}
          </ul>
        </details>
      )}
    </>
  );
  if (folded) {
    return (
      <section className="mt-9" aria-labelledby="winners-heading">
        <details className="group/winners d-fold">
          <summary><h2 id="winners-heading" className="r-h2">{title}</h2></summary>
          {lead && <p className="d-lead mb-4">{lead}</p>}
          {content}
        </details>
      </section>
    );
  }
  if (board) return <section className="mt-8" aria-labelledby="winners-heading"><h2 id="winners-heading" className="b-h2">{title}</h2>{content}</section>;
  return <Part headingId="winners-heading" title={title} lead={lead}>{content}</Part>;
}

function Results({ election, results }: { election: Election; results: ElectionResults }) {
  const totals = electionTotals(results);
  const party = (code: string) => results.parties[code]?.name ?? code;
  const states = statesOf(results);
  const onBoard = hasBoard(results);
  const closest = onBoard ? closestHref(results.election.id, states[0].stateSlug) : null;
  return (
    <>
      <div className="mt-8">
        <Figures items={[
          ["Seats", formatNumber(results.seats.length)],
          ["Candidates", formatNumber(totals.candidates)],
          ["Turnout", totals.turnout === null ? "Not stated" : `${totals.turnout.toFixed(1)}%`],
          ["Closest seat", totals.closest ? `${totals.closest.seat.name}, ${formatNumber(totals.closest.margin)}` : "Not stated"],
        ]} />
      </div>
      {results.source.note && <p className="d-small mt-4">{results.source.note}</p>}

      {onBoard && (
        <section className="mt-10" aria-labelledby="seats-heading">
          <h2 id="seats-heading" className="b-h2">All {results.seats.length} seats</h2>
          <StateBoard results={results} countedOn={election.countingOn!} />
          {closest && <p className="mt-4"><Link href={closest} className="b-link">Share the closest fights in {states[0].state}</Link></p>}
        </section>
      )}
      {!onBoard && (
        <Part headingId="seats-heading" title="Every seat" lead="Grouped by state. The line under each state shows how close its seats were: each dot is a seat, further right is a wider win.">
          <SeatFilter target="seat-list" placeholder="Type a seat, state or winner, e.g. Jaipur" />
          <div id="seat-list" className="d-groups">
            {states.map((state) => {
              const closestInState = closestHref(results.election.id, state.stateSlug);
              const dots = marginsInState(results, state.stateSlug).map(({ seat, margin }) => ({ key: seat.slug, name: seat.name, margin }));
              return (
                <details key={state.stateSlug} data-state-group className="d-group">
                  <summary>
                    <span className="title">{state.state}</span> <span className="count">{state.seats.length} {state.seats.length === 1 ? "seat" : "seats"}</span>
                    {dots.length > 1 && <span className="mt-1 block"><MarginStrip dots={dots} state={state.state} compact /></span>}
                  </summary>
                  {closestInState && <p><Link href={closestInState} className="b-link">Share the closest fights in {state.state}</Link></p>}
                  <ul className="d-rows two">
                    {state.seats.map((seat) => {
                      const winner = seatWinner(seat);
                      return (
                        <li key={seat.slug} data-search={`${seat.name} ${seat.state} ${winner?.name ?? ""} ${winner ? party(winner.party) : ""}`.toLocaleLowerCase("en-IN")}>
                          <SeatRow href={seatHref(seat, results.election.id)} name={seat.name}
                            line={winner ? <>{winner.name}, <Party color={partyColor(winner.party)}>{winner.party}</Party></> : "No result"}
                            side={winner?.how === "unopposed" ? "Unopposed" : winner?.margin !== null && winner?.margin !== undefined ? <>by <b>{formatShort(winner.margin)}</b></> : null} />
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })}
          </div>
        </Part>
      )}
      <p className="d-small mt-6">
        Results: <a href={results.source.url} target="_blank" rel="noopener noreferrer">{results.source.authority}, {results.source.title} ↗</a>. {results.source.disclaimer}
        {election.id === "lok-sabha-2024" ? null : " Candidate profiles are available for 2024 only so far."}
      </p>
    </>
  );
}

export default async function ElectionPage({ params }: PageProps) {
  const { id } = await params;
  const election = find(id);
  if (!election) notFound();
  const today = todayIso();
  const status = electionStatus(election, today);
  const results = isResultElection(election.id) ? loadResults(election.id) : undefined;
  const declared = loadDeclared(election.id);
  const nominations = results || declared ? undefined : loadNominations(election.id);
  const last = results ? undefined : previousResult(election);
  const compare = !results && (Boolean(declared) || status !== "counted");
  const onBoard = results ? hasBoard(results) : Boolean(last && hasBoard(last.results));
  // Until there are candidates or new results to show, the board is the answer, so it comes first.
  const boardFirst = compare && onBoard && !nominations && !declared;
  // A state on the board has its count on the keys. Larger states and bye-elections list the seats instead.
  const count = declared && onBoard && last ? countBoard(declared, last.results, loadNominations(election.id)?.seats ?? [], election, today) : undefined;
  // The calendar alone says "Counted" from the next day, even while some seats are not declared.
  const unfinished = declared && status === "counted" && !(count ? count.settled : isSettled(declared, election, today));

  const tag = unfinished ? "Counting" : STATUS_LABEL[count?.settled ? "counted" : status];
  const page = (
    <>
      {onBoard ? (
        <>
          <nav className="b-crumbs" aria-label="Breadcrumb"><Link href="/elections"><span aria-hidden="true">←</span> All elections</Link></nav>
          <header className="mt-2">
            <p className="b-kicker">{BODY_LABEL[election.body]} · {election.seats ? `${formatNumber(election.seats)} seats` : election.states.join(", ")}</p>
            <h1 className="b-h1 mt-1">{plainTitle(election, status)}</h1>
            <p className="b-note">{election.name}{status === "due" ? null : <> · <b className="b-tag">{tag}</b></>}</p>
          </header>
        </>
      ) : (
        <>
          <Crumbs items={[{ href: "/elections", label: "Elections" }]} />
          <div className="mt-2">
            <Head kicker={`${BODY_LABEL[election.body]} · ${election.states.join(", ")}`} title={election.name}>
              <p className="d-meta flex flex-wrap items-center gap-x-4">
                <span className={`r-tag ${status === "polling" || status === "counting" || unfinished ? "on" : ""}`}>{tag}</span>
                {election.seats ? <span>{formatNumber(election.seats)} {election.seats === 1 ? "seat" : "seats"}</span> : null}
              </p>
            </Head>
          </div>
        </>
      )}

      {count && <CountBoard election={election} declared={declared!} count={count} today={today} />}
      {count && <LastTime election={election} dated />}
      {onBoard && !election.polls.length ? (
        <Status title="Dates not announced yet.">
          {election.termEndsOn ? `The current house's term ends in ${formatDay(election.termEndsOn)}. ` : ""}ECI usually announces dates four to six weeks before polling. Candidates can file only after that.{election.note ? ` ${election.note}` : ""}
        </Status>
      ) : (
        <Part headingId="schedule-heading" title="Schedule">
          {election.polls.length ? (
            <>
              <ScheduleTimeline election={election} today={today} />
              {election.polls.length > 1 && (
                <ol className="mt-5 grid gap-x-8 gap-y-1 sm:grid-cols-2">
                  {election.polls.map((poll) => <li key={poll.date}><b>{formatDay(poll.date)}</b>{poll.covers ? ` · ${poll.covers}` : ""}</li>)}
                </ol>
              )}
            </>
          ) : (
            <Gap title="Schedule not announced yet.">
              {election.termEndsOn ? `The current house's term ends in ${formatDay(election.termEndsOn)}. ` : ""}The Election Commission usually announces dates four to six weeks before polling. This page will show them once they are announced. Candidates can file only after that.
            </Gap>
          )}
          {election.note && <p className="mt-4 max-w-[44rem]">{election.note}</p>}
        </Part>
      )}

      {declared && !count && <DeclaredResults election={election} declared={declared} last={last?.results.seats} today={today} />}
      {compare && !nominations && !declared && election.polls.length > 0 && (
        <Gap title="Candidate lists are missing here." className="mt-9">
          This site has not read them from ECI yet. That does not mean nobody {today > election.polls.at(-1)!.date ? "stood" : "is standing"}.{" "}
          <a href={ECI_LISTS} target="_blank" rel="noopener noreferrer">See ECI&apos;s candidate lists ↗</a>
        </Gap>
      )}
      {boardFirst && <LastWinners election={election} folded={false} />}
      {compare && !count && <LastTime election={election} />}
      {nominations && <NominationSeats electionId={election.id} nominations={nominations} last={last && { id: last.results.election.id, seats: last.results.seats }} />}
      {compare && !boardFirst && !count && <LastWinners election={election} folded={Boolean(nominations ?? declared)} />}
      {results ? <Results election={election} results={results} /> : status === "counted" && !declared && (
        <Gap title="Results not collected on this site yet." className="mt-9">
          {election.resultsUrl ? <a href={election.resultsUrl} target="_blank" rel="noopener noreferrer">See them on the ECI results site ↗</a> : "They are on the Election Commission's results site."}
        </Gap>
      )}
      <Sources sources={election.sources} label="Sources for these dates" className="mt-8" />
    </>
  );
  // A state small enough for keys has its own page shape; other elections are laid out like the pages to read.
  return onBoard ? <Ballot className="mx-auto w-full max-w-[1100px] px-4 pb-14 pt-6 sm:px-6 sm:pt-10 lg:px-8">{page}</Ballot> : <Reading>{page}</Reading>;
}
