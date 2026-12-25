"use client";

import { useRef, useState } from "react";
import Chips from "@/components/ballot/Chips";
import type { BoardSeat } from "@/lib/seat-board";
import { tileGroups, type TileView } from "@/lib/tile-order";
import { num, votes } from "../num";
import { useFlip } from "@/components/ballot/useFlip";

export type Tile = Omit<BoardSeat, "area" | "times"> & { color: string; short: string };
const VIEWS: readonly (readonly [TileView, string])[] = [["number", "Number"], ["close", "Closest"], ["turnout", "Turnout"], ["winner", "Winner"]];

export function TileFace({ seat, view }: { seat: Tile; view: TileView }) {
  if (view === "number") return <b className="solo">{seat.number}</b>;
  return (
    <>
      <span>{seat.number}</span>
      {view === "winner" ? <i className="b-dot" style={{ background: seat.color }} />
        : <b>{view === "close" ? (seat.margin === null ? "?" : num(seat.margin)) : seat.turnout === null ? "?" : `${seat.turnout.toFixed(1)}%`}</b>}
    </>
  );
}

const about = (seat: Tile) => [seat.margin === null ? null : `won by ${votes(seat.margin)}`, seat.turnout === null ? null : `${seat.turnout.toFixed(1)}% voted`, seat.winner ? `won by ${seat.winner}, ${seat.short}` : null].filter(Boolean).join(", ");

export default function Tiles({ seats, year }: { seats: Tile[]; year: number }) {
  const [view, setView] = useState<TileView>("number");
  const [mine, setMine] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const remember = useFlip(box, view);
  const bySlug = new Map(seats.map((seat) => [seat.slug, seat]));
  const seat = bySlug.get(mine);
  return (
    <section aria-label="Every seat">
      <label className="b-label" htmlFor="find-seat">Find your seat</label>
      <select id="find-seat" className="b-input" value={mine} onChange={(event) => setMine(event.target.value)}>
        <option value="">Pick one, or tap a tile</option>
        {seats.map((item) => <option key={item.slug} value={item.slug}>{item.number}. {item.name}</option>)}
      </select>
      <Chips label="Arrange the seats by" options={VIEWS} value={view} onChange={(next) => { remember(); setView(next); }} tight />
      <div ref={box} className="p1-tiles" data-many={seats.length > 60 ? "" : undefined}>
        {tileGroups(seats, view).map((group) => (
          <section key={group.key}>
            <h2>
              {group.party !== undefined ? <span className="b-party"><i className="b-dot" style={{ background: bySlug.get(group.slugs[0])!.color }} aria-hidden="true" />{group.label}</span> : group.label}
              <small>{group.slugs.length} {group.slugs.length === 1 ? "seat" : "seats"}</small>
            </h2>
            <ul>
              {group.slugs.map((slug) => {
                const item = bySlug.get(slug)!;
                return (
                  <li key={slug}>
                    <button type="button" className="p1-tile" data-tile={slug} aria-pressed={slug === mine} aria-label={`${item.number}. ${item.name}: ${about(item)}`} onClick={() => setMine(slug === mine ? "" : slug)}>
                      <TileFace seat={item} view={view} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="p1-mine" aria-live="polite">
        {seat ? (
          <>
            <strong><i aria-hidden="true" />{seat.number}. {seat.name}</strong>
            <p>{seat.margin === null ? "Margin not known." : `Won by ${votes(seat.margin)}.`} {seat.didNotVote !== null && `${num(seat.didNotVote)} people on the voter list didn't vote.`}</p>
            <p>{seat.winner} ({seat.short}) won in {year}.{seat.again && ` It voted again in ${seat.again}.`} <a className="underline underline-offset-4 font-bold" href={seat.href}>Seat page</a></p>
          </>
        ) : <p>Pick your seat and it turns violet. Then rearrange the state and watch where it goes.</p>}
      </div>
    </section>
  );
}
