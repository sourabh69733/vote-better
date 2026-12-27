import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Party } from "@/components/ballot/Ballot";
import { SeatRow } from "@/components/data/Data";
import { Head, Reading } from "@/components/reading/Reading";
import { candidateHref, ELECTION_INFO, ordinal, requireResults, RESULT_ELECTIONS, resultsCovered, searchSeats, seatHref, seatWinner, statesOf, yearOf, type SeatMatch } from "@/lib/results";
import { pinLookupAvailable } from "@/lib/my-area";
import { partyColor } from "@/lib/party-colors";
import { mainAddress } from "@/lib/site";

const covered = resultsCovered();

export const metadata: Metadata = {
  title: "Find your seat | Vote Better",
  alternates: mainAddress("/seats"),
  description: `Every Lok Sabha seat in ${covered.lokSabha}, and every assembly seat in ${covered.assemblies}: who won, everyone who contested, and the official ECI source.`,
};

interface PageProps { searchParams: Promise<{ q?: string | string[] }> }

const party = (id: (typeof RESULT_ELECTIONS)[number], code: string) => requireResults(id).parties[code]?.name ?? code;

function MatchRow({ match }: { match: SeatMatch }) {
  const winner = seatWinner(match.seat);
  // Group matched people by name so "won in 2019 and 2014" reads as one line.
  const people = new Map<string, { party: string; years: string[]; won: boolean; first?: SeatMatch["people"][number] }>();
  for (const person of match.people) {
    const entry = people.get(person.candidate.name) ?? { party: person.candidate.party, years: [], won: false, first: person };
    entry.years.push(`${yearOf(person.id)} (${person.candidate.rank === 1 ? "won" : ordinal(person.candidate.rank)})`);
    entry.won ||= person.candidate.rank === 1;
    people.set(person.candidate.name, entry);
  }
  return (
    <li className="border-b border-[var(--b-ink)] py-1">
      <Link href={seatHref(match.seat, match.id)} className="d-row match">
        <span>
          <span className="name">{match.seat.name} <span className="sub inline! font-normal">· {ELECTION_INFO[match.id].seatLabel} · {match.seat.state}</span></span>
          {winner && <span className="sub">{yearOf(match.id)}: {winner.name}, <Party color={partyColor(winner.party)}>{party(match.id, winner.party)}{winner.how === "unopposed" ? " (unopposed)" : ""}</Party></span>}
        </span>
      </Link>
      {[...people].map(([name, entry]) => (
        <p key={name} className="mb-2 text-[.95rem]">
          Matched: {entry.first && entry.first.id === "lok-sabha-2024" ? <Link href={candidateHref(match.seat, entry.first.candidate)}>{name}</Link> : <b>{name}</b>} ({entry.party}), {entry.years.join(", ")}
        </p>
      ))}
      <p className="r-chips mb-3">
        {match.years.map((id) => (
          <Link key={id} href={seatHref(match.seat, id)} className="r-chip">{ELECTION_INFO[id].label}</Link>
        ))}
      </p>
    </li>
  );
}

export default async function SeatsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  // The home search box takes a PIN too; send it to the my-area page when PIN lookup is available.
  const isPin = /^\d{6}$/.test(query);
  if (isPin && pinLookupAvailable()) redirect(`/my-area?pin=${query}`);
  const latest = requireResults("lok-sabha-2024");
  const matches = query ? searchSeats(query) : [];

  return (
    <Reading>
      <Head kicker="Lok Sabha and assembly results" title="Find your seat">
        <p className="r-lead">Search your constituency, your state, or the name of anyone who contested. This covers the Lok Sabha elections of {covered.lokSabha}, and the assembly elections in {covered.assemblies}. Every result comes from the Election Commission of India.</p>
        <form action="/seats" method="get" className="r-search mt-6" role="search">
          <label htmlFor="seat-search" className="sr-only">Search seats, states or candidates</label>
          <input id="seat-search" name="q" defaultValue={query} placeholder="Seat, state or a name" autoComplete="off" />
          <button type="submit" className="main">Search</button>
        </form>
      </Head>

      {query ? (
        <section className="mt-8" aria-live="polite">
          <p className="font-bold">{matches.length ? `${matches.length} ${matches.length === 1 ? "seat matches" : "seats match"} "${query}"` : isPin ? "Search by PIN code is not available yet. Type your constituency or town instead." : `No seat, state or candidate matches "${query}". Check the spelling or try part of the name.`}</p>
          {matches.length > 0 && (
            <ul className="d-rows two mt-4">
              {matches.map((match) => <MatchRow key={`${match.seat.stateSlug}/${match.seat.slug}`} match={match} />)}
            </ul>
          )}
        </section>
      ) : (
        <section className="mt-9" aria-label="2024 seats by state">
          <p>Browse 2024 by state, or open <Link href="/elections/lok-sabha-2019">2019</Link> and <Link href="/elections/lok-sabha-2014">2014</Link>.</p>
          <div className="d-groups">
            {statesOf(latest).map((state) => (
              <details key={state.stateSlug} className="d-group">
                <summary><span className="title">{state.state}</span> <span className="count">{state.seats.length} {state.seats.length === 1 ? "seat" : "seats"}</span></summary>
                <ul className="d-rows two">
                  {state.seats.map((seat) => {
                    const winner = seatWinner(seat);
                    return (
                      <li key={seat.slug}>
                        <SeatRow href={seatHref(seat)} name={seat.name} color={partyColor(winner?.party)} person={winner?.name}
                          party={winner ? `${party("lok-sabha-2024", winner.party)}${winner.how === "unopposed" ? " (unopposed)" : ""}` : undefined} />
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}
    </Reading>
  );
}
