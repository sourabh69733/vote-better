import { Figures, Part } from "@/components/data/Data";
import { formatDay } from "@/lib/elections";
import { MILESTONES, type FundWork, type Milestone, type MpFunds } from "@/lib/mp-funds";
import { formatShort } from "@/lib/results";

const rupees = (value: number) => `₹${formatShort(value)}`;

// The mark each step has in the bar, in the key under it and beside each work.
const KEY: Record<Milestone, string> = { completed: "a", sanctioned: "b", recommended: "c" };

function WorkItem({ work }: { work: FundWork }) {
  const step = MILESTONES.find((item) => item.id === work.milestone)!;
  const amount = work.completed?.amount ?? work.sanctioned?.amount ?? work.recommended?.amount;
  const dates = [
    work.recommended && `recommended ${formatDay(work.recommended.on)}`,
    work.sanctioned && `sanctioned ${formatDay(work.sanctioned.on)}`,
    work.completed && `completed ${formatDay(work.completed.on)}`,
  ].filter(Boolean).join(" · ");
  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="min-w-0 font-bold">{work.activity}</p>
        <span className="inline-flex items-center gap-2 font-semibold" title={step.who}><i className={`d-key ${KEY[work.milestone]}`} aria-hidden="true" />{step.label}</span>
      </div>
      <p>{work.description ?? "Description is in Hindi, which the public dashboard does not send intact."}</p>
      <p className="d-small mt-1">
        {amount !== undefined && <b className="text-[var(--b-ink)]">{rupees(amount)}</b>}
        {dates && ` · ${dates}`}
        {work.paid > 0 && ` · ${rupees(work.paid)} paid`}
        {work.stage && ` · portal stage: ${work.stage}`}
      </p>
    </li>
  );
}

// A short version for seat and area pages; the full list stays on the MP's profile.
// `href` opens the full list of works; it defaults to the hand-checked profile.
export function FundSummary({ funds, name, href = `/people/${funds.personId}#funds` }: { funds: MpFunds; name: string; href?: string }) {
  return (
    <Part headingId="fund-summary-heading" kicker="MP fund (MPLADS)" title={<>What {name}&apos;s MP fund is paying for</>}>
      <Figures className="three" items={[
        ["Asked for", String(funds.totals.recommended.count), rupees(funds.totals.recommended.amount)],
        ["Marked done", String(funds.reached.completed), "by the agency"],
        ["Paid out", rupees(funds.paid), `of ${rupees(funds.allocated)}`],
      ]} />
      <p className="mt-4"><a href={href} className="b-link">See every work and its status →</a></p>
      <p className="d-small">{funds.source.title} · collected {formatDay(funds.collectedOn)}</p>
    </Part>
  );
}

// Works paid for from the MP's local area fund, shown as steps: each badge says who acted.
export default function FundWorks({ funds }: { funds: MpFunds }) {
  const total = funds.works.length;
  const [latest, rest] = [funds.works.slice(0, 5), funds.works.slice(5)];
  return (
    <>
      <Figures items={[
        ["Fund for this term so far", rupees(funds.allocated), `since ${formatDay(funds.tenureStart)}`],
        ["Asked for", rupees(funds.totals.recommended.amount), `${funds.totals.recommended.count} works`],
        ["Approved", rupees(funds.totals.sanctioned.amount), `${funds.totals.sanctioned.count} works`],
        ["Paid out", rupees(funds.paid), "to agencies and vendors"],
      ]} />

      <div className="d-block mt-8">
        <p className="d-cap">How far each of the {total} works has got</p>
        <div className="d-split mt-3" role="img" aria-label={`${funds.reached.recommended} recommended only, ${funds.reached.sanctioned} sanctioned, ${funds.reached.completed} completed`}>
          {(["completed", "sanctioned", "recommended"] as const).map((step) => (
            <span key={step} className={KEY[step]} style={{ flexGrow: funds.reached[step] }} />
          ))}
        </div>
        <ol className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.2rem),1fr))] gap-4">
          {MILESTONES.map((step) => (
            <li key={step.id}>
              <span className="inline-flex items-center gap-2 font-semibold"><i className={`d-key ${KEY[step.id]}`} aria-hidden="true" />{step.label}</span>
              <p className="d-num">{funds.reached[step.id]}</p>
              <p className="d-small">{step.who}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="d-block mt-8">
        <p className="d-cap">Latest works</p>
        <ul className="d-lines">{latest.map((work) => <WorkItem key={work.id} work={work} />)}</ul>
        {rest.length > 0 && (
          <details className="d-more">
            <summary>All {total} works</summary>
            <ul className="d-lines">{rest.map((work) => <WorkItem key={work.id} work={work} />)}</ul>
          </details>
        )}
      </div>

      <p className="d-small mt-4">
        From the <a href={funds.source.url} target="_blank" rel="noopener noreferrer">{funds.source.title} ↗</a> ({funds.source.publisher}), collected {formatDay(funds.collectedOn)}.
        It holds works entered on eSAKSHI, which began on 1 April 2023. &quot;Completed&quot; means the implementing agency marked the work done; this site has not checked any work on the ground.
      </p>
    </>
  );
}
