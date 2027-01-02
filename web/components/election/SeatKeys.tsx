"use client";

import { useId, useState } from "react";

import Chips from "@/components/ballot/Chips";
import Key from "@/components/ballot/Key";
import { remember, useAddress } from "@/components/election/boardAddress";
import { num } from "@/lib/count";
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

type Count = "all" | "declared" | "open";

// A counted key has three more lines, so a state with more seats than Goa has its Lok Sabha areas closed at first.
const MOST_OPEN = 40;
const declaredOf = (seats: readonly BoardSeat[]) => `${seats.filter((seat) => seat.winner).length} of ${seats.length} declared`;

// Every seat as a white key that opens it. The view picked is printed on each key as words and numbers:
// nothing is filled with colour. Party colour is only the small dot beside a party's name.
// While an election is being counted each key prints its winner and margin once the seat is declared, and until then
// says in words how far it has got. ECI's results site has no voter list, so there is no turnout to switch to.
export default function SeatKeys({ seats, parties, gaps, year }: { seats: BoardSeat[]; parties: BoardParty[]; gaps?: { larger: number; known: number }; year: string }) {
  const params = useAddress();
  const counting = Boolean(seats[0]?.count);
  const view: View = VIEWS.find(([key]) => key === params.get("show"))?.[0] ?? "won";
  const ranked = counting ? ORDER.close : ORDER[view];
  const sorted = params.get("order") === "1";
  const marked = params.get("seat");
  const [query, setQuery] = useState("");
  const id = useId();

  const byCode = new Map(parties.map((party) => [party.code, party]));
  const won = parties.reduce((sum, party) => sum + party.seats, 0);
  const majority = Math.floor(seats.length / 2) + 1;
  const again = seats.filter((seat) => seat.again).length;
  const only = (["declared", "open"] as const).find((key) => counting && won > 0 && won < seats.length && key === params.get("count")) ?? "all";
  const shown = only === "all" ? seats : seats.filter((seat) => Boolean(seat.winner) === (only === "declared"));
  const words = query.toLocaleLowerCase("en-IN").split(/\s+/).filter(Boolean);
  const found = words.length ? shown.filter((seat) => {
    const text = `${seat.number} ${seat.name} ${seat.area} ${seat.winner ?? seat.count?.open ?? ""} ${seat.partyName} ${byCode.get(seat.party)?.short ?? ""}`.toLocaleLowerCase("en-IN");
    return words.every((word) => text.includes(word));
  }) : shown;
  const areas = [...new Set(found.map((seat) => seat.area))];
  const groups = sorted && counting ? [
    { name: ranked.label, seats: found.filter((seat) => seat.winner).sort(ranked.by) }, { name: "No result yet, in seat order", seats: found.filter((seat) => !seat.winner) },
  ] : sorted ? [{ name: ranked.label, seats: [...found].sort(ranked.by) }]
    : areas.map((area) => ({ name: area, seats: found.filter((seat) => seat.area === area) }));

  function printed(seat: BoardSeat) {
    if (seat.count) {
      if (!seat.winner) return seat.count.open;
      const party = byCode.get(seat.party)!;
      return (
        <>
          <span className="won">{seat.winner}</span>
          <span className="b-party"><i className="b-dot" style={{ background: party.color }} aria-hidden="true" />{party.short}</span>
          <span className="won">{seat.margin === null ? "Uncontested" : <>by <b>{num(seat.margin)}</b></>}</span>
        </>
      );
    }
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
      {gaps && gaps.known > 0 && (
        <p className="b-status strong">
          In <b>{gaps.larger} of {gaps.known} seats</b>{gaps.known < seats.length ? " with figures" : ""}, more people on the voter list didn&apos;t vote than the number of votes that decided the seat.
          <button type="button" className="b-link b-needs-js" onClick={() => remember({ show: view === "gap" ? null : "gap", order: null })}>{view === "gap" ? "Show who won" : "Show each seat"}</button>
        </p>
      )}

      {!counting && (
        <div className="b-needs-js">
          <p className="b-label" id={`${id}-show`}>Show on each seat</p>
          <Chips tight labelId={`${id}-show`} options={VIEWS} value={view} onChange={(next) => remember({ show: next === "won" ? null : next, order: null })} />
          {EXPLAIN[view] && <p className="b-note" aria-live="polite">{EXPLAIN[view]}</p>}
        </div>
      )}

      {!counting && view === "won" && (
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
        {counting && won > 0 && won < seats.length && (
          <>
            <p className="b-label" id={`${id}-count`}>Show</p>
            <Chips<Count> tight labelId={`${id}-count`} options={[["all", `All ${seats.length}`], ["declared", `Declared, ${won}`], ["open", `No result, ${seats.length - won}`]]} value={only} onChange={(next) => remember({ count: next === "all" ? null : next })} />
          </>
        )}
        {(!counting || won > 0) && (
          <>
            <p className="b-label" id={`${id}-order`}>Order</p>
            <Chips labelId={`${id}-order`} options={[["number", "Seat number"], ["view", ranked.label]] as const} value={sorted ? "view" : "number"} onChange={(next) => remember({ order: next === "view" ? "1" : null })} />
          </>
        )}
      </div>

      {groups.map((group) => {
        if (!group.seats.length) return null;
        const size = `${group.seats.length} ${group.seats.length === 1 ? "seat" : "seats"}`;
        const keys = (
          <div className={counting ? "b-keys counted" : "b-keys"}>
            {group.seats.map((seat) => (
              <Key key={seat.slug} href={seat.href} number={seat.number} name={seat.name} current={seat.slug === marked} counting={Boolean(seat.count?.open)} note={seat.count?.note ?? (seat.again ? `Voted again, ${seat.again}` : undefined)}>
                {printed(seat)}
              </Key>
            ))}
          </div>
        );
        if (counting && seats.length > MOST_OPEN && !sorted) {
          return (
            <details key={group.name} className="d-group" open={only !== "all" || words.length > 0}>
              <summary><span className="title">{group.name}</span> <span className="count">{size}</span>{only === "all" && !words.length && <span className="line">{declaredOf(group.seats)}</span>}</summary>
              {keys}
            </details>
          );
        }
        return (
          <section key={group.name} aria-label={`${group.name}, ${size}`}>
            <h3 className="b-group">{group.name} <span>{counting && only === "all" && !words.length && !sorted ? declaredOf(group.seats) : size}</span></h3>
            {keys}
          </section>
        );
      })}
      <p className="b-note">One key is one seat{areas.length > 1 && !sorted ? ", grouped by Lok Sabha seat" : ""}. This is not a map.</p>
      {again > 0 && (
        <p className="b-note"><b>{again} {again === 1 ? "seat has" : "seats have"} voted again</b> in a bye-election since {year}, so the MLA there may have changed. ECI has taken down those results, so they are not on this site yet.</p>
      )}
    </div>
  );
}
