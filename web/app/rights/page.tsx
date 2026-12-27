import type { Metadata } from "next";
import Link from "next/link";
import ProtestExplorer from "@/components/ProtestExplorer";
import RightsCitation from "@/components/RightsCitation";
import RightsCustodyTimeline from "@/components/RightsCustodyTimeline";
import RightsReading from "@/components/RightsReading";
import { Head, Reading } from "@/components/reading/Reading";
import { protestTopics, rightsGlossary, rightsGroups, rightsPaths } from "@/lib/protest-guide";
import { LEGAL_AID_CHECKED_ON, currentLegalAidHelpline, rightsSources } from "@/lib/rights";
import { rightsReferences } from "@/lib/rights-references";
import { mainAddress } from "@/lib/site";
import "./rights.css";

export const metadata: Metadata = {
  title: "Protest, police and your rights | Vote Better",
  alternates: mainAddress("/rights"),
  description: "Explore India's core protest laws, police directions, FIRs, arrest safeguards and free legal aid, with official citations.",
};

export default function RightsPage() {
  const helpline = currentLegalAidHelpline();
  const explorerIds = ["peaceful-protest", "dispersal", "questioning", "preventive-action", "arrest-safeguards", "fir-process"];
  return <Reading>
    <Link href="/constitution" className="r-back">← The Constitution, simply</Link>
    <div className="g-top">
      <Head kicker="India&apos;s laws" title={<>Understand your rights.<br /><span>One situation at a time.</span></>}>
        <p className="r-lead">Protesting, going alone or in a group, police directions, FIRs and arrest. Start with the map, then open a topic for the detail and the law behind it.</p>
      </Head>
      <div className="r-box">
        <p className="font-bold">Need a lawyer now?</p>
        <a href={helpline ? "tel:" + helpline : rightsSources.nalsa.url} className="r-btn main my-2">{helpline ? "Free legal aid: " + helpline : "Open NALSA legal aid ↗"}</a>
        <p className="r-small">National helpline of the National Legal Services Authority, checked {new Date(`${LEGAL_AID_CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}.</p>
        <RightsCitation ids={["nalsa"]} />
      </div>
      <div className="r-small">
        <div className="flex flex-wrap gap-x-6">
          <span><strong>{protestTopics.length} topics</strong> with linked legal references</span>
          <span>Sources checked 10 Oct 2026</span>
          <span>Qualified legal review: pending</span>
        </div>
        <p className="mt-2">This is a source-based explanation of core rules, not an exhaustive legal handbook or advice on an individual case. Event-specific orders, special statutes and child-specific procedures may change the position.</p>
      </div>
    </div>

    <div className="g-page">
      <div className="min-w-0">
        <ProtestExplorer topics={protestTopics.filter((topic) => explorerIds.includes(topic.id))} />
        <section className="r-warn mt-8" aria-labelledby="location-heading">
          <h2 id="location-heading" className="r-h3">Your location and date still matter</h2>
          <p className="mt-1">A section 163 order can apply to an individual, an area or people visiting it. This page has not verified an order for your event. The written order, its boundaries, dates, prohibited acts and any amendments must be examined before drawing a conclusion.</p>
          <RightsCitation ids={["bnss-163"]} />
        </section>
        <RightsCustodyTimeline />
        <section aria-labelledby="detail-heading" id="detailed-guide" className="g-part">
          <p className="r-kicker">Go deeper</p>
          <h2 id="detail-heading" className="r-h2">The law, explained in detail</h2>
          <p className="mt-2 max-w-[40rem]">Open a topic. Each paragraph links to the statute, judgment or official service it describes.</p>
          {rightsGroups.map((group) => <section id={group.id} key={group.id} aria-labelledby={group.id + "-heading"} className="mt-7 scroll-mt-24">
            <h3 id={group.id + "-heading"} className="g-group">{group.title}</h3>
            <p className="mb-3 mt-1 max-w-[40rem]">{group.description}</p>
            <RightsReading topics={protestTopics.filter((topic) => topic.group === group.id)} />
          </section>)}
        </section>
        <section id="glossary" className="g-part" aria-labelledby="glossary-heading">
          <h2 id="glossary-heading" className="r-h2">The words, in plain language</h2>
          <dl className="mt-3 grid gap-x-10 gap-y-3 sm:grid-cols-2">{rightsGlossary.map((item) => <div key={item.term}>
            <dt className="font-bold">{item.term}</dt><dd>{item.text}<RightsCitation ids={item.references} /></dd>
          </div>)}</dl>
        </section>
        <section id="source-register" className="g-part" aria-labelledby="register-heading">
          <h2 id="register-heading" className="r-h2">Inspect the sources</h2>
          <p className="mt-2 max-w-[40rem]">PDF links open the cited document near the relevant page. The locator identifies the exact provision; a source-check date records our reading, not lawyer approval or a promise that a later amendment has been checked.</p>
          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer py-2 font-bold">Show all {Object.keys(rightsReferences).length} references</summary>
            <ul className="r-rows">{Object.entries(rightsReferences).map(([id, source]) => <li key={id} className="pb-3 pt-2">
              <p className="r-small">{source.kind === "judgment" ? "Court judgment" : source.kind === "service" ? "Official service / publication" : "Statutory text"}</p>
              <RightsCitation ids={[id]} />
              <p className="r-small">{source.locator}</p>
              <p className="r-small">Source checked: {source.checkedAt}</p>
            </li>)}</ul>
          </details>
        </section>
      </div>
      <aside className="g-aside">
        <nav aria-label="Rights guide chapters">
          <p className="g-group">On this page</p>
          <ul className="r-rows">{rightsGroups.map((group) => <li key={group.id}><a href={"#" + group.id} className="r-go">{group.title}</a></li>)}</ul>
          <a href="#glossary" className="r-back flex!">Plain-language glossary</a>
          <a href="#source-register" className="r-back flex!">Source register</a>
        </nav>
        <nav aria-label="Detailed situation pages">
          <h2 className="g-group">Go straight to your situation</h2>
          <ul className="r-rows">{rightsPaths.map((path) => <li key={path.id}><Link href={"/rights/" + path.id} className="r-go">{path.title}<span aria-hidden="true">→</span></Link></li>)}</ul>
        </nav>
      </aside>
    </div>
  </Reading>;
}
