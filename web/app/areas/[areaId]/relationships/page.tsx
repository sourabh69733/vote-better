import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAreaGraph } from "@/lib/civic-graph";
import { getAreaOverview, listAreaOverviews } from "@/lib/civic-area";
import { mainAddress } from "@/lib/site";
import { Head, Reading } from "@/components/reading/Reading";
import RelationshipGraph from "./RelationshipGraph";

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
    title: `${overview.area.name} relationship map | Vote Better`,
    alternates: mainAddress(`/areas/${areaId}/relationships`),
    description: `How ${overview.area.name} is represented: the area, its office and who holds it, with the records behind each link.`,
  };
}

export default async function RelationshipsPage({ params }: PageProps) {
  const { areaId } = await params;
  const overview = getAreaOverview(areaId);
  const graph = getAreaGraph(areaId);
  if (!overview || !graph) notFound();

  return (
    <Reading>
      <Link href={`/areas/${areaId}`} className="r-back">← {overview.area.name} overview</Link>
      <div className="mt-2">
        <Head kicker="Verified connections" title={<>How {overview.area.name} is represented</>}>
          <p className="r-lead">
            This view follows verified connections from an area to its offices and
            their current holders. Select a connection to inspect the original records.
          </p>
        </Head>
      </div>
      <RelationshipGraph graph={graph} />
      <p className="r-small mt-5">
        Only verified relationships appear here. Missing offices or people are not inferred.
      </p>
    </Reading>
  );
}
