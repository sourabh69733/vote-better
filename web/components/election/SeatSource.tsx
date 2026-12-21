import SourceNote from "@/components/election/SourceNote";
import type { ElectionResults, ResultSeat } from "@/lib/results";

// The source note for one seat, with the exact rows or page its candidates were read from.
export default function SeatSource({ results, seat }: { results: ElectionResults; seat: ResultSeat }) {
  const located = seat.candidates.map((candidate) => /^(?:Worksheet, row (\d+)|page (\d+), candidate row (\d+))$/.exec(candidate.locator)).filter((match) => match !== null);
  const rowNumbers = located.map((match) => Number(match[1] ?? match[3]));
  const rows = !rowNumbers.length ? undefined
    : located[0][2] ? `page ${located[0][2]}, rows ${Math.min(...rowNumbers)} to ${Math.max(...rowNumbers)}`
    : `worksheet rows ${Math.min(...rowNumbers)} to ${Math.max(...rowNumbers)}`;
  const file = seat.unopposed ? results.references.find((ref) => ref.title.includes("report 2A"))
    : seat.winnerOnly ? results.references.find((ref) => ref.title.includes("Successful")) : undefined;
  return <SourceNote data={results} rows={rows} file={file} />;
}
