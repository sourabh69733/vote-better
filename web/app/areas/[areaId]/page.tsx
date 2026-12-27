import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAreaOverview, listAreaOverviews } from "@/lib/civic-area";
import { Button, Part } from "@/components/data/Data";
import { Head, Reading } from "@/components/reading/Reading";
import { ResultCoverage } from "@/components/ResultCoverage";
import { ElectionResult } from "@/components/ElectionResult";
import { FundSummary } from "@/components/profile/FundWorks";
import { firstWithFunds } from "@/lib/mp-funds";
import { mainAddress } from "@/lib/site";

interface PageProps {
  params: Promise<{ areaId: string }>;
}

export function generateStaticParams() {
  return listAreaOverviews().map(({ area }) => ({ areaId: area.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { areaId } = await params;
  const overview = getAreaOverview(areaId);
  if (!overview) return { title: "Area not found" };
  return {
    title: `${overview.area.label} | Vote Better`,
    alternates: mainAddress(`/areas/${areaId}`),
    description: `Who holds office in the ${overview.area.label}, ${overview.area.state}, since when, and the official records that show it.`,
  };
}

export default async function AreaPage({ params }: PageProps) {
  const { areaId } = await params;
  const overview = getAreaOverview(areaId);
  if (!overview) notFound();
  const fund = firstWithFunds(overview.links.map((link) => link.person));

  return (
    <Reading>
      <nav aria-label="Breadcrumb" className="d-crumbs">
        <Link href="/">Home</Link>
        <span><span aria-hidden="true">/</span> {overview.area.name}</span>
      </nav>
      <div className="mt-2">
        <Head kicker={`${overview.area.state} / ${overview.area.kind.replaceAll("_", " ")}`} title={overview.area.name}>
          <p className="r-lead">{overview.area.label}</p>
          <p className="d-meta"><strong>{overview.links.length}</strong> verified {overview.links.length === 1 ? "office holder" : "office holders"} in this area</p>
        </Head>
      </div>

      <Part headingId="holders-heading" kicker="People" title="Who holds office here">
        <div className="d-body">
          {overview.links.map((link) => (
            <article key={link.id} className="d-item">
              <p className="r-kicker">{link.office.title}</p>
              <h3 className="d-name">{link.person.name}</h3>
              <p className="d-meta">In office from {link.startedOn} · Reviewed {link.reviewedOn}</p>
              <p className="my-4"><Button href={`/people/${link.person.slug}`} main={overview.links.length === 1}>View profile <span aria-hidden="true">↗</span></Button></p>
              <p className="d-cap">Evidence for this connection</p>
              <ul className="d-lines">
                {link.sources.map((source) => <li key={source.id}><a href={source.url} target="_blank" rel="noopener noreferrer" className="tap">{source.title} ↗</a></li>)}
              </ul>
            </article>
          ))}
        </div>
      </Part>

      <Part headingId="map-heading" kicker="Relationships" title="Follow the connection" lead="See how this area connects to its public office and current holder. Select a line to see its source.">
        <div className="d-cols">
          {overview.links.map((link) => (
            <ol key={link.id} className="d-time">
              <li><strong>{overview.area.name}</strong></li>
              <li>{link.office.title}</li>
              <li><strong>{link.person.name}</strong></li>
            </ol>
          ))}
        </div>
        <p className="mt-6"><Button href={`/areas/${overview.area.id}/relationships`}>Open relationship map <span aria-hidden="true">↗</span></Button></p>
      </Part>

      {fund && <FundSummary funds={fund.funds} name={fund.person.name} />}
      <ElectionResult areaId={overview.area.id} />
      <ResultCoverage areaId={overview.area.id} />

      <p className="d-small mt-9">Only verified relationships appear. Missing offices and location matches are not inferred.</p>
    </Reading>
  );
}
