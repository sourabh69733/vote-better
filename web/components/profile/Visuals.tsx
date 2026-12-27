"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface Side { name: string; party: string; color: string; votes: number; label: string; href?: string }

// Winner against runner-up: how the votes of the two split.
export function TugOfWar({ left, right, focus }: { left: Side; right: Side; focus: "left" | "right" }) {
  const side = (item: Side, align: "left" | "right") => (
    <div className={align === "right" ? "text-right" : ""}>
      <p className={focus === align ? "font-bold" : ""}>{item.href ? <Link href={item.href} className="tap">{item.name}</Link> : item.name}</p>
      <p className="d-small"><span className="b-party"><i className="b-dot" style={{ background: item.color }} aria-hidden="true" />{item.party}</span> · {item.label}</p>
    </div>
  );
  return (
    <div className="d-tug">
      <div className="flex items-end justify-between gap-5 *:min-w-0">{side(left, "left")}{side(right, "right")}</div>
      <div className="d-split mt-2" role="img" aria-label={`${left.name} ${left.label}, ${right.name} ${right.label}`}>
        <span className="a d-grow" style={{ width: `${(left.votes / (left.votes + right.votes)) * 100}%` }} />
      </div>
    </div>
  );
}

export interface RaceRow { key: string; name: string; party: string; color: string; votes: number; share: number; href: string; self?: boolean; rank: number }

export function VoteRace({ rows, nota, initial = 5 }: { rows: RaceRow[]; nota?: number | null; initial?: number }) {
  const [all, setAll] = useState(false);
  const self = rows.find((row) => row.self);
  const shown = all ? rows : rows.filter((row, index) => index < initial || row.self);
  const max = rows[0]?.share ?? 100;
  return (
    <div>
      <ol className="d-rows">
        {shown.map((row) => (
          <li key={row.key}>
            <Link href={row.href} className={`d-row n ${row.self ? "here" : ""}`}>
              <span className="no">{row.rank}</span>
              <span><span className="name">{row.name}</span> <span className="sub"><span className="b-party"><i className="b-dot" style={{ background: row.color }} aria-hidden="true" />{row.party}</span></span></span>
              <span className="side"><b>{row.share.toFixed(1)}%</b></span>
              <span className="b-bar block"><i className="d-grow" style={{ width: `${Math.max((row.share / max) * 100, 0.8)}%` }} /></span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        {rows.length > initial ? (
          <button type="button" onClick={() => setAll(!all)} className="b-link">
            {all ? "Show fewer" : `Show all ${rows.length} candidates`}
          </button>
        ) : <span />}
        {nota !== undefined && nota !== null && <span>NOTA: {nota.toLocaleString("en-IN")} votes</span>}
      </div>
      {self && self.rank > initial && !all && <p className="sr-only">Highlighted candidate finished {self.rank}.</p>}
    </div>
  );
}

interface Session { label: string; name: string; height: number | null; mark?: number | null }

// Tap or hover a bar to read its value.
function SessionBars({ data, current, onPick, full }: { data: Session[]; current: number; onPick: (index: number) => void; full?: boolean }) {
  return (
    <>
      <div className={`d-bars ${full ? "of" : ""}`}>
        {data.map((item, index) => (
          <button key={item.label} type="button" onMouseEnter={() => onPick(index)} onFocus={() => onPick(index)} onClick={() => onPick(index)} aria-label={item.name} data-on={index === current || undefined}>
            {item.height !== null && <i style={{ height: `${item.height}%` }} />}
            {typeof item.mark === "number" && <b aria-hidden="true" style={{ bottom: `${item.mark}%` }} />}
          </button>
        ))}
      </div>
      <div className="d-under">{data.map((item) => <span key={item.label}>{item.label.replace("Session ", "S")}</span>)}</div>
    </>
  );
}

export function Bars({ data, unit }: { data: { label: string; count: number }[]; unit: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((item) => item.count), 1);
  const current = active ?? data.length - 1;
  return (
    <div>
      <p><b className="text-[1.15em]">{data[current]?.count}</b> {unit} · {data[current]?.label}</p>
      <SessionBars current={current} onPick={setActive} data={data.map((item) => ({ label: item.label, name: `${item.label}: ${item.count} ${unit}`, height: Math.max((item.count / max) * 100, 3) }))} />
    </div>
  );
}

const share = (value: number) => `${Math.round(value)}%`;

// One bar per session on a 0 to 100 scale, with a line at the house median. A session with no required
// days has no bar.
export function AttendanceBars({ data }: { data: { label: string; period: string; percent: number | null; median: number | null; detail: string }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const current = active ?? data.length - 1;
  const item = data[current];
  return (
    <div>
      <p><b className="text-[1.15em]">{item?.percent === null ? "Not required" : share(item.percent)}</b> · {item?.label}, {item?.period}</p>
      <p className="d-small">{item?.detail}{item?.median !== null && item?.median !== undefined ? ` · house median ${share(item.median)}` : ""}</p>
      <SessionBars full current={current} onPick={setActive} data={data.map((entry) => ({
        label: entry.label, height: entry.percent === null ? null : Math.max(entry.percent, 2), mark: entry.median,
        name: `${entry.label}, ${entry.period}: ${entry.percent === null ? "not required to sign" : share(entry.percent)}${entry.median !== null ? `, house median ${share(entry.median)}` : ""}`,
      }))} />
    </div>
  );
}

// Section menu that stays in view and follows the reader's scroll position, also sideways on a phone.
export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-130px 0px -60% 0px" });
    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [sections]);
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) nav.current!.scrollLeft = link.offsetLeft - 40;
  }, [active]);
  return (
    <nav ref={nav} aria-label="Profile sections" className="d-nav">
      <ul>
        {sections.map((section) => (
          <li key={section.id}><a href={`#${section.id}`} aria-current={active === section.id ? "true" : undefined}>{section.label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
