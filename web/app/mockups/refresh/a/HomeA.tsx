"use client";

import Link from "next/link";
import { useState } from "react";
import type { MockRound, MockSeat, MockSource } from "../data";

type Seat = Pick<MockSeat, "number" | "name" | "slug" | "area" | "electors">;

const MARKS = ["Find your seat", "Read one result", "Open one source", "Share one slip", "Know the three steps to vote"];

// The voter slip: pick a state, pick a seat, and the slip prints. It is the first thing to do on the page.
export default function HomeA({ rounds, seats, source }: { rounds: MockRound[]; seats: Seat[]; source: MockSource }) {
  const [state, setState] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [seat, setSeat] = useState<Seat | null>(null);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = seats.filter((item) => words.every((word) => `${item.name} ${item.area} ${item.number}`.toLowerCase().includes(word)));

  return (
    <div className="rfa-home">
      <div className="rfa-home-head">
        <p className="rfa-kicker">Five states vote in early 2027</p>
        <h1 className="rfa-h1">Know your ballot before the booth.</h1>
        <p className="rfa-lead">Pick your state and seat. See who stood there last time, and who is on the ballot once the list is out.</p>
      </div>
      <section className="rfa-sheet rfa-home-slip" aria-labelledby="slip-heading">
        <div className="rfa-slip-head"><h2 id="slip-heading">Find your seat</h2><span>Vote Better · not official</span></div>
        <div className="rfa-step">
          <p className="rfa-label" id="state-label">1. Your state</p>
          <div className="rfa-chips" role="group" aria-labelledby="state-label">
            {rounds.map((round) => (
              <button key={round.id} type="button" className="rfa-chip" aria-pressed={state === round.state} disabled={round.state !== "Goa"}
                title={round.state === "Goa" ? undefined : "Only Goa opens in this mockup"} onClick={() => setState(round.state)}>
                {round.state}
              </button>
            ))}
          </div>
          <p className="rfa-note">Only Goa opens in this mockup.</p>
        </div>
        {state && (
          <div className="rfa-step">
            <label className="rfa-label" htmlFor="rfa-seat">2. Your seat or area</label>
            <input id="rfa-seat" className="rfa-input" type="search" autoComplete="off" placeholder="Try Panaji or South Goa" value={query} onChange={(event) => setQuery(event.target.value)} />
            <div className="rfa-seatlist" role="group" aria-label={`${shown.length} seats`}>
              {shown.map((item) => (
                <button key={item.slug} type="button" aria-pressed={seat?.slug === item.slug} onClick={() => setSeat(item)}>
                  <span className="n">{item.number}</span>{item.name}<small>{item.area}</small>
                </button>
              ))}
              {!shown.length && <p className="rfa-note" style={{ padding: 12 }}>No seat matches. Check the spelling.</p>}
            </div>
          </div>
        )}
        {seat && (
          <div className="rfa-perf rfa-print" key={seat.slug}>
            <div className="rfa-printed" aria-live="polite">
              <dl>
                <dt>Your seat</dt><dd className="big">{seat.name}</dd>
                <dt>Where</dt><dd>Goa assembly, seat {seat.number}, in {seat.area}</dd>
                <dt>Voters</dt><dd>{seat.electors.toLocaleString("en-IN")} on the voter list in 2022</dd>
                <dt>Votes next</dt><dd>In 2027, dates not announced</dd>
              </dl>
              <p className="rfa-src">Source: <a href={source.url}>ECI, Goa 2022 report 10</a>.</p>
              <p style={{ marginTop: 16 }}><Link className="rfa-btn" href={`/mockups/refresh/a/seat/${seat.slug}`}>See who stood in {seat.name} <span aria-hidden="true">→</span></Link></p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// Small things to learn before voting. They sit below the calendar: finding the seat comes first.
export function InkA() {
  return (
    <section className="rfa-section" aria-labelledby="ink-heading">
      <h2 id="ink-heading" className="rfa-h2">Your ink marks</h2>
      <p className="rfa-note">Five small things to learn before you vote. They stay in this browser, and they never score a politician.</p>
      <ul className="rfa-ink">{MARKS.map((mark) => <li key={mark}><i aria-hidden="true" />{mark}<span className="rf-sr">, not done yet</span></li>)}</ul>
    </section>
  );
}
