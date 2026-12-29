import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/data/Data";
import AssemblySeat from "@/components/election/AssemblySeat";
import NominationSeat from "@/components/election/NominationSeat";
import SeatResult from "@/components/election/SeatResult";
import StoryLauncher from "@/components/story/StoryLauncher";
import { findDeclaredSeat, loadDeclared } from "@/lib/declared";
import { findNominationSeat, listStage, loadNominations, nominationElectionIds, seatName, soleCandidate } from "@/lib/nominations";
import { ELECTION_INFO, findSeat, isResultElection, loadResults, requireResults, RESULT_ELECTIONS, seatHref, seatWinner } from "@/lib/results";
import { hasBoard } from "@/lib/seat-board";
import { resolveDeck } from "@/lib/share/decks";
import { mainAddress } from "@/lib/site";
import { elections } from "@/records/elections";

interface PageProps { params: Promise<{ id: string; state: string; seat: string }> }

// A candidate page says when the seat votes and when sharing is paused, so it follows today's date.
export const revalidate = 3600;

// 2024 seats have their own pages under /seats; this route serves the older elections, and
// the candidate lists of elections whose results are not on the site yet.
export function generateStaticParams() {
  return [
    ...RESULT_ELECTIONS.filter((id) => id !== "lok-sabha-2024").flatMap((id) =>
      (loadResults(id)?.seats ?? []).map((seat) => ({ id, state: seat.stateSlug, seat: seat.slug }))),
    ...nominationElectionIds().filter((id) => !(isResultElection(id) && loadResults(id))).flatMap((id) =>
      loadNominations(id)!.seats.map((seat) => ({ id, state: seat.stateSlug, seat: seat.slug }))),
  ];
}

// The candidate list stands in for a seat until ECI's statistical report is published here. From counting day
// it also carries how far the count has got, and the result once ECI declares it.
function nominationSeat(id: string, state: string, slug: string) {
  const election = elections.find((item) => item.id === id);
  const nominations = loadNominations(id);
  const seat = findNominationSeat(id, state, slug);
  if (!election || !nominations || !seat || (isResultElection(id) && loadResults(id))) return undefined;
  const counted = findDeclaredSeat(id, state, slug);
  return { election, nominations, seat, ...(counted ? { count: { seat: counted, source: loadDeclared(id)!.source } } : {}) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id, state, seat: slug } = await params;
  const listed = nominationSeat(id, state, slug);
  const alternates = mainAddress(`/elections/${id}/${state}/${slug}`);
  if (listed) {
    const name = seatName(listed.nominations.seats, listed.seat);
    if (listed.count?.seat.result) {
      return {
        title: `${name}, ${listed.seat.state}: result | Vote Better`,
        alternates,
        description: `The result declared in ${name} for the ${listed.election.name}: every candidate's votes, with the official ECI source.`,
      };
    }
    return {
      title: `${name}, ${listed.seat.state}: candidates | Vote Better`,
      alternates,
      description: `${soleCandidate(listed.seat) ? "Who is standing" : listStage(listed.seat) === "final" ? "Who is on the ballot" : "Who has filed to stand"} in ${name} for the ${listed.election.name}, with each candidate's party and the official ECI source.`,
    };
  }
  if (!isResultElection(id)) return { title: "Seat not found" };
  const seat = findSeat(id, state, slug);
  if (!seat) return { title: "Seat not found" };
  const year = id.slice(-4);
  return {
    title: `${seat.name}, ${seat.state}: ${ELECTION_INFO[id].label} result | Vote Better`,
    alternates,
    description: `${seatWinner(seat)?.name ?? "The winner"} won ${seat.name} in ${year}. Every candidate, their votes and the official ECI source.`,
  };
}

export default async function ContestPage({ params }: PageProps) {
  const { id, state, seat: slug } = await params;
  const listed = nominationSeat(id, state, slug);
  if (listed) return <NominationSeat {...listed} />;
  if (!isResultElection(id)) notFound();
  if (id === "lok-sabha-2024") redirect(seatHref({ stateSlug: state, slug }));
  const seat = findSeat(id, state, slug);
  if (!seat) notFound();
  // The seat's share deck plays on the page too: one scene format for both.
  const story = resolveDeck(["seat", id, seat.stateSlug, seat.slug]);
  const SeatPage = hasBoard(requireResults(id)) ? AssemblySeat : SeatResult;
  return (
    <SeatPage
      id={id}
      seat={seat}
      actions={<>
        {story && <StoryLauncher story={story} />}
        <Button href={`/share/seat/${id}/${seat.stateSlug}/${seat.slug}`}>Share on Instagram</Button>
      </>}
    />
  );
}
