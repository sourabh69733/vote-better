import type { MouseEvent } from "react";
import type { Flow } from "./flow";

const WIDE = 328, BAR = 9;
const LEFT = [0, (WIDE - BAR) / 2, WIDE - BAR];
const YEARS = [2014, 2019, 2024];

const path = (step: 0 | 1, from: number, to: number) => {
  const a = LEFT[step] + BAR, b = LEFT[step + 1], bend = (b - a) * 0.45;
  return `M${a} ${from}C${a + bend} ${from} ${b - bend} ${to} ${b} ${to}`;
};

// The picture on its own. `lit` seats are drawn again in violet, from left to right, the way time runs.
export default function FlowPicture({ flow, names, colors, lit = [], onSeat }: { flow: Flow; names: Record<string, string>; colors: Record<string, string>; lit?: string[]; onSeat?: (slug: string) => void }) {
  const chosen = new Set(lit);
  const tapped = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.x) * WIDE) / box.width, y = ((event.clientY - box.y) * WIDE) / box.width;
    const step = x < WIDE / 4 ? 0 : x < (WIDE * 3) / 4 ? 1 : 2;
    const nearest = [...flow.lines].sort((a, b) => Math.abs(a.ys[step] - y) - Math.abs(b.ys[step] - y))[0];
    if (nearest) onSeat?.(nearest.slug);
  };
  const lines = [...flow.lines].sort((a, b) => Number(a.parties[0] !== a.parties[1]) - Number(b.parties[0] !== b.parties[1]));
  return (
    <svg className="p1-flow" viewBox={`0 0 ${WIDE} ${flow.height}`} data-on={lit.length ? "" : undefined} onClick={onSeat && tapped} aria-hidden="true">
      {lines.flatMap((line) => ([0, 1] as const).map((step) => (
        <path key={`${line.slug}${step}`} className={line.parties[step] === line.parties[step + 1] ? "kept" : "moved"} d={path(step, line.ys[step], line.ys[step + 1])} />
      )))}
      {flow.lines.flatMap((line) => ([0, 1, 2] as const).map((step) => (
        <rect key={`${line.slug}${step}`} x={LEFT[step]} y={line.ys[step] - flow.pitch / 2 + 0.5} width={BAR} height={flow.pitch - 1} fill={chosen.has(line.slug) ? "var(--b-violet)" : "var(--b-ink)"} />
      )))}
      {flow.lines.filter((line) => chosen.has(line.slug)).flatMap((line) => ([0, 1] as const).map((step) => (
        <path key={`${lit.join()}${line.slug}${step}`} className="lit" pathLength={1} style={{ animationDelay: `${step * 0.7}s`, animationFillMode: "backwards" }} d={path(step, line.ys[step], line.ys[step + 1])} />
      )))}
      {YEARS.map((year, step) => <text key={year} className="year" x={step === 0 ? 0 : step === 1 ? WIDE / 2 : WIDE} y={20} textAnchor={step === 0 ? "start" : step === 1 ? "middle" : "end"}>{year}</text>)}
      {flow.labels.map((label) => {
        const text = `${names[label.party]} ${label.seats}`;
        const at = label.step === 0 ? 11 : label.step === 1 ? WIDE / 2 + 5 : WIDE;
        const anchor = label.step === 0 ? "start" : label.step === 1 ? "middle" : "end";
        // The dot sits before the text; its place is judged from the text's length, which is close enough for a dot.
        const width = text.length * 6.6;
        const dot = label.step === 0 ? 5 : label.step === 1 ? at - width / 2 - 8 : at - width - 8;
        return (
          <g key={`${label.step}${label.party}`}>
            <circle cx={dot} cy={label.y - 4} r={4.5} fill={colors[label.party]} stroke="var(--b-ink)" strokeWidth={0.8} />
            <text x={at} y={label.y} textAnchor={anchor}>{text}</text>
          </g>
        );
      })}
    </svg>
  );
}
