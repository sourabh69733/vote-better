import type { Metadata } from "next";
import Link from "next/link";

import { Part, Sources } from "@/components/data/Data";
import { Head, Reading } from "@/components/reading/Reading";
import { BODY_LABEL, STATUS_LABEL, electionStatus, formatDay, groupElections, lastCheckedOn, listOf, termSources, todayIso, type Election } from "@/lib/elections";
import { mainAddress } from "@/lib/site";
import { elections } from "@/records/elections";

export const metadata: Metadata = {
  title: "Elections: live, upcoming and recent | Vote Better",
  alternates: mainAddress("/elections"),
  description: "Which elections are being held now, which are due, and which were counted recently, with the source of the dates for each one.",
};

export const revalidate = 3600;

function Dates({ election }: { election: Election }) {
  const rows: [string, React.ReactNode][] = [];
  if (election.announcedOn) rows.push(["Announced", formatDay(election.announcedOn)]);
  if (election.polls.length === 1) rows.push(["Polling", formatDay(election.polls[0].date)]);
  if (election.polls.length > 1) {
    rows.push(["Polling", (
      <ul key="polls">
        {election.polls.map((poll) => <li key={poll.date}>{formatDay(poll.date)}{poll.covers ? <span> · {poll.covers}</span> : null}</li>)}
      </ul>
    )]);
  }
  if (election.countingOn) rows.push(["Counting", formatDay(election.countingOn)]);
  if (election.termEndsOn) rows.push([election.polls.length ? "Term ended" : "Current term ends", formatDay(election.termEndsOn)]);
  return (
    <dl className="d-dates">
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

function ElectionItem({ election, today }: { election: Election; today: string }) {
  const status = electionStatus(election, today);
  return (
    <article className="d-item" aria-labelledby={`${election.id}-title`}>
      <div className="top">
        <div>
          <p className="d-small">{BODY_LABEL[election.body]} · {election.states.join(", ")}</p>
          <h3 id={`${election.id}-title`} className="r-h3"><Link href={`/elections/${election.id}`}>{election.name}</Link></h3>
          {election.seats ? <p className="d-small">{election.seats} {election.seats === 1 ? "seat" : "seats"}</p> : null}
        </div>
        <div className="mt-2 sm:mt-0">
          <p className="mb-2"><span className={`r-tag ${status === "polling" || status === "counting" ? "on" : ""}`}>{STATUS_LABEL[status]}</span></p>
          <Dates election={election} />
        </div>
      </div>
      {election.note ? <p className="mt-3 text-[.98rem]">{election.note}</p> : null}
      <div className="mt-1 flex flex-wrap gap-x-6">
        {election.siteHref ? <Link href={election.siteHref} className="b-link">Every seat&apos;s result →</Link> : <Link href={`/elections/${election.id}`} className="b-link">Details →</Link>}
        {election.resultsUrl ? <a href={election.resultsUrl} target="_blank" rel="noopener noreferrer" className="b-link">ECI results page ↗</a> : null}
      </div>
      <Sources sources={election.sources} label="Sources" />
    </article>
  );
}

function Section({ id, eyebrow, title, lead, children }: { id: string; eyebrow: string; title: string; lead: string; children: React.ReactNode }) {
  return <Part headingId={`${id}-heading`} kicker={eyebrow} title={title} lead={lead}><div className="d-body">{children}</div></Part>;
}

export default function ElectionsPage() {
  const today = todayIso();
  const groups = groupElections(elections, today);
  const checked = lastCheckedOn(elections);
  const reported = termSources(elections);

  return (
    <Reading>
      <Head kicker={`Election calendar${checked ? ` · checked ${formatDay(checked)}` : ""}`} title="What is being voted on">
        <p className="r-lead">
          Voting for the first time? <Link href="/share/first-time-voter">Share the three steps</Link>. Elections underway now, the ones due next, and the ones counted recently. Each one lists where its dates come from, in most cases an Election Commission of India (ECI) press note.{reported.length ? ` For elections ECI has not scheduled, the month the term ends is as reported by ${listOf(reported)}.` : ""} Dates ECI has not announced are left blank.
        </p>
      </Head>

      <Section id="now" eyebrow="01 / Now" title="Underway" lead="Polling or counting today, or announced with a schedule.">
        {groups.now.length ? groups.now.map((election) => <ElectionItem key={election.id} election={election} today={today} />) : (
          <p className="d-gap">
            No election is underway on {formatDay(today)}. The Election Commission has not announced the next schedule. The elections due next are listed below.
          </p>
        )}
      </Section>

      <Section id="upcoming" eyebrow="02 / Next" title="Due" lead="Assemblies whose term ends soon. ECI usually announces the schedule four to six weeks before polling.">
        {groups.upcoming.map((election) => <ElectionItem key={election.id} election={election} today={today} />)}
      </Section>

      <Section id="recent" eyebrow="03 / Recent" title="Counted" lead="Latest first. Results on this site are shown where the data has been imported and checked.">
        {groups.recent.map((election) => <ElectionItem key={election.id} election={election} today={today} />)}
      </Section>
    </Reading>
  );
}
