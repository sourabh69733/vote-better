import { findDeclaredSeat } from "@/lib/declared";
import { findNominationSeat, loadNominations } from "@/lib/nominations";
import { isResultElection, loadResults } from "@/lib/results";
import { previewResponse, previewSize } from "@/lib/share/preview-image";
import { candidatePreview, seatPreview } from "@/lib/share/previews";
import { elections } from "@/records/elections";

export const size = previewSize;
export const contentType = "image/png";
export const alt = "This seat's election on Vote Better";

// The result once it is here; until then the seat's candidate list, as on the page.
export default async function Image({ params }: { params: Promise<{ id: string; state: string; seat: string }> }) {
  const { id, state, seat: slug } = await params;
  if (isResultElection(id) && loadResults(id)) return previewResponse(seatPreview(id, state, slug));
  const election = elections.find((item) => item.id === id);
  const nominations = loadNominations(id);
  const seat = findNominationSeat(id, state, slug);
  return previewResponse(election && nominations && seat ? candidatePreview(election, nominations, seat, { declared: Boolean(findDeclaredSeat(id, state, slug)?.result) }) : null);
}
