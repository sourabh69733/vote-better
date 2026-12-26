import { todayIso } from "@/lib/elections";
import { homeRounds, homeSeats } from "@/lib/home";
import { isResultElection } from "@/lib/results";
import { elections } from "@/records/elections";

// One state's seats for the seat picker on the home page, fetched when someone picks that state. Made at build time.
export const dynamic = "force-static";
export const dynamicParams = false;

// Every state with an election to come in the calendar, not only the ones on the home page today: those change with
// the date, and this list stays as it is until the next build.
export const generateStaticParams = () => homeRounds(elections, todayIso()).map(({ id }) => ({ election: id }));

export async function GET(_request: Request, { params }: { params: Promise<{ election: string }> }) {
  const { election } = await params;
  if (!isResultElection(election)) return new Response("Not found", { status: 404 });
  return Response.json(homeSeats(election), { headers: { "X-Robots-Tag": "noindex" } });
}
