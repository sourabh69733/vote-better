"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import Chips from "@/components/ballot/Chips";
import { isCalm } from "@/components/ballot/useCalm";
import { useFlip } from "@/components/ballot/useFlip";
import { remember, useAddress } from "@/components/election/boardAddress";
import { num, votes } from "@/lib/count";
import type { BoardParty, BoardSeat } from "@/lib/seat-board";
import { tileGroups, type TileView } from "@/lib/tile-order";

const VIEWS: readonly (readonly [TileView, string])[] = [["number", "Number"], ["close", "Closest"], ["turnout", "Turnout"], ["winner", "Winner"]];
const EXPLAIN: Record<TileView, string> = {
  number: "Each tile is one seat, with its seat number.",
  close: "The big number is the winning margin in votes, smallest first.",
  turnout: "The share of people on the voter list who voted, highest first.",
  winner: "Seats grouped by the party that won them.",
};
const never = () => () => {};

const about = (seat: BoardSeat, short: string) => [
  seat.margin === null ? "no winning margin in the official record" : `won by ${votes(seat.margin)}`, seat.turnout === null ? null : `${seat.turnout.toFixed(1)}% voted`,
  seat.winner && `${seat.winner}, ${short}, won`, seat.again && `voted again in ${seat.again}`,
].filter(Boolean).join(", ");

function Face({ seat, view, color }: { seat: BoardSeat; view: TileView; color?: string }) {
  if (view === "number") return <b className="solo">{seat.number}</b>;
  const figure = view === "close" ? seat.margin !== null && num(seat.margin) : seat.turnout !== null && `${seat.turnout.toFixed(1)}%`;
  return <><span>{seat.number}</span>{view !== "winner" ? <b>{figure || "n/a"}</b> : color ? <i className="b-dot" style={{ background: color }} /> : <b>n/a</b>}</>;
}

// Every seat as one small tile that can be sorted four ways. A picked seat stays violet through every order. The tiles
// are one set of radio buttons, so the keyboard needs one stop and the arrow keys, not a stop for each seat. Before the
// script runs, or without it, they are links to the seat pages.
export default function SeatTiles({ seats, parties, year }: { seats: BoardSeat[]; parties: BoardParty[]; year: string }) {
  const params = useAddress();
  const view = VIEWS.find(([key]) => key === params.get("tiles"))?.[0] ?? "number";
  const live = useSyncExternalStore(never, () => true, () => false);
  // Undefined until a seat is picked here. The address follows a moment later: arrow keys pick faster than a browser lets it change.
  const [picked, setPicked] = useState<string>();
  const mine = picked ?? params.get("seat") ?? "";
  const box = useRef<HTMLDivElement>(null);
  const flip = useFlip(box, view);
  const hold = useRef<number | null>(null);
  const id = useId();
  const bySlug = new Map(seats.map((seat) => [seat.slug, seat]));
  const byCode = new Map(parties.map((party) => [party.code, party]));
  const marked = bySlug.get(mine);
  const tileOf = (slug: string) => box.current?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(slug)}"]`);

  useEffect(() => {
    if (picked === undefined) return;
    const later = setTimeout(() => remember({ seat: picked || null }), 300);
    return () => clearTimeout(later);
  }, [picked]);

  // The line about the last seat closes as the new one opens. The tile just picked stays where it was, unless it or
  // its line would be off the screen or under the site's header: .b-tile input has that room as its scroll margin.
  useLayoutEffect(() => {
    const input = hold.current === null ? null : tileOf(mine)?.querySelector("input");
    if (input) {
      window.scrollBy({ top: input.getBoundingClientRect().top - hold.current!, behavior: "instant" });
      input.scrollIntoView({ block: "nearest", behavior: isCalm() || input.matches(":focus-visible") ? "instant" : "smooth" });
    }
    hold.current = null;
  }, [mine]);

  const pick = (slug: string) => { hold.current = tileOf(slug)?.querySelector("input")?.getBoundingClientRect().top ?? null; setPicked(slug); };
  const show = (slug: string) => tileOf(slug)?.scrollIntoView({ block: "center", behavior: isCalm() ? "instant" : "smooth" });

  return (
    <section aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="b-sub">Every seat, one tile</h3>
      <p className="b-note">This is not a map. Every tile is the same size because every seat elects one MLA, and where a tile sits says nothing about where the seat is. Or go to <a href="#by-name">every seat by name</a>.</p>
      <div className="b-needs-js">
        <label className="b-label" htmlFor={`${id}-mark`}>Mark your seat</label>
        <select id={`${id}-mark`} className="b-input" value={marked ? mine : ""} onChange={(event) => { setPicked(event.target.value); show(event.target.value); }}>
          <option value="">Pick a seat, or tap a tile</option>
          {seats.map((seat) => <option key={seat.slug} value={seat.slug}>{seat.number}. {seat.name}</option>)}
        </select>
        <p className="b-label" id={`${id}-sort`}>Sort the tiles by</p>
        <Chips tight labelId={`${id}-sort`} options={VIEWS} value={view} onChange={(next) => { flip(); remember({ tiles: next === "number" ? null : next }); }} />
        <p className="b-note" aria-live="polite">{EXPLAIN[view]}</p>
        {marked && <p className="b-note"><b>{marked.number}. {marked.name}</b> is violet. <button type="button" className="b-link" onClick={() => show(mine)}>Show it</button></p>}
      </div>
      <div ref={box} className="b-tiles" data-many={seats.length > 60 ? "" : undefined} role={live ? "radiogroup" : undefined} aria-label={live ? "Pick a seat" : undefined}>
        {tileGroups(seats, view).map((group) => {
          const party = group.party ? byCode.get(group.party) : undefined;
          return (
            <section key={group.key}>
              <h4 className="b-group">
                {party ? <span className="b-party"><i className="b-dot" style={{ background: party.color }} aria-hidden="true" />{group.label}</span> : group.label}
                <span>{group.slugs.length} {group.slugs.length === 1 ? "seat" : "seats"}</span>
              </h4>
              <ul>
                {group.slugs.flatMap((slug) => {
                  const seat = bySlug.get(slug)!;
                  const short = byCode.get(seat.party)?.short ?? seat.partyName;
                  const label = `${seat.number}. ${seat.name}: ${about(seat, short)}`;
                  const face = <Face seat={seat} view={view} color={seat.winner ? byCode.get(seat.party)?.color : undefined} />;
                  const on = slug === mine;
                  const tile = (
                    <li key={slug}>
                      {live ? (
                        <label className="b-tile" data-tile={slug} data-on={on ? "" : undefined}>
                          <input type="radio" name={`${id}-seat`} value={slug} checked={on} aria-label={label} onChange={() => pick(slug)} />{face}
                        </label>
                      ) : <a className="b-tile" href={seat.href} aria-label={label}>{face}</a>}
                    </li>
                  );
                  if (!on || !live) return [tile];
                  return [tile, (
                    <li key="about" className="about">
                      <strong>{seat.number}. {seat.name}</strong>
                      {seat.winner && <p>{seat.winner} ({short}) won in {year}.{seat.again && ` The seat voted again in ${seat.again}.`}</p>}
                      <p>{seat.margin === null ? "The official record gives no winning margin." : `Won by ${votes(seat.margin)}.`}{seat.didNotVote !== null && ` ${num(seat.didNotVote)} people on the voter list didn't vote.`}</p>
                      <a className="b-link" href={seat.href}>See the {seat.name} result</a>
                    </li>
                  )];
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
