"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MockParty, MockSeat } from "../data";
import { shortParty } from "./party-names";

type Show = "won" | "close" | "turnout" | "gap";

const SHOW: readonly (readonly [Show, string])[] = [["won", "Who won"], ["close", "How close"], ["turnout", "Turnout"], ["gap", "Didn't vote"]];

// One extra order for each number, named by what comes first. Seats are put in order, never people or parties.
const SORT: Record<Show, { label: string; by: (a: MockSeat, b: MockSeat) => number }> = {
  won: { label: "A to Z", by: (a, b) => a.name.localeCompare(b.name) },
  close: { label: "Closest first", by: (a, b) => a.margin - b.margin },
  turnout: { label: "Lowest turnout first", by: (a, b) => a.turnout - b.turnout },
  gap: { label: "Most people first", by: (a, b) => (b.gap?.didNotVote ?? -1) - (a.gap?.didNotVote ?? -1) },
};

const EXPLAIN: Record<Show, string> = {
  won: "", close: "The winning margin: how many more votes the winner had than the next candidate.",
  turnout: "Votes cast, as a share of the people on the voter list.",
  gap: "People on the voter list who didn't vote, beside the winning margin. Voter lists can include people who have died or moved away.",
};

const num = (value: number) => value.toLocaleString("en-IN");

// Every seat as a white key. What you pick is printed on the keys as a number: nothing is filled with colour.
// "Counting day" replays 2022 to show how the keys fill: a seat is either counting or declared, and no lead is shown.
export default function PanelA({ seats, parties, gaps }: { seats: MockSeat[]; parties: MockParty[]; gaps: { larger: number; known: number } }) {
  const [show, setShow] = useState<Show>("won");
  const [sorted, setSorted] = useState(false);
  const [demo, setDemo] = useState(false);
  const [declared, setDeclared] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState("");
  // A fixed, made-up order for the demo. Real seats are declared in whatever order counting ends.
  const order = useMemo(() => [...seats].sort((a, b) => ((a.number * 17) % 41) - ((b.number * 17) % 41)).map((seat) => seat.slug), [seats]);

  // The replay stops by itself at the last seat: it only runs while seats are left.
  const running = demo && playing && declared < seats.length;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setDeclared((count) => count + 1), 450);
    return () => clearInterval(timer);
  }, [running]);

  const isDeclared = (seat: MockSeat) => !demo || order.indexOf(seat.slug) < declared;
  const done = seats.filter(isDeclared);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = seats.filter((seat) => words.every((word) => `${seat.name} ${seat.area} ${seat.number}`.toLowerCase().includes(word)));
  const bySeat = demo || !sorted;
  const groups = bySeat ? [...new Set(found.map((seat) => seat.area))].map((area) => ({ name: area, seats: found.filter((seat) => seat.area === area) }))
    : [{ name: SORT[show].label, seats: [...found].sort(SORT[show].by) }];

  function pick(next: Show) {
    setShow(next);
    setSorted(false);
  }
  function printed(seat: MockSeat) {
    if (!isDeclared(seat)) return <span className="line">Counting</span>;
    if (demo || show === "won") return <span className="line rfa-party"><i style={{ background: seat.winner.color }} aria-hidden="true" />{shortParty(seat.winner.party, seat.winner.partyName)}</span>;
    if (show === "close") return <span className="line"><b>{num(seat.margin)}</b> {seat.margin === 1 ? "vote" : "votes"}</span>;
    if (show === "turnout") return <span className="line"><b>{seat.turnout.toFixed(1)}%</b></span>;
    return <span className="line">{seat.gap ? <><b>{num(seat.gap.didNotVote)}</b>{seat.times && <small>{seat.times} the margin</small>}</> : "Not known"}</span>;
  }

  return (
    <>
      {!demo && (
        <>
          <p className="rfa-fact">
            In <b>{gaps.larger} of {gaps.known} seats</b>, more people on the voter list didn&apos;t vote than the number of votes that decided the seat.{" "}
            <button type="button" className="rfa-link" onClick={() => { setShow(show === "gap" ? "won" : "gap"); setSorted(false); }}>{show === "gap" ? "Show who won" : "Show each seat"}</button>
          </p>
          <p className="rfa-label" id="show-label">Show on each seat</p>
          <div className="rfa-chips tight" role="group" aria-labelledby="show-label">
            {SHOW.map(([key, label]) => <button key={key} type="button" className="rfa-chip" aria-pressed={show === key} onClick={() => pick(key)}>{label}</button>)}
          </div>
          {EXPLAIN[show] && <p className="rfa-note" aria-live="polite">{EXPLAIN[show]}</p>}
        </>
      )}
      {demo && (
        <div className="rfa-fact">
          <p><b>Counting day demo.</b> This replays 2022 in a made-up order. A seat shows a winner only once it is declared. Leads are never shown.</p>
          <div className="rfa-chips">
            <button type="button" className="rfa-btn" aria-disabled={declared >= seats.length} onClick={() => setDeclared((count) => Math.min(seats.length, count + 1))}>Declare next seat</button>
            <button type="button" className="rfa-chip" aria-disabled={declared >= seats.length} onClick={() => setPlaying((value) => !value)}>{running ? "Pause" : "Play"}</button>
          </div>
        </div>
      )}

      {(demo || show === "won") && (
        <div className="rfa-tape" aria-live="polite">
          <p className="rfa-label">{demo ? `${done.length} of ${seats.length} seats declared` : "Seats won in 2022"}</p>
          {done.length ? (
            <ul>
              {parties.map((party) => ({ ...party, seats: done.filter((seat) => seat.winner.party === party.code).length })).filter((party) => party.seats > 0).map((party) => (
                <li key={party.code} className="rfa-party"><i style={{ background: party.color }} aria-hidden="true" />{party.code === "IND" ? "Independents" : shortParty(party.code, party.name)} <b>{party.seats}</b></li>
              ))}
            </ul>
          ) : <p>Nothing declared yet.</p>}
          {!demo && (
            <details>
              <summary>Full party names</summary>
              <dl>{parties.filter((party) => party.code !== "IND").map((party) => <div key={party.code}><dt>{shortParty(party.code, party.name)}</dt><dd>{party.name}</dd></div>)}</dl>
            </details>
          )}
        </div>
      )}
      <button type="button" className="rfa-link" onClick={() => { setDemo(!demo); setDeclared(0); setPlaying(false); }}>{demo ? "Back to the 2022 result" : "See how counting day will look"}</button>

      <label className="rfa-label" htmlFor="rfa-find">Find your seat</label>
      <input id="rfa-find" className="rfa-input" type="search" autoComplete="off" placeholder="Seat name or area" value={query} onChange={(event) => setQuery(event.target.value)} />
      {!demo && (
        <>
          <p className="rfa-label" id="sort-label">Order</p>
          <div className="rfa-chips" role="group" aria-labelledby="sort-label">
            <button type="button" className="rfa-chip" aria-pressed={!sorted} onClick={() => setSorted(false)}>Seat number</button>
            <button type="button" className="rfa-chip" aria-pressed={sorted} onClick={() => setSorted(true)}>{SORT[show].label}</button>
          </div>
        </>
      )}
      {!found.length && <p className="rfa-note" role="status">No seat matches. Check the spelling.</p>}
      {groups.map((group) => (
        <section key={group.name} aria-label={`${group.name}, ${group.seats.length} seats`}>
          <h3 className="rfa-area">{group.name} <span>{group.seats.length} {group.seats.length === 1 ? "seat" : "seats"}</span></h3>
          <div className="rfa-panel">
            {group.seats.map((seat) => (
              <Link key={seat.slug} href={`/mockups/refresh/a/seat/${seat.slug}`} className="rfa-key" data-state={isDeclared(seat) ? "declared" : "counting"} data-fresh={demo && order.indexOf(seat.slug) === declared - 1}>
                <span className="n">{seat.number}</span>
                <span className="name">{seat.name}</span>
                {printed(seat)}
                {seat.votedAgain && !demo && <span className="again">Voted again since</span>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
