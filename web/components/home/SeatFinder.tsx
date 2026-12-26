"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";

import { remember, useAddress } from "@/components/election/boardAddress";
import SeatCrowd from "@/components/home/SeatCrowd";
import { votes } from "@/lib/count";
import { matchSeats, shownFor, type HomeRound, type HomeSeat, type Shown } from "@/lib/home-seat";

type Lists = Record<string, HomeSeat[]>;
// Kept while the visit lasts, so Back from a seat page shows the same seat at once.
let fetched: Lists = {};
const PATIENCE = 20_000;
const never = () => () => {};

// A link that names a seat arrives with the example in its HTML. This runs before the page is first painted and holds
// the example back until the right seat is here. If the page's scripts never come, the example shows after all.
const HOLD = `if(/[?&]seat=/.test(location.search)){let b=document.currentScript.parentNode;b.setAttribute("data-wait","");setTimeout(()=>b.removeAttribute("data-wait"),1e4)}`;

function Hold() {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: HOLD }} />;
}

// A few words above the seat's name, so nobody takes an example for their own seat, or an old result for today's.
function Kicker({ shown: { round, seat, why } }: { shown: Shown }) {
  const flag = seat.newer ? "Newer result" : seat.again ? "Voted again" : why === "mine" ? null : "An example";
  return <p className="h-place">{flag && <><b>{flag}</b> · </>}{round.state} assembly {round.year}</p>;
}

// Where this result stands today, in full.
function Standing({ shown: { round, seat, why } }: { shown: Shown }) {
  if (seat.newer) return <p className="h-standing"><b>There is a newer result for this seat.</b> <Link href={seat.newer.href} prefetch={false}>See the {seat.newer.text}</Link>.</p>;
  if (seat.again) return <p className="h-standing"><b>This seat has voted again since,</b> in a bye-election counted on {seat.again.on}. The MLA may have changed. That result is not on this site. Source: <a href={seat.again.url} target="_blank" rel="noopener noreferrer">{seat.again.title}</a>.</p>;
  if (why === "mine") return <p className="h-standing"><b>This is the {round.year} result.</b> {round.next}</p>;
  return <p className="h-standing"><b>This is an example:</b> last time&apos;s closest result in {why === "all" ? "the states listed" : round.state}, leaving out seats that voted again.</p>;
}

function Winner({ seat }: { seat: HomeSeat }) {
  const [first, second] = seat.top;
  if (!first) return <p className="h-won">The official record does not name a winner here.</p>;
  const party = <span className="b-party"><i className="b-dot" style={{ background: first.color }} aria-hidden="true" />{first.party}</span>;
  if (seat.margin === 0 && second) return <p className="h-won"><strong>{first.name}</strong>, {party}, and <strong>{second.name}</strong> got the same number of votes. The official result names {first.name} as the winner.</p>;
  return <p className="h-won"><strong>{first.name}</strong>, {party}, won{seat.margin === null ? " this seat" : <> by <em>{votes(seat.margin)}</em></>}.</p>;
}

function Answer({ shown }: { shown: Shown }) {
  const { round, seat } = shown;
  const { counts, margin } = seat;
  const drawn = counts !== null && margin !== null;
  const name = drawn ? `${seat.name} as 100 people` : seat.name;
  return (
    <>
      <div aria-live="polite">
        <Kicker shown={shown} />
        <h2 className="h-name" style={{ "--letters": name.length } as CSSProperties}>{name}</h2>
        <Winner seat={seat} />
      </div>
      <div className="h-room">
        {drawn ? <SeatCrowd seat={{ ...seat, counts, margin }} id={`${round.slug}/${seat.slug}`} />
          : <p className="h-none"><b>No picture of 100 people for this seat.</b> {seat.why}</p>}
      </div>
      <Standing shown={shown} />
      <div className="b-actions">
        <Link href={`/elections/${round.id}/${round.slug}/${seat.slug}`} prefetch={false}>See who stood</Link>
        <Link href={`/share/seat/${round.id}/${round.slug}/${seat.slug}`} prefetch={false}>Share as a story</Link>
      </div>
      <p className="b-src">
        Counts: <a href={round.source.url} target="_blank" rel="noopener noreferrer">{round.source.title}</a>.
        {drawn && " Rounded to whole people. Voter lists can include people who have died or moved away."}
      </p>
    </>
  );
}

// Pick a state, then a seat, and the seat's last result is drawn below as 100 people. Both are kept in the address and
// nowhere else. Before the script runs, or without it, the states are links and the box searches every seat in India.
export default function SeatFinder({ rounds, example, pin }: { rounds: HomeRound[]; example: Shown; pin: boolean }) {
  const params = useAddress();
  const live = useSyncExternalStore(never, () => true, () => false);
  const [lists, setLists] = useState(fetched);
  const [failed, setFailed] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  // What is being typed, and the address it was typed at, so Back clears it. Null when the box shows the picked seat's name.
  const [draft, setDraft] = useState<{ text: string; on: string } | null>(null);
  const here = params.toString();
  const typed = draft?.on === here ? draft.text : null;
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  const target = shownFor(params, rounds, lists, example);
  const [last, setLast] = useState(target ?? example);
  if (target && (target.seat !== last.seat || target.why !== last.why)) setLast(target);
  const shown = target ?? last;
  const round = rounds.find((item) => item.slug === params.get("state"));
  const list = round && lists[round.slug];
  const lost = round !== undefined && !list && failed === round.slug;
  const found = list && open ? matchSeats(list, typed ?? "") : [];
  const active = found[Math.min(at, found.length - 1)];
  const picked = shown.why === "mine" && target ? shown.seat : undefined;

  const slug = round?.slug, data = round?.data;
  useEffect(() => {
    if (!slug || !data || fetched[slug]) return;
    let gone = false;
    const stop = new AbortController();
    const patience = setTimeout(() => stop.abort(), PATIENCE);
    fetch(data, { signal: stop.signal }).then((answer) => (answer.ok ? answer.json() : Promise.reject(answer.status))).then((seats: HomeSeat[]) => {
      fetched = { ...fetched, [slug]: seats };
      if (!gone) setLists(fetched);
    }).catch(() => { if (!gone) setFailed(slug); }).finally(() => clearTimeout(patience));
    return () => { gone = true; stop.abort(); };
  }, [slug, data, tries]);

  // Only a seat named in a link is waited for. After that the last seat stays until the next one is ready.
  const waiting = target === null && !lost && params.has("seat");
  useLayoutEffect(() => { card.current?.toggleAttribute("data-wait", waiting); }, [waiting]);

  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (!picker.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open]);

  useEffect(() => { if (open && active) document.getElementById(`${id}-${active.slug}`)?.scrollIntoView({ block: "nearest" }); }, [open, active, id]);

  const show = () => { setAt(Math.max(0, typed === null && picked && list ? list.indexOf(picked) : 0)); setOpen(true); };
  const pickState = (state: string) => {
    setDraft(null); setFailed(null); setTries((count) => count + 1); setAt(0); setOpen(true);
    if (state !== slug) remember({ state, seat: null }, true);
  };
  const pickSeat = (seat: HomeSeat) => {
    setDraft(null); setOpen(false);
    // A phone's keyboard would cover the answer.
    if (matchMedia("(pointer: coarse)").matches) input.current?.blur();
    if (seat !== picked) remember({ seat: seat.slug }, true);
  };
  const keys = (event: KeyboardEvent) => {
    if (!list) return;
    if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!open) show();
    else if (found.length) setAt((Math.min(at, found.length - 1) + (event.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
  };
  // Enter picks the marked seat. With no match in this state, or no state, the box searches all of India.
  const submit = (event: FormEvent) => {
    if (!list) return;
    if (active) { event.preventDefault(); pickSeat(active); }
    else if (!typed) { event.preventDefault(); show(); }
  };

  return (
    <>
      <form action="/seats" method="get" role="search" aria-label="Find your seat" className="h-form" onSubmit={submit}>
        <p className="h-step" id={`${id}-state`}>1. Your state</p>
        <div className="b-chips tight" role="group" aria-labelledby={`${id}-state`}>
          {rounds.map((item) => live
            ? <button key={item.slug} type="button" className="b-chip" aria-pressed={item === round} onClick={() => pickState(item.slug)}>{item.state}</button>
            : <a key={item.slug} className="b-chip" href={item.href}>{item.state}</a>)}
        </div>
        <label className="h-step" htmlFor={`${id}-seat`}>{round ? `2. Your seat in ${round.state}` : "2. Your seat"}</label>
        <div className="h-pick" ref={picker}>
          <input ref={input} id={`${id}-seat`} name="q" type="text" className="b-input" autoComplete="off" spellCheck={false}
            placeholder={round ? "Type a name or number" : pin ? "Any seat, state, name or PIN" : "Any seat, state or name"}
            role={list ? "combobox" : undefined} aria-expanded={list ? open : undefined} aria-controls={list ? `${id}-list` : undefined} aria-autocomplete={list ? "list" : undefined}
            aria-activedescendant={open && active ? `${id}-${active.slug}` : undefined} aria-describedby={`${id}-help`}
            value={typed ?? picked?.name ?? ""} onChange={(event) => { setDraft({ text: event.target.value, on: here }); setAt(0); if (list) setOpen(true); }}
            onClick={(event) => { if (typed === null) event.currentTarget.select(); if (list && !open) show(); }} onKeyDown={keys} />
          <button type="submit" className="h-go">Search</button>
          {list && (
            <div className="h-list" hidden={!open}>
              <ul id={`${id}-list`} role="listbox" aria-label={`Seats in ${round.state}`}>
                {found.map((seat) => (
                  <li key={seat.slug} id={`${id}-${seat.slug}`} role="option" aria-selected={seat === active} onPointerDown={(event) => event.preventDefault()} onClick={() => pickSeat(seat)}>
                    <span>{seat.number}</span><b>{seat.name}</b>{seat.area && <small>{seat.area}</small>}
                  </li>
                ))}
              </ul>
              {open && !found.length && <p>No {round.state} seat matches. Press Search to look in all of India.</p>}
            </div>
          )}
        </div>
        <div className="h-help" id={`${id}-help`} role="status">
          {lost ? <p><b>Couldn&apos;t get {round.state}&apos;s seats.</b> Check your connection. <button type="button" className="b-link" onClick={() => { setFailed(null); setTries(tries + 1); }}>Try again</button> or <Link href={round.href} prefetch={false}>open {round.state}&apos;s page</Link>.</p>
            : round && !list ? <p>Getting {round.state}&apos;s {round.seats} seats…</p>
              : round ? <p>{round.seats} seats. Or <Link href="/seats" prefetch={false}>search all of India</Link>.</p>
                : <p>Another state? Search, or <Link href="/seats" prefetch={false}>browse by state</Link>.</p>}
        </div>
      </form>
      <div id="home-seat" ref={card} className="h-card" suppressHydrationWarning><Hold /><Answer shown={shown} /></div>
    </>
  );
}
