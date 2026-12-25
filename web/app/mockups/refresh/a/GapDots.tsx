import { dotField, type TurnoutGap } from "@/lib/turnout-gap";

const COLUMNS = 25;
const PITCH = 12;

// A run of dots, in reading order, as one line of round dashes per row. A few hundred dots are one element.
function dots(from: number, count: number) {
  const rows: string[] = [];
  for (let at = from; at < from + count;) {
    const column = at % COLUMNS;
    const take = Math.min(COLUMNS - column, from + count - at);
    const x = column * PITCH + PITCH / 2;
    rows.push(`M${x} ${Math.floor(at / COLUMNS) * PITCH + PITCH / 2}h${(take - 1) * PITCH + 0.1}`);
    at += take;
  }
  return rows.join("");
}

const dash = { fill: "none", strokeLinecap: "round" as const, strokeDasharray: `0 ${PITCH}` };

// The dots on their own: everyone who did not vote, with as many lit as the winning margin.
export function GapDots({ gap, label, className }: { gap: TurnoutGap; label: string; className?: string }) {
  const { lit, rest, beyond } = dotField(gap);
  const height = Math.max(1, Math.ceil((lit + rest + beyond) / COLUMNS)) * PITCH;
  return (
    <svg viewBox={`0 0 ${COLUMNS * PITCH} ${height}`} className={className} role="img" aria-label={label}>
      {lit + rest > 0 && <path d={dots(0, lit + rest)} {...dash} strokeWidth={8} stroke="var(--color-subtle)" />}
      {beyond > 0 && <path d={dots(lit, beyond)} {...dash} strokeWidth={8} stroke="var(--color-line-strong)" />}
      <g className="light-up">
        {lit > 0 && <path d={dots(0, lit)} {...dash} strokeWidth={9.5} stroke="var(--color-you)" />}
        {beyond > 0 && <path d={dots(lit, beyond)} {...dash} strokeWidth={9.5} stroke="var(--color-you)" />}
      </g>
      {beyond > 0 && <path d={dots(lit, beyond)} {...dash} strokeWidth={6} stroke="var(--color-surface)" />}
    </svg>
  );
}
