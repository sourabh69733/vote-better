import type { Metadata } from "next";
import Link from "next/link";

import { Head, Reading, Section } from "@/components/reading/Reading";
import { loadDeclared } from "@/lib/declared";
import { formatDay, todayIso } from "@/lib/elections";
import { loadNominations } from "@/lib/nominations";
import { resultsCovered } from "@/lib/results";
import { freshnessOf, sourceStatuses, type Freshness } from "@/lib/sync-status";
import { mainAddress } from "@/lib/site";
import { elections } from "@/records/elections";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "About and data sources | Vote Better",
  alternates: mainAddress("/about"),
  description: "Which elections and seats Vote Better covers so far, how each fact is checked, and when each source was last looked at.",
};

const FRESHNESS: Record<Exclude<Freshness, "current">, string> = {
  overdue: "Overdue",
  retrying: "Last check failed, retrying",
  "not-checked": "Not checked yet",
};

export default function AboutPage() {
  const today = todayIso();
  const covered = resultsCovered();
  const listed = elections.filter((election) => loadNominations(election.id));
  return (
    <Reading>
      <Head title="About Vote Better">
        <p className="r-lead">
          Vote Better helps people understand who represents them and who contests
          their elections. Each area, office and person is added with checked public
          records. Lok Sabha results cover the whole country; Jaipur and Jaipur Rural are the
          first areas with full profiles.
        </p>
      </Head>

      <Section title="How we handle evidence">
        <ul className="r-list">
          <li>Each displayed factual record links to its original source.</li>
          <li>Office status is checked at a stated date and can change.</li>
          <li>Parliamentary questions show activity, not completed local work.</li>
          <li>MP biography fields checked against saved Sansad responses are labelled as source checked. Independent review is a separate step.</li>
          <li>Missing information is left blank rather than shown as zero.</li>
          <li>There is no candidate ranking or recommendation yet.</li>
        </ul>
      </Section>

      <Section title="Current scope">
        <ul className="r-list">
          <li>Results: every Lok Sabha seat in {covered.lokSabha}, and every assembly seat in {covered.assemblies}.</li>
          <li>
            Candidate lists: who filed and who was on the ballot. New elections are added once they are announced. So far:
            <ul className="r-list mt-2">
              {listed.map((election) => (
                <li key={election.id}><Link href={`/elections/${election.id}`}>{election.name}</Link>{loadDeclared(election.id) ? ", with the results ECI declared" : ""}</li>
              ))}
            </ul>
          </li>
          <li>Full profiles and MP fund works: the MPs for Jaipur and Jaipur Rural.</li>
          <li>Not covered yet: assembly results in other states, most bye-election results, city wards and councillors, affidavit details outside Jaipur, and a complete record of constituency work.</li>
          <li>Switched off until reuse terms are confirmed: finding your seat by PIN, and the Digital Sansad MP directory.</li>
        </ul>
        <p>Each page shows when its sources were checked.</p>
      </Section>

      <Section id="sources-heading" title="Sources and when we last checked them" text={false}>
        <p className="mb-3 max-w-[40rem]">A scheduled job checks each source for changes. New data reaches the site only after a person reviews it.</p>
        <ul className="r-rows">
          {sourceStatuses.map((source) => {
            const freshness = freshnessOf(source, today);
            return (
              <li key={source.id} className="pb-3 sm:flex sm:items-end sm:justify-between sm:gap-6">
                <div className="min-w-0">
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="block pb-1.5 pt-4 font-semibold leading-snug underline underline-offset-4">{source.title} ↗</a>
                  <p className="r-small">{source.owner} · {source.refreshDays === null ? "fixed archive" : `checked every ${source.refreshDays === 1 ? "day" : `${source.refreshDays} days`}`}</p>
                </div>
                <div className="r-small flex shrink-0 flex-wrap items-center gap-2">
                  {source.lastChecked && <span>Last checked {formatDay(source.lastChecked)}</span>}
                  {freshness !== "current" && <span className="r-tag">{FRESHNESS[freshness]}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Other sources to connect">
        <p>These sources are not connected to the MP profiles. A few Jaipur candidate disclosures cite MyNeta manually. Its terms require written consent for automated collection, so there is no MyNeta scraper.</p>
        <ul className="r-list">
          <li><a href="https://www.eci.gov.in/affidavit-portal" target="_blank" rel="noopener noreferrer">Election Commission affidavits</a> for candidates&apos; filed disclosures</li>
          <li><a href="https://prsindia.org/mptrack" target="_blank" rel="noopener noreferrer">PRS MP Track</a> for parliamentary participation</li>
          <li><a href="https://www.myneta.info/" target="_blank" rel="noopener noreferrer">MyNeta</a> for affidavit summaries across elections</li>
        </ul>
      </Section>

      <div className="r-sec block!">
        <p className="r-small">
          This independent open-source project is not affiliated with the
          Election Commission, Parliament or any political party.
        </p>
        <Link href="/" className="r-back mt-2">← Home</Link>
      </div>
    </Reading>
  );
}
