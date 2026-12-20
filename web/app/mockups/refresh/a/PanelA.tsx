"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MockSeat } from "../data";

// The state as a control panel: one key per seat, with a lamp in the winner's party colour.
// "Counting day" replays 2022 to show how the panel fills: a seat is either counting or declared.
// There are no leads, so nothing shows for a seat until ECI declares it.
export default function PanelA({ seats }: { seats: MockSeat[] }) {
  const [mode, setMode] = useState<"result" | "counting">("result");
  const [declared, setDeclared] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState("");
  // A fixed, made-up order for the demo. Real seats are declared in whatever order counting ends.
  const order = useMemo(() => [...seats].sort((a, b) => ((a.number * 17) % 41) - ((b.number * 17) % 41)).map((seat) => seat.slug), [seats]);

  // The replay stops by itself at the last seat: it only runs while seats are left.
  const running = playing && declared < seats.length;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setDeclared((count) => count + 1), 450);
    return () => clearInterval(timer);
  }, [running]);

  const isDeclared = (seat: MockSeat) => mode === "result" || order.indexOf(seat.slug) < declared;
  const done = seats.filter(isDeclared);
  const tally = new Map<string, { code: string; color: string; seats: number }>();
  for (const seat of done) {
    const entry = tally.get(seat.winner.party) ?? { code: seat.winner.party, color: seat.winner.color, seats: 0 };
    entry.seats += 1;
    tally.set(seat.winner.party, entry);
  }
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (seat: MockSeat) => words.every((word) => `${seat.name} ${seat.area} ${seat.number}`.toLowerCase().includes(word));
  const areas = [...new Set(seats.map((seat) => seat.area))];

  return (
    <>
      <div className="rfa-toggle" role="group" aria-label="What the panel shows">
        <button type="button" aria-pressed={mode === "result"} onClick={() => { setMode("result"); setPlaying(false); }}>2022 result</button>
        <button type="button" aria-pressed={mode === "counting"} onClick={() => { setMode("counting"); setDeclared(0); }}>Counting day demo</button>
      </div>
      {mode === "counting" && (
        <p className="rfa-note">
          A replay of 2022 in a made-up order, to show how the panel fills on counting day. A seat lights up only when it is declared. Leads are never shown.{" "}
          <span style={{ display: "inline-flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button type="button" className="rfa-btn" disabled={declared >= seats.length} onClick={() => setDeclared((count) => count + 1)}>Declare next seat</button>
            <button type="button" className="rfa-btn plain" disabled={declared >= seats.length} onClick={() => setPlaying((value) => !value)}>{running ? "Pause" : "Play"}</button>
          </span>
        </p>
      )}
      <div className="rfa-tape" aria-live="polite">
        <p>{mode === "result" ? "Seats won, 2022" : `Declared ${done.length} of ${seats.length}`}</p>
        <ul>
          {[...tally.values()].sort((a, b) => b.seats - a.seats || a.code.localeCompare(b.code)).map((party) => (
            <li key={party.code}><span className="rfa-lamp" style={{ ["--lamp" as string]: party.color }} aria-hidden="true" />{party.code} {party.seats}</li>
          ))}
          {!done.length && <li>Nothing declared yet</li>}
        </ul>
      </div>
      <label className="rfa-step-label" htmlFor="rfa-find" style={{ display: "block", marginTop: 20 }}>Find your seat</label>
      <input id="rfa-find" className="rfa-input" type="search" autoComplete="off" placeholder="Seat name or area" value={query} onChange={(event) => setQuery(event.target.value)} style={{ maxWidth: 420 }} />
      {areas.map((area) => {
        const list = seats.filter((seat) => seat.area === area && match(seat));
        if (!list.length) return null;
        return (
          <section key={area} aria-label={`${area} seats`}>
            <h3 className="rfa-area" style={{ fontStretch: "100%" }}>{area} · {list.length} seats</h3>
            <div className="rfa-panel">
              {list.map((seat) => {
                const open = isDeclared(seat);
                return (
                  <Link key={seat.slug} href={`/mockups/refresh/a/seat/${seat.slug}`} className="rfa-key" data-state={open ? "declared" : "counting"}
                    data-fresh={mode === "counting" && order.indexOf(seat.slug) === declared - 1}>
                    <span className="n">{seat.number}</span>
                    <span className="name">{seat.name}</span>
                    <span className="who">
                      {open ? <><span className="rfa-lamp" style={{ ["--lamp" as string]: seat.winner.color }} aria-hidden="true" />{seat.winner.party}{seat.votedAgain ? " · voted again" : ""}</> : <><span className="rfa-lamp" aria-hidden="true" />Counting</>}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
