import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Head, Reading } from "@/components/reading/Reading";
import "@/components/data/data.css";
import { getFactTrace, jaipurPublication } from "@/lib/publication";
import { getPersonProfile } from "@/lib/verified-profile";
import { mainAddress } from "@/lib/site";

interface PageProps {
  params: Promise<{ factId: string }>;
}

export function generateStaticParams() {
  return jaipurPublication.facts.map((fact) => ({ factId: fact.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { factId } = await params;
  const fact = getFactTrace(jaipurPublication, factId);
  if (!fact) return { title: "Fact not found" };
  const person = getPersonProfile(fact.subjectId)?.name;
  return {
    title: `${label(fact.predicate)}${person ? `, ${person}` : ""}: source | Vote Better`,
    alternates: mainAddress(`/facts/${factId}`),
    description: "Where this fact comes from: the official document, the place in it, and when it was captured, checked and published.",
  };
}

function display(value: unknown): string {
  return typeof value === "number" ? value.toLocaleString("en-IN") :
    typeof value === "string" ? value : JSON.stringify(value);
}

function label(predicate: string): string {
  const known: Record<string, string> = {
    "candidate.name": "Candidate name",
    "candidate.party": "Party on election return",
    "candidate.votesPolled": "Votes received",
  };
  return known[predicate] ?? predicate.replaceAll(".", " ");
}

export default async function FactPage({ params }: PageProps) {
  const { factId } = await params;
  const fact = getFactTrace(jaipurPublication, factId);
  if (!fact) notFound();
  const hasProfile = getPersonProfile(fact.subjectId) !== null;
  const returnPath = hasProfile ? `/people/${fact.subjectId}` :
    jaipurPublication.coverage !== "not-assessed" ? `/areas/${jaipurPublication.coverage.areaId}` : "/";

  return (
    <Reading>
      <Link href={returnPath} className="r-back">
        ← {hasProfile ? "Person profile" : "Election result"}
      </Link>
      <div className="mt-2">
        <Head kicker="Source trail" title={label(fact.predicate)}>
          <p className="d-big mt-5!">{display(fact.value)}</p>
          <p className="d-meta">Published {fact.publishedAt}</p>
        </Head>
      </div>

      <section className="r-sec" aria-label="Evidence details">
        <h2 className="r-h2">How this fact was checked</h2>
        <dl className="r-body r-facts">
          <div><dt>Source</dt><dd><a href={fact.source.url} target="_blank" rel="noopener noreferrer" className="b-link">Open official document ↗</a></dd></div>
          <div><dt>Location in source</dt><dd>{fact.source.locator}</dd></div>
          <div><dt>Document hash</dt><dd className="break-all font-normal!">{fact.source.contentHash}</dd></div>
          <div><dt>Source date</dt><dd>{fact.source.validFrom ? `${fact.source.validFrom.originalText} (${fact.source.validFrom.precision})` : "Not stated"}</dd></div>
          <div><dt>Captured</dt><dd>{fact.source.capturedAt}</dd></div>
          <div><dt>Normalized</dt><dd>{fact.source.normalizedAt} · {fact.source.normalizerVersion}</dd></div>
          <div><dt>Recorded</dt><dd>{fact.source.recordedAt}</dd></div>
          <div><dt>Reviewed</dt><dd>{fact.reviewedAt}</dd></div>
          <div><dt>Review method</dt><dd>{fact.reviewMethod === "agent-visual-check" ? "Agent visual check of the official document" : "Recorded reviewer decision"}</dd></div>
          <div><dt>Published</dt><dd>{fact.publishedAt}</dd></div>
          <div><dt>Revision</dt><dd className="break-all font-normal!">{fact.revisionId}</dd></div>
          {fact.priorFactId && <div><dt>Earlier version</dt><dd><Link href={`/facts/${fact.priorFactId}`}>View previous fact</Link></dd></div>}
        </dl>
      </section>
    </Reading>
  );
}
