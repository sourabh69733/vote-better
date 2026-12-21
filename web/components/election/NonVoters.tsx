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
export default function NonVoters({ seat, year, className = "" }: { seat: ResultSeat; year: number; className?: string }) {
  const gap = turnoutGap(seat);
  if (!gap) {
    return (
      <section className={className} aria-labelledby="non-voters-heading">
        <h2 id="non-voters-heading" className="b-h2">Who didn&apos;t vote</h2>
        <p className="b-note">Not shown for this seat. {whyNoTurnoutGap(seat)}</p>
      </section>
    );
  }
  const { scale, beyond } = dotField(gap);
  const people = `${formatNumber(gap.didNotVote)} people on the voter list didn't vote`;
  const decided = gap.margin === 0 ? "The top two candidates tied" : `${formatNumber(gap.margin)} ${gap.margin === 1 ? "vote" : "votes"} decided the seat`;
  return (
    <section className={className} aria-labelledby="non-voters-heading">
      <h2 id="non-voters-heading" className="b-h2">Who didn&apos;t vote in {year}</h2>
      <dl className="b-pair">
        <div><dt>people on the voter list didn&apos;t vote</dt><dd>{formatNumber(gap.didNotVote)}</dd></div>
        <div data-lit=""><dt>{gap.margin === 0 ? "votes between the top two, a tie" : gap.margin === 1 ? "vote decided the seat" : "votes decided the seat"}</dt><dd>{formatNumber(gap.margin)}</dd></div>
      </dl>
      <GapDots gap={gap} label={`${people}. ${decided}.`} className="block h-auto w-full max-w-[400px]" />
      <p className="b-note">
        {scale === 1 ? "One dot is one person." : `One dot is about ${formatNumber(scale)} people.`}{" "}
        {beyond > 0
          ? "Filled dots are people who didn't vote. Empty ones are the rest of the winning margin, which was the bigger number here."
          : "All the dots are people who didn't vote. As many as the winning margin are violet."}
      </p>
      <p className="b-note">Voter lists can include people who have died or moved away. Counted from ECI&apos;s figures for {seat.name}: voters on the list minus votes cast.</p>
    </section>
  );
}
