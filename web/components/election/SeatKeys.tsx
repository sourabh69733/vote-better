"use client";

import { useId, useState, useSyncExternalStore } from "react";

import Chips from "@/components/ballot/Chips";
import Key from "@/components/ballot/Key";
import type { BoardParty, BoardSeat } from "@/lib/seat-board";

type View = "won" | "close" | "turnout" | "gap";

const VIEWS = [["won", "Who won"], ["close", "How close"], ["turnout", "Turnout"], ["gap", "Didn't vote"]] as const;

// One extra order for each view, named by what comes first. Seats are put in order, never people or parties.
const ORDER: Record<View, { label: string; by: (a: BoardSeat, b: BoardSeat) => number }> = {
  won: { label: "A to Z", by: (a, b) => a.name.localeCompare(b.name, "en-IN") },
  close: { label: "Closest first", by: (a, b) => (a.margin ?? Infinity) - (b.margin ?? Infinity) },
  turnout: { label: "Lowest turnout first", by: (a, b) => (a.turnout ?? Infinity) - (b.turnout ?? Infinity) },
  gap: { label: "Most people first", by: (a, b) => (b.didNotVote ?? -1) - (a.didNotVote ?? -1) },
};

const EXPLAIN: Record<View, string> = {
  won: "",
  close: "The winning margin: how many more votes the winner had than the next candidate.",
  turnout: "Votes cast, as a share of the people on the voter list.",
  gap: "People on the voter list who didn't vote, beside the winning margin. Voter lists can include people who have died or moved away.",
};

const num = (value: number) => value.toLocaleString("en-IN");

// What the keys show and their order are kept in the address, so a view can be sent to someone else.
const CHANGED = "vb-keys";
function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(CHANGED, update);
  return () => { window.removeEventListener("popstate", update); window.removeEventListener(CHANGED, update); };
}
function remember(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(CHANGED));
}

// Every seat as a white key that opens it. The view picked is printed on each key as words and numbers:
// nothing is filled with colour. Party colour is only the small dot beside a party's name.
export default function SeatKeys({ seats, parties, gaps, year }: { seats: BoardSeat[]; parties: BoardParty[]; gaps: { larger: number; known: number }; year: string }) {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const params = new URLSearchParams(search);
  const view: View = VIEWS.find(([key]) => key === params.get("show"))?.[0] ?? "won";
  const sorted = params.get("order") === "1";
  const marked = params.get("seat");
  const [query, setQuery] = useState("");
  const id = useId();

  const byCode = new Map(parties.map((party) => [party.code, party]));
  const won = parties.reduce((sum, party) => sum + party.seats, 0);
  const majority = Math.floor(seats.length / 2) + 1;
  const again = seats.filter((seat) => seat.again).length;
  const words = query.toLocaleLowerCase("en-IN").split(/\s+/).filter(Boolean);
  const found = words.length ? seats.filter((seat) => {
    const text = `${seat.number} ${seat.name} ${seat.area} ${seat.winner ?? ""} ${seat.partyName} ${byCode.get(seat.party)?.short ?? ""}`.toLocaleLowerCase("en-IN");
    return words.every((word) => text.includes(word));
  }) : seats;
  const areas = [...new Set(found.map((seat) => seat.area))];
  const groups = sorted ? [{ name: ORDER[view].label, seats: [...found].sort(ORDER[view].by) }]
    : areas.map((area) => ({ name: area, seats: found.filter((seat) => seat.area === area) }));

  function printed(seat: BoardSeat) {
    if (view === "won") {
      const party = byCode.get(seat.party);
      return seat.winner && party ? <span className="b-party"><i className="b-dot" style={{ background: party.color }} aria-hidden="true" />{party.short}</span> : "No result";
    }
    if (view === "close") return seat.margin === null ? "Not known" : <><b>{num(seat.margin)}</b> {seat.margin === 1 ? "vote" : "votes"}</>;
    if (view === "turnout") return seat.turnout === null ? "Not known" : <b>{seat.turnout.toFixed(1)}%</b>;
    return seat.didNotVote === null ? "Not known" : <><b>{num(seat.didNotVote)}</b>{seat.times && <small>{seat.times} the margin</small>}</>;
  }

  return (
    <div>
      {gaps.known > 0 && (
        <p className="b-status strong">
          In <b>{gaps.larger} of {gaps.known} seats</b>{gaps.known < seats.length ? " with figures" : ""}, more people on the voter list didn&apos;t vote than the number of votes that decided the seat.
          <button type="button" className="b-link b-needs-js" onClick={() => remember({ show: view === "gap" ? null : "gap", order: null })}>{view === "gap" ? "Show who won" : "Show each seat"}</button>
        </p>
      )}

      <div className="b-needs-js">
        <p className="b-label" id={`${id}-show`}>Show on each seat</p>
        <Chips tight labelId={`${id}-show`} options={VIEWS} value={view} onChange={(next) => remember({ show: next === "won" ? null : next, order: null })} />
        {EXPLAIN[view] && <p className="b-note" aria-live="polite">{EXPLAIN[view]}</p>}
      </div>

      {view === "won" && (
        <div className="b-tally">
          <p className="b-label">{won === seats.length ? `Seats won in ${year}` : `Seats won in ${year}, ${won} of ${seats.length} known`}</p>
          <ul>
            {parties.map((party) => (
              <li key={party.code} className="b-party"><i className="b-dot" style={{ background: party.color }} aria-hidden="true" />{party.code === "IND" ? "Independents" : party.short} <b>{party.seats}</b></li>
            ))}
          </ul>
          <p className="b-note">{majority} seats is a majority.</p>
          {parties.some((party) => party.code !== "IND" && party.short !== party.name) && (
            <details>
              <summary>Full party names</summary>
              <dl>{parties.filter((party) => party.code !== "IND" && party.short !== party.name).map((party) => <div key={party.code}><dt>{party.short}</dt><dd>{party.name}</dd></div>)}</dl>
            </details>
          )}
        </div>
      )}

      <div className="b-needs-js">
        <label className="b-label" htmlFor={id}>Find your seat</label>
        <input id={id} className="b-input" type="search" autoComplete="off" value={query} placeholder={`Seat name or area, e.g. ${seats[0]?.area}`} onChange={(event) => setQuery(event.target.value)} />
        <p className="b-note" aria-live="polite">{!words.length ? "" : found.length ? `${found.length} ${found.length === 1 ? "seat matches" : "seats match"}` : "Nothing matches. Check the spelling."}</p>
        <p className="b-label" id={`${id}-order`}>Order</p>
        <Chips labelId={`${id}-order`} options={[["number", "Seat number"], ["view", ORDER[view].label]] as const} value={sorted ? "view" : "number"} onChange={(next) => remember({ order: next === "view" ? "1" : null })} />
      </div>

      {groups.map((group) => !group.seats.length ? null : (
        <section key={group.name} aria-label={`${group.name}, ${group.seats.length} ${group.seats.length === 1 ? "seat" : "seats"}`}>
          <h3 className="b-group">{group.name} <span>{group.seats.length} {group.seats.length === 1 ? "seat" : "seats"}</span></h3>
          <div className="b-keys">
            {group.seats.map((seat) => (
              <Key key={seat.slug} href={seat.href} number={seat.number} name={seat.name} current={seat.slug === marked} note={seat.again ? `Voted again, ${seat.again}` : undefined}>
                {printed(seat)}
              </Key>
            ))}
          </div>
        </section>
      ))}
      <p className="b-note">One key is one seat{areas.length > 1 && !sorted ? ", grouped by Lok Sabha seat" : ""}. This is not a map.</p>
      {again > 0 && (
        <p className="b-note"><b>{again} {again === 1 ? "seat has" : "seats have"} voted again</b> in a bye-election since {year}, so the MLA there may have changed. ECI has taken down those results, so they are not on this site yet.</p>
      )}
    </div>
  );
}
