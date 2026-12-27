import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RightsCitation from "@/components/RightsCitation";
import RightsCustodyTimeline from "@/components/RightsCustodyTimeline";
import RightsReading from "@/components/RightsReading";
import { Head, Reading } from "@/components/reading/Reading";
import { protestTopics, rightsPaths } from "@/lib/protest-guide";
import { LEGAL_AID_CHECKED_ON, currentLegalAidHelpline, rightsSources } from "@/lib/rights";
import { mainAddress } from "@/lib/site";
import "../rights.css";

type Props = { params: Promise<{ situation: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { situation } = await params;
  const path = rightsPaths.find((item) => item.id === situation);
  if (!path) return { title: "Page not found" };
  return {
    title: `${path.title}: your rights | Vote Better`,
    alternates: mainAddress(`/rights/${path.id}`),
    description: `${path.title}: what Indian law says, with the sections it comes from and how to reach free legal aid. Legal review is pending.`,
  };
}

export default async function RightsSituationPage({ params }: Props) {
  const { situation } = await params;
  const path = rightsPaths.find((item) => item.id === situation);
  if (!path) notFound();
  const topics = path.topics.map((id) => protestTopics.find((topic) => topic.id === id)!);
  const helpline = currentLegalAidHelpline();
  const showTimeline = ["detained", "arrested", "injured", "family-member-missing"].includes(situation);
  return <Reading>
    <Link href="/rights" className="r-back">← Protest and rights guide</Link>
    <Head kicker="India&apos;s laws / legal help" title={path.title}>
      <div className="r-box mt-5 max-w-[760px]">
        <p className="r-small">Start here</p>
        <p className="r-lead mt-0!">{topics[0].summary}</p>
        <RightsCitation ids={[...new Set(topics[0].paragraphs.flatMap((paragraph) => paragraph.references))]} />
      </div>
      <p className="r-small mt-4">Sources checked 10 Oct 2026. Qualified legal review is pending. These paragraphs explain the cited records; the applicable provision, actual order and circumstances determine an individual case.</p>
    </Head>
    <div className="g-page">
      <div className="min-w-0">
        <section aria-labelledby="detail-heading">
          <h2 id="detail-heading" className="r-h2">Understand the details</h2>
          <p className="mb-3 mt-1 max-w-[40rem]">The relevant topics are open below. Collapse a topic to keep only its summary.</p>
          <RightsReading topics={topics} expanded />
        </section>
        {showTimeline && <RightsCustodyTimeline />}
        <section className="r-warn mt-8">
          <h2 className="r-h3">An order can change the position</h2>
          <p className="mt-1">This guide has not verified an event-specific restriction. Section 163 orders have defined acts, locations, people and dates. The actual document and any amendment, extension or withdrawal need checking.</p>
          <RightsCitation ids={["bnss-163"]} />
        </section>
      </div>
      <aside className="g-aside">
        <section className="r-box">
          <h2 className="g-group">Get human legal help</h2>
          <p className="mt-1">Legal services authorities in every state and district give free legal aid to eligible people. NALSA runs the national helpline.</p>
          {helpline && <a href={"tel:" + helpline} className="my-1 inline-flex min-h-12 items-center text-[1.8rem] font-extrabold underline underline-offset-4">{helpline}</a>}
          <p className="r-small mt-1">Checked {new Date(`${LEGAL_AID_CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}.</p>
          <a href={rightsSources.nalsa.url} target="_blank" rel="noopener noreferrer" className="r-btn main mb-1 mt-3">NALSA, free legal aid ↗</a>
        </section>
        <nav aria-label="Other rights situations">
          <h2 className="g-group">Other situations</h2>
          <ul className="r-rows">{rightsPaths.filter((item) => item.id !== situation).map((item) => <li key={item.id}><Link href={"/rights/" + item.id} className="r-go">{item.title}</Link></li>)}</ul>
        </nav>
      </aside>
    </div>
  </Reading>;
}
