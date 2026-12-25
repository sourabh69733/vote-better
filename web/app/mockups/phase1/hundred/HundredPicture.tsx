import { num } from "../num";
import type { SeatHundred } from "@/lib/hundred";
import type { Person } from "../data";

export const STEPS = [["list", "The list"], ["voted", "Voted"], ["chose", "Chose"], ["gap", "The gap"]] as const;
export type Step = (typeof STEPS)[number][0];

const ACROSS = 10;
const GAP = 0.45; // Space between two groups, in rows.
const rowsOf = (people: number) => Math.ceil(people / ACROSS);

interface Block { people: number; row: number; key: string }

// Groups always stand in solid blocks of ten across: blocks can be compared at a glance, scattered figures can't.
function blocksAt(hundred: SeatHundred, step: Step): Block[] {
  const count = (key: string) => hundred.groups.find((group) => group.key === key)!.people;
  const sizes = step === "list" ? [["all", 100] as const]
    : step === "voted" ? [["voted", 100 - count("home")] as const, ["home", count("home")] as const]
      : hundred.groups.map((group) => [group.key, group.people] as const);
  let row = 0;
  return sizes.map(([key, people]) => {
    const block = { key, people, row };
    // A group too small for a figure keeps a line, so it can still be named.
    // A short group still leaves room for its words.
    row += (rowsOf(people) < 2 ? 1.3 : Math.max(2.6, rowsOf(people))) + GAP;
    return block;
  });
}

// Where each of the 100 stands. A figure keeps its number through every step, so it is the same person moving.
function placesAt(hundred: SeatHundred, step: Step) {
  const blocks = blocksAt(hundred, step);
  const places: { x: number; y: number }[] = [];
  if (step === "list") {
    // Mixed on the list: 37 shares no factor with 100, so every place is used once.
    for (let person = 0; person < 100; person += 1) { const at = (person * 37) % 100; places.push({ x: at % ACROSS, y: Math.floor(at / ACROSS) }); }
    return { blocks, places };
  }
  for (const block of blocks) for (let at = 0; at < block.people; at += 1) places.push({ x: at % ACROSS, y: block.row + Math.floor(at / ACROSS) });
  return { blocks, places };
}

// One figure up close: one dot for each real person it stands for, with the winning margin lit.
function OneFigure({ each, margin }: { each: number; margin: number }) {
  const total = Math.round(each), across = Math.ceil(Math.sqrt(total * 2.1)), pitch = 10;
  const line = (from: number, to: number) => {
    let path = "";
    for (let at = from; at < to;) {
      const take = Math.min(across - (at % across), to - at);
      path += `M${(at % across) * pitch + 5} ${Math.floor(at / across) * pitch + 5}h${(take - 1) * pitch + 0.1}`;
      at += take;
    }
    return path;
  };
  const dots = { fill: "none", strokeLinecap: "round" as const, strokeDasharray: `0 ${pitch}` };
  return (
    <svg viewBox={`0 0 ${across * pitch} ${Math.ceil(total / across) * pitch}`} aria-hidden="true">
      <path d={line(margin, total)} {...dots} strokeWidth={6.4} stroke="#8b877a" />
      <path d={line(0, margin)} {...dots} strokeWidth={8.4} stroke="var(--b-violet)" />
    </svg>
  );
}

const Dot = ({ color }: { color: string }) => <i className="b-dot" style={{ background: color }} />;

// The picture on its own, for any step. It holds no state, so a story card can draw it too.
export default function HundredPicture({ hundred, people, step }: { hundred: SeatHundred; people: Person[]; step: Step }) {
  const { blocks, places } = placesAt(hundred, step);
  const { each, margin, groups } = hundred;
  const wide = Math.round(margin / each);
  const inside = margin < each;
  const of = (index: number) => groups.slice(0, index).reduce((sum, group) => sum + group.people, 0);
  const groupAt = (person: number) => groups.findLastIndex((_, index) => of(index) <= person && groups[index].people > 0);
  const last = blocksAt(hundred, "chose").at(-1)!;
  const rows = Math.max(15.5, last.row + Math.max(2.6, rowsOf(last.people)));
  const text: Record<string, { small: React.ReactNode }> = {
    all: { small: "people on the voter list" }, voted: { small: "came out to vote" }, home: { small: "on the list didn't vote" },
    winner: { small: <><Dot color={people[0].color} /> {people[0].name}, won</> }, second: { small: <><Dot color={people[1].color} /> {people[1].name}, second</> },
    others: { small: people.length === 3 ? "a third candidate" : `${people.length - 2} other candidates` }, none: { small: "NOTA or not counted" },
  };
  return (
    <div className="p1-crowd" data-step={step} aria-hidden="true">
      <div style={{ "--rows": rows } as React.CSSProperties}>
        {places.map(({ x, y }, person) => {
          const group = groups[groupAt(person)].key;
          const faded = step === "gap" && group !== "winner" && group !== "second";
          return (
            <i key={person} className="p1-person" data-home={group === "home" && step !== "list" ? "" : undefined} data-faded={faded ? "" : undefined}
              data-lit={step === "gap" && !inside && group === "winner" && person >= groups[0].people - wide ? "" : undefined}
              style={{ "--x": x, "--y": y, "--d": person % 25 } as React.CSSProperties} />
          );
        })}
        {blocks.map((block) => step === "gap" && block.key !== "winner" && block.key !== "second" ? null : (
          <p key={`${step}-${block.key}`} className="p1-count" style={{ "--y": block.row } as React.CSSProperties} data-short={rowsOf(block.people) < 2 ? "" : undefined}>
            <b>{block.people || "<1"}</b> <span>{text[block.key].small}</span>
          </p>
        ))}
        {step === "gap" && (
          <div className="p1-lens" style={{ "--y": Math.max(blocks[2].row, blocks[1].row + 3.4) } as React.CSSProperties}>
            {inside ? (
              <><p><b>One figure, up close:</b> {num(Math.round(each))} people. The gap is the <em>{num(margin)}</em> in violet.</p><OneFigure each={each} margin={margin} /></>
            ) : <p><b>The gap is the violet figures:</b> {num(margin)} votes, about <em>{wide}</em> of these 100.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
