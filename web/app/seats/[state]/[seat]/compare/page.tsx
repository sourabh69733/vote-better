import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { candidateHref, findSeat, formatNumber, requireResults, type ResultCandidate, seatHref } from "@/lib/results";
import { mainAddress } from "@/lib/site";
import { Party } from "@/components/ballot/Ballot";
import { Bar, Crumbs } from "@/components/data/Data";
import SourceNote from "@/components/election/SourceNote";
import { Head, Reading } from "@/components/reading/Reading";
import { partyColor } from "@/lib/party-colors";

interface PageProps {
  params: Promise<{ state: string; seat: string }>;
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state, seat: slug } = await params;
  const seat = findSeat("lok-sabha-2024", state, slug);
  if (!seat) return { title: "Seat not found" };
  return {
    title: `Compare candidates in ${seat.name} | Vote Better`,
    alternates: mainAddress(`${seatHref(seat)}/compare`),
    description: `Put two 2024 Lok Sabha candidates in ${seat.name}, ${seat.state} side by side: party, votes and vote share, from ECI's result.`,
  };
}

const genderLabel = { female: "Female", male: "Male", third: "Third gender" } as const;
const categoryLabel: Record<string, string> = { GENERAL: "General", SC: "Scheduled Caste", ST: "Scheduled Tribe" };

export default async function ComparePage({ params, searchParams }: PageProps) {
  const { state, seat: slug } = await params;
  const seat = findSeat("lok-sabha-2024", state, slug);
  if (!seat || seat.candidates.length < 2) notFound();
  const query = await searchParams;
  const pick = (value: string | string[] | undefined, fallback: ResultCandidate) =>
    seat.candidates.find((candidate) => candidate.slug === value) ?? fallback;
  const a = pick(query.a, seat.candidates[0]);
  const b = pick(query.b, seat.candidates[a.slug === seat.candidates[1].slug ? 0 : 1]);
  const data = requireResults("lok-sabha-2024");
  const party = (code: string) => data.parties[code]?.name ?? code;

  const rows: { label: string; value: (c: ResultCandidate) => string; pending?: boolean }[] = [
    { label: "Party", value: (c) => party(c.party) },
    { label: "Result", value: (c) => (c.rank === 1 ? "Won" : `Finished ${c.rank} of ${seat.candidates.length}`) },
    { label: "Votes", value: (c) => formatNumber(c.votes) },
    { label: "Share of valid votes", value: (c) => `${c.shareOfValidVotes.toFixed(2)}%` },
    { label: "Postal votes", value: (c) => formatNumber(c.postalVotes) },
    { label: "Age at the election", value: (c) => (c.age === null ? "Not stated" : String(c.age)) },
    { label: "Gender", value: (c) => (c.gender ? genderLabel[c.gender] : "Not stated") },
    { label: "Category", value: (c) => (c.category ? categoryLabel[c.category] ?? c.category : "Not stated") },
    { label: "Election symbol", value: (c) => c.partySymbol ?? "Not stated" },
    { label: "Education", value: () => "Not collected yet", pending: true },
    { label: "Declared assets", value: () => "Not collected yet", pending: true },
    { label: "Declared cases", value: () => "Not collected yet", pending: true },
  ];

  const select = (name: "a" | "b", selected: ResultCandidate) => (
    <label className="d-pick">
      {name === "a" ? "First" : "Second"}
      <select name={name} defaultValue={selected.slug}>
        {seat.candidates.map((candidate) => (
          <option key={candidate.slug} value={candidate.slug}>{candidate.rank}. {candidate.name} ({candidate.party})</option>
        ))}
      </select>
    </label>
  );

  return (
    <Reading>
      <Crumbs items={[{ href: "/seats", label: "All seats" }, { href: seatHref(seat), label: seat.name }]} />
      <div className="mt-2">
        <Head title={<>Compare candidates in {seat.name}</>}>
          <p className="d-meta">Lok Sabha 2024 · {seat.state} · Only checked facts are shown.</p>
        </Head>
      </div>

      <form method="get" className="mt-6 grid max-w-[50rem] gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        {select("a", a)}
        {select("b", b)}
        <button type="submit" className="r-btn main justify-self-start">Compare</button>
      </form>

      <section className="d-versus mt-8 max-w-[50rem]" aria-label="Comparison">
        <div className="who">
          {[a, b].map((candidate) => <Link key={candidate.slug} href={candidateHref(seat, candidate)}>{candidate.name}</Link>)}
        </div>
        <div>
          <span className="what">Vote share</span>
          {[a, b].map((candidate) => <Bar key={candidate.slug} percent={candidate.shareOfValidVotes} />)}
        </div>
        <dl>
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="what">{row.label}</dt>
              {[a, b].map((candidate) => (
                <dd key={candidate.slug} className={row.pending ? "none" : undefined}>{row.label === "Party" ? <Party color={partyColor(candidate.party)}>{row.value(candidate)}</Party> : row.value(candidate)}</dd>
              ))}
            </div>
          ))}
        </dl>
      </section>

      {a.slug !== b.slug && (
        <p className="r-lead">
          {a.votes === b.votes ? `${a.name} and ${b.name} got the same number of votes.` : `${a.votes > b.votes ? a.name : b.name} got ${formatNumber(Math.abs(a.votes - b.votes))} more votes than ${a.votes > b.votes ? b.name : a.name}.`}
        </p>
      )}

      <SourceNote data={data} rows={`worksheet rows ${a.locator.replace("Worksheet, row ", "")} and ${b.locator.replace("Worksheet, row ", "")}`} />
    </Reading>
  );
}
