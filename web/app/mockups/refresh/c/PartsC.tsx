"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MockSeat } from "../data";

// Guess before you see: how many of every ten voters turned up. The game is about the data, never about a person.
export function GuessC({ turnout, polled, electors }: { turnout: number; polled: string; electors: string }) {
  const [guess, setGuess] = useState<number | null>(null);
  const answer = Math.round(turnout / 10);
  return (
    <>
      <div className="rfc-chips" role="group" aria-label="Your guess, out of ten">
        {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
          <button key={value} type="button" disabled={guess !== null} data-right={guess !== null && value === answer} onClick={() => setGuess(value)}>{value}</button>
        ))}
      </div>
      <div className="rfc-people" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => <i key={index} data-on={guess !== null && index < answer} style={{ ["--i" as string]: index }} />)}
      </div>
      <p className="rfc-text" aria-live="polite" style={{ minHeight: "4.6em" }}>
        {guess !== null && <><b>{guess === answer ? "Spot on." : `You said ${guess}.`} About {answer} in 10 voted:</b> {polled} of {electors} voters, a turnout of {turnout.toFixed(1)}%.</>}
      </p>
    </>
  );
}

// Type to find a seat, then open its story.
export function FindC({ seats, base }: { seats: Pick<MockSeat, "name" | "slug" | "number" | "area">[]; base: string }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = seats.filter((seat) => words.every((word) => `${seat.name} ${seat.area} ${seat.number}`.toLowerCase().includes(word)));
  return (
    <>
      <label className="rf-sr" htmlFor="rfc-find">Seat name or area</label>
      <input id="rfc-find" className="rfc-input" type="search" autoComplete="off" placeholder="Seat name or area" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="rfc-chips scroll" aria-live="polite">
        {shown.map((seat) => <Link key={seat.slug} href={`${base}/${seat.slug}`}>{seat.name}</Link>)}
        {!shown.length && <p className="rfc-text">No seat matches. Check the spelling.</p>}
      </div>
    </>
  );
}

// Forty dots, one per seat. "Replay" fills them one at a time, the way they will fill on counting day:
// a dot is hatched until its seat is declared. No leads.
export function WaffleC({ seats }: { seats: Pick<MockSeat, "slug" | "number" | "winner">[] }) {
  const [shown, setShown] = useState(seats.length);
  const sorted = useMemo(() => {
    const count = new Map<string, number>();
    for (const seat of seats) count.set(seat.winner.party, (count.get(seat.winner.party) ?? 0) + 1);
    return [...seats].sort((a, b) => count.get(b.winner.party)! - count.get(a.winner.party)! || a.winner.party.localeCompare(b.winner.party) || a.number - b.number);
  }, [seats]);
  const order = useMemo(() => [...seats].sort((a, b) => ((a.number * 17) % 41) - ((b.number * 17) % 41)).map((seat) => seat.slug), [seats]);
  const playing = shown < seats.length;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setShown((count) => count + 1), 260);
    return () => clearTimeout(timer);
  }, [playing, shown]);

  const out = (slug: string) => order.indexOf(slug) < shown;
  const tally = new Map<string, { code: string; color: string; seats: number }>();
  for (const seat of sorted) {
    if (!out(seat.slug)) continue;
    const entry = tally.get(seat.winner.party) ?? { code: seat.winner.party, color: seat.winner.color, seats: 0 };
    entry.seats += 1;
    tally.set(seat.winner.party, entry);
  }
  return (
    <>
      <div className="rfc-waffle" role="img" aria-label={`Seats won: ${[...tally.values()].map((party) => `${party.code} ${party.seats}`).join(", ")}`}>
        {sorted.map((seat) => <i key={seat.slug} data-off={!out(seat.slug)} data-fresh={playing && order.indexOf(seat.slug) === shown - 1} style={{ ["--c" as string]: out(seat.slug) ? seat.winner.color : undefined }} />)}
      </div>
      <div className="rfc-legend" aria-live="polite">
        {playing && <span>Declared {shown} of {seats.length}</span>}
        {[...tally.values()].sort((a, b) => b.seats - a.seats).map((party) => <span key={party.code}><i style={{ ["--c" as string]: party.color }} />{party.code} {party.seats}</span>)}
      </div>
      <div className="rfc-row">
        <button type="button" className="rfc-btn" disabled={playing} onClick={() => setShown(0)}>{playing ? "Filling…" : "Replay as counting day"}</button>
      </div>
    </>
  );
}

// Every card can be shared as it is. In the mockup the button only says what it would do.
export function ShareC({ what }: { what: string }) {
  const [said, setSaid] = useState(false);
  return (
    <div className="rfc-row">
      <button type="button" className="rfc-btn ghost" onClick={() => setSaid(true)}>Share this card ↗</button>
      <span className="rfc-src" style={{ marginTop: 0 }} aria-live="polite">{said ? `Mockup: this would save "${what}" as a 9:16 image with its source line.` : ""}</span>
    </div>
  );
}
