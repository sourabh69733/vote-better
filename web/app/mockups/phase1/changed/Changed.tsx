"use client";

import { useState } from "react";
import type { Move } from "@/lib/seat-changes";
import type { Flow } from "./flow";
import FlowPicture from "./FlowPicture";

export interface SeatLine { slug: string; name: string; number: number; winners: [string, string, string] }
const SPANS = ["2014 to 2019", "2019 to 2024"] as const;
const count = (value: number) => `${value} ${value === 1 ? "seat" : "seats"}`;

export default function Changed({ flow, moves, seats, names, colors }: { flow: Flow; moves: Move[]; seats: SeatLine[]; names: Record<string, string>; colors: Record<string, string> }) {
  // Either one seat or one move between two parties is lit, never both.
  const [seat, setSeat] = useState("");
  const [move, setMove] = useState("");
  const keyOf = (item: Move) => `${item.step}${item.from}>${item.to}`;
  const open = moves.find((item) => keyOf(item) === move);
  const lit = seat ? [seat] : open?.slugs ?? [];
  const bySlug = new Map(seats.map((item) => [item.slug, item]));
  const line = flow.lines.find((item) => item.slug === seat);
  const mine = bySlug.get(seat);
  const party = (code: string) => <span className="b-party"><i className="b-dot" style={{ background: colors[code] }} aria-hidden="true" />{names[code]}</span>;
  return (
    <section aria-label="Seat by seat">
      <label className="b-label" htmlFor="find-seat">Follow one seat</label>
      <select id="find-seat" className="b-input" value={seat} onChange={(event) => { setSeat(event.target.value); setMove(""); }}>
        <option value="">Pick one, or tap a line</option>
        {seats.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select>
      <p className="p1-said" style={{ minHeight: "3em" }} aria-live="polite">
        {mine && line ? <>{mine.name}: {[2014, 2019, 2024].map((year, step) => `${year} ${mine.winners[step]} (${names[line.parties[step]]})`).join(", ")}.</>
          : open ? `${count(open.slugs.length)} went from ${names[open.from]} to ${names[open.to]}, ${SPANS[open.step]}.`
            : "Each line is one seat. Dark lines changed party, pale lines didn't."}
      </p>
      <FlowPicture flow={flow} names={names} colors={colors} lit={lit} onSeat={(slug) => { setSeat(slug === seat ? "" : slug); setMove(""); }} />
      {SPANS.map((span, step) => (
        <section key={span}>
          <h2 className="b-group">{span} <span>{count(moves.filter((item) => item.step === step).reduce((sum, item) => sum + item.slugs.length, 0))} changed party</span></h2>
          <ul className="p1-moves">
            {moves.filter((item) => item.step === step).map((item) => {
              const on = keyOf(item) === move;
              return (
                <li key={keyOf(item)}>
                  <button type="button" aria-pressed={on} onClick={() => { setMove(on ? "" : keyOf(item)); setSeat(""); }}>
                    <span>{party(item.from)} <span aria-hidden="true">→</span><span className="sr-only">to</span> {party(item.to)}</span><b>{item.slugs.length}</b>
                  </button>
                  {on && <p>{item.slugs.map((slug) => bySlug.get(slug)!.name).join(", ")}</p>}
                </li>
              );
            })}
            {!moves.some((item) => item.step === step) && <li><p>No seat changed party.</p></li>}
          </ul>
        </section>
      ))}
    </section>
  );
}
