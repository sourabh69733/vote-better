"use client";

import Link from "next/link";
import { useId, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";

import MarginBars from "@/components/election/MarginBars";
import { ChipRow } from "@/components/ui";
import { GAP_STEPS, scaleSteps, STEPS, textOn, tileLook } from "@/lib/board-look";
import type { BoardParty, BoardSeat, Lens } from "@/lib/seat-board";

const LENSES = [["won", "Who won"], ["close", "How close"], ["turnout", "Turnout"], ["gap", "Didn't vote"], ["count", "Candidates"]] as const;
const ENDS: Record<"close" | "turnout" | "count", [string, string]> = { close: ["Wide win", "Close"], turnout: ["Fewer voted", "More voted"], count: ["Fewer stood", "More stood"] };

const num = (value: number) => value.toLocaleString("en-IN");
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
// A long word such as Hargobindpur is set smaller, so a tile on a narrow phone does not break it in two.
const longest = (name: string) => Math.max(...name.split(/[\s-]+/).map((word) => word.length));

// What the board shows is kept in the address, so a view can be sent to someone else.
const CHANGED = "vb-board";
function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(CHANGED, update);
  return () => { window.removeEventListener("popstate", update); window.removeEventListener(CHANGED, update); };
}
function remember(key: "show" | "seat", value: string | null) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(CHANGED));
}

// A state as a board of equal tiles, one per seat. The buttons above recolour the same board.
export default function SeatBoard({ seats, parties, gaps, state, year }: { seats: BoardSeat[]; parties: BoardParty[]; gaps: { larger: number; known: number }; state: string; year: string }) {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const params = new URLSearchParams(search);
  const lens: Lens = LENSES.find(([key]) => key === params.get("show"))?.[0] ?? "won";
  const picked = seats.find((seat) => seat.slug === params.get("seat"));
  const [query, setQuery] = useState("");
  const open = useRef<HTMLAnchorElement>(null);
  const tiles = useRef<HTMLDivElement>(null);
  const id = useId();

  const colors = new Map(parties.map((party) => [party.code, party.color]));
  const steps = (lens === "won" || lens === "gap" ? new Map<string, number>() : scaleSteps(seats, lens));
  const byMargin = seats.filter((seat) => seat.margin !== null).sort((a, b) => a.margin! - b.margin!);
  const margins = byMargin.map((seat) => seat.margin!);
  const areas = [...new Set(seats.map((seat) => seat.area))];
  const won = parties.reduce((sum, party) => sum + party.seats, 0);
  const again = seats.filter((seat) => seat.again).length;
  const majority = Math.floor(seats.length / 2) + 1;

  const words = query.toLocaleLowerCase("en-IN").split(/\s+/).filter(Boolean);
  const matches = (seat: BoardSeat) => {
    const text = `${seat.number} ${seat.name} ${seat.area} ${seat.winner ?? ""} ${seat.partyName} ${seat.party}`.toLocaleLowerCase("en-IN");
    return words.every((word) => text.includes(word));
  };
  const found = words.length ? seats.filter(matches) : seats;

  // A click made with the keyboard moves on to the seat's card, which sits after all the tiles.
  function pick(seat: BoardSeat, event?: MouseEvent) {
    remember("seat", seat.slug);
    if (event?.detail === 0) requestAnimationFrame(() => open.current?.focus());
  }
  function close() {
    const tile = picked && tiles.current?.querySelector<HTMLButtonElement>(`[data-slug="${picked.slug}"]`);
    remember("seat", null);
    tile?.focus({ preventScroll: true });
  }
  const at = picked ? byMargin.indexOf(picked) : -1;

  return (
    <div>
      {gaps.known > 0 && (
        <p className="mb-5 rounded-[18px] border-2 border-ink bg-pop px-4 py-3 text-[15px] leading-6 text-ink">
          In <b>{gaps.larger} of {gaps.known} seats</b>{gaps.known < seats.length ? " with figures" : ""}, more people on the voter list didn&apos;t vote than the number of votes that decided the seat.{" "}
          <button type="button" onClick={() => remember("show", lens === "gap" ? null : "gap")} className="min-h-6 font-extrabold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-you">{lens === "gap" ? "Show who won" : "Show this on the board"}</button>
        </p>
      )}
      <ChipRow label="Colour the board by" options={LENSES} value={lens} onChange={(next) => remember("show", next === "won" ? null : next)} />

      <div className="mt-4 text-sm" aria-live="polite">
        {lens === "won" && (
          <>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 font-bold">
              {parties.map((party) => (
                <li key={party.code} className="inline-flex items-center gap-1.5">
                  <i className="h-3.5 w-3.5 rounded border-[1.5px] border-ink" style={{ background: party.color }} aria-hidden="true" />
                  <abbr title={party.name} className="no-underline">{party.code}</abbr> {party.seats}
                </li>
              ))}
            </ul>
            <div className="relative mt-3 h-6" aria-hidden="true">
              <div className="flex h-full overflow-hidden rounded-full border-2 border-ink bg-track">{parties.map((party) => <i key={party.code} className="h-full border-r-[1.5px] border-ink last:border-r-0" style={{ width: `${(party.seats / seats.length) * 100}%`, background: party.color }} />)}</div>
              <i className="absolute -inset-y-1.5 border-l-2 border-dashed border-ink" style={{ left: `${(majority / seats.length) * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">{won === seats.length ? `Seats won in ${year}.` : `Seats won in ${year}, ${won} of ${seats.length} known.`} The dashed line is {majority} seats, a majority.</p>
          </>
        )}
        {lens === "gap" && (
          <>
            <p className="font-bold text-ink">People on the voter list who didn&apos;t vote, as a number of times the winning margin</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 font-bold">
              {["Fewer than the margin", "Up to 5 times it", "5 times or more"].map((text, index) => (
                <li key={text} className="inline-flex items-center gap-1.5"><i className="h-3.5 w-3.5 rounded border-[1.5px] border-ink" style={{ background: GAP_STEPS[index] }} aria-hidden="true" />{text}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">Voter lists can include people who have died or moved away.</p>
          </>
        )}
        {(lens === "close" || lens === "turnout" || lens === "count") && (
          <>
            <p className="flex items-center gap-2 font-bold">
              {ENDS[lens][0]}
              <span className="inline-flex gap-1" aria-hidden="true">{STEPS.map((step) => <i key={step} className="h-3.5 w-5 rounded border-[1.5px] border-ink" style={{ background: step }} />)}</span>
              {ENDS[lens][1]}
            </p>
            <p className="mt-2 text-xs text-muted">{lens === "close" ? "The number is the winning margin in votes." : lens === "turnout" ? "The number is votes cast as a share of the voter list." : "The number is how many candidates stood."}</p>
          </>
        )}
      </div>

      <div className="mt-5 max-w-xl">
        <label htmlFor={id} className="text-sm font-bold text-ink">Find your seat</label>
        <input id={id} type="search" autoComplete="off" value={query} placeholder={`Seat, area or name, e.g. ${areas[0]}`}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && found.length) { pick(found[0]); requestAnimationFrame(() => open.current?.focus()); } }}
          className="mt-2 min-h-12 w-full rounded-full border-2 border-ink bg-white px-5 text-base text-ink focus:outline-3 focus:outline-offset-2 focus:outline-you" />
        <p className="mt-1.5 min-h-5 text-sm text-muted" aria-live="polite">{!words.length ? "" : found.length ? `${found.length} ${found.length === 1 ? "seat matches" : "seats match"}` : "Nothing matches. Check the spelling."}</p>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-6">
        <div ref={tiles}>
          {areas.map((area) => {
            const shown = found.filter((seat) => seat.area === area);
            if (!shown.length) return null;
            return (
              <section key={area} aria-label={`${area}, ${shown.length} ${shown.length === 1 ? "seat" : "seats"}`} className="mt-4 first:mt-1">
                {areas.length > 1 && <h3 className="font-sans! text-xs font-extrabold uppercase tracking-[0.12em] text-muted">{area}</h3>}
                <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6 sm:gap-2 md:grid-cols-7">
                  {shown.map((seat) => {
                    const look = tileLook(seat, lens, steps, colors);
                    return (
                      <button key={seat.slug} type="button" data-slug={seat.slug} aria-pressed={seat === picked} onClick={(event) => pick(seat, event)}
                        style={look.background ? { background: look.background, color: textOn(look.background) } : undefined}
                        className={`relative flex aspect-square flex-col justify-between overflow-hidden rounded-[13px] border-2 p-1.5 text-left focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-you motion-safe:hover:-translate-y-0.5 ${look.background ? "border-ink" : "border-dashed border-line-strong bg-surface text-muted"} ${seat === picked ? "z-10 outline-4 outline-offset-2 outline-you" : ""}`}>
                        <span className="text-[11px] font-extrabold leading-none" aria-hidden="true">{seat.number}</span>
                        <span className={`font-bold leading-[1.1] [overflow-wrap:anywhere] ${longest(seat.name) > 11 ? "text-[8.5px] tracking-[-0.03em] sm:text-[11px]" : longest(seat.name) > 8 ? "text-[9.5px] tracking-[-0.02em] sm:text-[11px]" : "text-[11px]"}`}>{seat.name}</span>
                        <span className={`font-display font-extrabold leading-none ${look.text.length > 6 ? "text-[10.5px] tracking-[-0.02em]" : "text-[15px]"}`}>{look.text}</span>
                        {seat.again && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-white bg-you"><span className="sr-only">Voted again in {seat.again}</span></span>}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <p className="mt-3 text-xs leading-5 text-muted">
            One tile is one seat, in seat number order{areas.length > 1 ? " and grouped by Lok Sabha seat" : ""}. This is not a map.
          </p>
          {again > 0 && (
            <p className="mt-2 text-sm leading-6 text-body">
              <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-you" aria-hidden="true" /><span className="font-semibold text-you">{again} {again === 1 ? "seat has" : "seats have"} voted again</span> in a bye-election since {year}, so the MLA there may have changed. A violet dot marks {again === 1 ? "it" : "them"}. ECI has taken down those results, so they are not on this site yet.
            </p>
          )}
        </div>

        <aside aria-label="The seat you picked" aria-live="polite" className="sticky bottom-3 z-20 mt-4 lg:bottom-auto lg:top-24 lg:mt-1"
          onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
          {picked ? (
            <div className="rounded-[20px] border-2 border-ink bg-surface p-4 shadow-[0_5px_0_var(--color-ink)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">Seat {picked.number} · {picked.area}</p>
                  <p className="font-display text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">{picked.name}</p>
                </div>
                <button type="button" onClick={close} aria-label={`Close ${picked.name}`} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl text-muted hover:bg-track focus-visible:outline-3 focus-visible:outline-you"><span aria-hidden="true">×</span></button>
              </div>
              {picked.winner
                ? <p className="mt-1 flex items-start gap-2 text-sm text-body"><i className="mt-1 h-3 w-3 shrink-0 rounded-[3px] border-[1.5px] border-ink" style={{ background: colors.get(picked.party) }} aria-hidden="true" /><span>{picked.again ? `Won in ${year}: ` : ""}<b className="text-ink">{picked.winner}</b>, {picked.partyName}</span></p>
                : <p className="mt-1 text-sm text-body">No result on this site.</p>}
              {picked.again && <p className="mt-1 text-xs font-bold text-you">Voted again in a bye-election, {picked.again}. The MLA may have changed.</p>}
              <dl className="mt-3 grid grid-cols-3 gap-2">
                {[["Won by", picked.margin === null ? "Not known" : num(picked.margin)], ["Turnout", picked.turnout === null ? "Not known" : `${picked.turnout.toFixed(1)}%`], ["Didn't vote", picked.didNotVote === null ? "Not known" : num(picked.didNotVote)]].map(([label, value]) => (
                  <div key={label}><dt className="text-[11px] font-bold text-muted">{label}</dt><dd className="font-display text-base font-extrabold tabular-nums text-ink">{value}</dd></div>
                ))}
              </dl>
              <Link ref={open} href={picked.href} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-you">Open {picked.name} <span aria-hidden="true">→</span></Link>
            </div>
          ) : (
            <p className="hidden rounded-[20px] border-2 border-dashed border-line-strong p-4 text-sm leading-6 text-body lg:block">Tap a tile to see who won that seat, by how much and how many voted.</p>
          )}
        </aside>
      </div>

      {margins.length > 1 && (
        <div className="mt-8">
          <h3 className="text-xl font-extrabold tracking-[-0.025em] text-ink">How close was each seat?</h3>
          <p id={`${id}-strip`} className="mt-1 text-sm text-muted">One bar per seat, the closest on the left. Slide to pick a seat.</p>
          <MarginBars margins={margins} marked={at < 0 ? null : at} className="mt-3 h-20 w-full" />
          <input type="range" min={0} max={margins.length - 1} step={1} value={at < 0 ? 0 : at} onChange={(event) => pick(byMargin[Number(event.target.value)])}
            aria-label="Seats from the closest to the widest win" aria-describedby={`${id}-strip`}
            aria-valuetext={picked && at >= 0 ? `${picked.name}, won by ${num(picked.margin!)} votes, ${ordinal(at + 1)} closest of ${margins.length}` : "No seat picked"}
            className="h-11 w-full cursor-pointer accent-you focus-visible:outline-3 focus-visible:outline-you" />
          <p className="flex justify-between gap-4 text-xs font-bold text-muted">
            <span>{byMargin[0].name}, {num(margins[0])} {margins[0] === 1 ? "vote" : "votes"}</span>
            <span className="text-right">{byMargin.at(-1)!.name}, {num(margins.at(-1)!)}</span>
          </p>
          {picked && at >= 0 && <p className="mt-2 text-sm text-body"><b className="text-ink">{picked.name}</b> was won by {num(picked.margin!)} votes, the {ordinal(at + 1)} closest of {margins.length} in {state}.</p>}
        </div>
      )}
    </div>
  );
}
