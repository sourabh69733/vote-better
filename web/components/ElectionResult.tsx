import { Part } from "@/components/data/Data";
import { CandidateResultList } from "./CandidateResultList";
import { getAreaElectionResult } from "@/lib/publication";

export function ElectionResult({ areaId }: { areaId: string }) {
  const candidates = getAreaElectionResult(areaId);
  if (!candidates) return null;
  const year = candidates[0].resultDate?.slice(0, 4);

  return (
    <Part headingId="election-result-heading" kicker="Election" title={year ? `${year} election result` : "Election result"} lead="Candidate votes from the reviewed official return. Select Source to see the document, row and review dates.">
      <CandidateResultList candidates={candidates} />
    </Part>
  );
}
