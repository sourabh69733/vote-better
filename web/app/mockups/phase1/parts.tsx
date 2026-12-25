import Link from "next/link";
import type { ReactNode } from "react";
import { Ballot, Status } from "@/components/ballot/Ballot";
import type { SeatFacts, Source } from "./data";

export const PROTOTYPES = [
  { key: "hundred", letter: "A", name: "If your seat were 100 people", line: "Who voted, who they chose and who didn't vote, as 100 figures." },
  { key: "tiles", letter: "B", name: "Every seat, one tile", line: "A whole state you can rearrange with one tap, and never lose your seat." },
  { key: "changed", letter: "C", name: "What changed", line: "Three Lok Sabha elections side by side, one line per seat." },
  { key: "story", letter: "D", name: "The seat's story in one scroll", line: "One picture that zooms from the whole voter list to the votes that decided it." },
  { key: "stack", letter: "E", name: "Votes as piles of paper", line: "3D piles you can turn, down to the single sheets that made the difference." },
] as const;

// Every prototype has the same frame, so only the picture differs when they are compared.
export function Frame({ at, title, kicker, children }: { at: (typeof PROTOTYPES)[number]["key"]; title: string; kicker: ReactNode; children: ReactNode }) {
  const index = PROTOTYPES.findIndex((item) => item.key === at);
  const next = PROTOTYPES[(index + 1) % PROTOTYPES.length];
  return (
    <Ballot className="p1">
      <nav className="b-crumbs" aria-label="Prototypes">
        <Link href="/mockups/phase1"><span aria-hidden="true">←</span> All five</Link>
        <Link href={`/mockups/phase1/${next.key}`}>{next.letter}: {next.name.split(" ").slice(0, 3).join(" ")} <span aria-hidden="true">→</span></Link>
      </nav>
      <header>
        <p className="b-kicker">{kicker}</p>
        <h1 className="p1-title">{title}</h1>
      </header>
      {children}
    </Ballot>
  );
}

// Works without any script: a list and a button.
export function Picker({ name, label, value, options }: { name: string; label: string; value: string; options: { value: string; label: string }[] }) {
  return (
    <form className="p1-picker">
      <label htmlFor={`pick-${name}`}>{label}</label>
      <div>
        <select id={`pick-${name}`} name={name} defaultValue={value} key={value} className="b-input">
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <button type="submit" className="b-chip">Show</button>
      </div>
    </form>
  );
}

export function SourceLine({ source, children }: { source: Source; children?: ReactNode }) {
  return <p className="b-src">Source: <a href={source.url} target="_blank" rel="noopener noreferrer">{source.authority}, {source.title}</a>. {children}</p>;
}

export function VotedAgain({ seat }: { seat: SeatFacts }) {
  if (!seat.again) return null;
  return <Status title={"This is the 2022 result."}>{seat.name} voted again in a bye-election, counted in {seat.again}. The MLA may have changed.</Status>;
}
