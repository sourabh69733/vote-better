import { Sticker } from "@/components/ui";
import { formatNumber, type ResultSeat } from "@/lib/results";
import { dotField, turnoutGap, whyNoTurnoutGap, type TurnoutGap } from "@/lib/turnout-gap";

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

// The people on a seat's voter list who did not vote, beside the votes that decided it. Both numbers are shown
// the same way whichever is bigger. The site's own colours only: this picture is not about any party.
export default function NonVoters({ seat, year, className }: { seat: ResultSeat; year: number; className?: string }) {
  const gap = turnoutGap(seat);
  if (!gap) {
    return (
      <section className={`rounded-[22px] border-2 border-dashed border-line-strong p-4 text-sm leading-6 text-body sm:p-5 ${className ?? ""}`} aria-labelledby="non-voters-heading">
        <h2 id="non-voters-heading" className="text-lg font-bold tracking-[-0.02em] text-ink">Who didn&apos;t vote</h2>
        <p className="mt-1">Not shown for this seat. {whyNoTurnoutGap(seat)}</p>
      </section>
    );
  }
  const { scale, beyond } = dotField(gap);
  const people = `${formatNumber(gap.didNotVote)} people on the voter list didn't vote`;
  const decided = gap.margin === 0 ? "The top two candidates tied" : `${formatNumber(gap.margin)} ${gap.margin === 1 ? "vote" : "votes"} decided the seat`;
  return (
    <Sticker className={className} labelledBy="non-voters-heading">
      <h2 id="non-voters-heading" className="text-[clamp(1.35rem,5vw,1.75rem)] font-extrabold leading-tight tracking-[-0.03em]">Who didn&apos;t vote in {year}</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-8">
        <div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="flex flex-col-reverse justify-end">
              <dt className="mt-2 flex items-start gap-2 text-sm leading-5 text-body"><i className="mt-1 h-3 w-3 shrink-0 rounded-full bg-subtle" aria-hidden="true" />people on the voter list didn&apos;t vote</dt>
              <dd className="font-display text-[clamp(1.7rem,8vw,2.7rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums">{formatNumber(gap.didNotVote)}</dd>
            </div>
            <div className="flex flex-col-reverse justify-end">
              <dt className="mt-2 flex items-start gap-2 text-sm leading-5 text-body"><i className="mt-1 h-3 w-3 shrink-0 rounded-full bg-you" aria-hidden="true" />{gap.margin === 0 ? "votes between the top two, a tie" : "votes decided the seat"}</dt>
              <dd className="font-display text-[clamp(1.7rem,8vw,2.7rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums">{formatNumber(gap.margin)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-6 text-body">
            {scale === 1 ? "One dot is one person." : `One dot is about ${formatNumber(scale)} people.`}{" "}
            {beyond > 0
              ? "Filled dots are people who didn't vote. Empty ones are the rest of the winning margin, which was the bigger number here."
              : "All the dots are people who didn't vote. As many as the winning margin are lit."}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted">Voter lists can include people who have died or moved away. Counted from ECI&apos;s figures for {seat.name}: voters on the list minus votes cast.</p>
        </div>
        <GapDots gap={gap} label={`${people}. ${decided}.`} className="h-auto w-full max-w-[440px]" />
      </div>
    </Sticker>
  );
}
