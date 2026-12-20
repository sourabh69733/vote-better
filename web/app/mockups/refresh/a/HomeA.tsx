"use client";

import Link from "next/link";
import { useState } from "react";
import type { MockRound, MockSeat, MockSource } from "../data";

type Seat = Pick<MockSeat, "number" | "name" | "slug" | "area" | "electors">;

const MARKS = ["Find your seat", "Read one result", "Open one source", "Share one slip", "Know the three steps to vote"];

// The voter slip: pick a state, pick a seat, and the slip prints. Finding a seat inks the first mark.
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
        <p className="rfa-lead">Fill in the slip. It tells you your seat, who stood there last time, and who is on the ballot once the list is out. Every figure names the official record it came from.</p>
      </div>
      <section className="rfa-home-ink" aria-labelledby="ink-heading">
          <h2 id="ink-heading" className="rfa-h2">Your ink marks</h2>
          <p className="rfa-note">Five small things to learn before you vote. Marks stay in this browser only, and they never score a politician.</p>
          <ul className="rfa-ink" aria-live="polite">
            {MARKS.map((mark, index) => {
              const done = index === 0 && seat !== null;
              return <li key={mark} data-done={done}><i aria-hidden="true" />{mark}<span className="rf-sr">{done ? ", done" : ", not done yet"}</span></li>;
            })}
          </ul>
      </section>

      <section className="rfa-sheet rfa-home-slip" aria-labelledby="slip-heading">
        <div className="rfa-slip-head"><span id="slip-heading">Your seat slip</span><span>Vote Better · not official</span></div>
        <div className="rfa-step">
          <p className="rfa-step-label" id="state-label">1 · Your state</p>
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
            <label className="rfa-step-label" htmlFor="rfa-seat">2 · Your seat, town or area</label>
            <input id="rfa-seat" className="rfa-input" type="search" autoComplete="off" placeholder="Try Panaji or South Goa" value={query} onChange={(event) => setQuery(event.target.value)} />
            <div className="rfa-seatlist" role="group" aria-label={`${shown.length} seats`}>
              {shown.map((item) => (
                <button key={item.slug} type="button" aria-pressed={seat?.slug === item.slug} onClick={() => setSeat(item)}>
                  <span className="mono">{item.number}</span>{item.name}<small>{item.area}</small>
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
                <dt>Seat</dt><dd>{seat.number} · {seat.name}</dd>
                <dt>State</dt><dd>Goa</dd>
                <dt>Lok Sabha</dt><dd>{seat.area}</dd>
                <dt>Voters</dt><dd>{seat.electors.toLocaleString("en-IN")} on the roll in 2022</dd>
                <dt>Votes next</dt><dd>By March 2027, dates not announced</dd>
              </dl>
              <p className="rfa-src">Source: <a href={source.url}>ECI, Goa 2022 report 10</a>. Term end: election calendar.</p>
              <p style={{ marginTop: 16 }}><Link className="rfa-btn" href={`/mockups/refresh/a/seat/${seat.slug}`}>Open my ballot <span aria-hidden="true">→</span></Link></p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
