import { notFound } from "next/navigation";
import { elections } from "@/records/elections";
import { seatHundred, type SeatHundred } from "@/lib/hundred";
import { partyColor } from "@/lib/party-colors";
import { shortParty } from "@/lib/party-names";
import { requireResults, seatHref, type ResultElectionId } from "@/lib/results";
import { votedAgain } from "@/lib/seat-board";

// Data for the phase 1 prototypes. Every figure is read from web/records; nothing here is made up.

// Prototypes answer only in development, like the other mockups.
export function devOnly() {
  if (process.env.NODE_ENV !== "development") notFound();
}

export const GOA: ResultElectionId = "goa-assembly-2022";
export interface Source { authority: string; title: string; url: string }
export interface Person { name: string; party: string; color: string; votes: number }
export interface SeatFacts {
  slug: string; name: string; number: number; href: string; hundred: SeatHundred; people: Person[];
  // The month the seat voted again after this result, when it did.
  again: string | null; source: Source;
}

export function sourceOf(id: ResultElectionId): Source {
  const { authority, title, url } = requireResults(id).source;
  return { authority, title, url };
}

export const countedOn = (id: ResultElectionId) => elections.find((election) => election.id === id)?.countingOn ?? "";

export function monthYear(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

// One Goa seat. Ponda unless another is asked for: it is the seat all five prototypes are compared on.
export function goaSeat(slug: string | undefined): SeatFacts {
  const results = requireResults(GOA);
  const seat = results.seats.find((item) => item.slug === (slug ?? "21-ponda"));
  const hundred = seat && seatHundred(seat);
  if (!seat || !hundred) notFound();
  const again = votedAgain(seat, countedOn(GOA));
  return {
    slug: seat.slug, name: seat.name, number: seat.number ?? 0, href: seatHref(seat, GOA), hundred,
    people: seat.candidates.map((candidate) => ({
      name: candidate.name, party: shortParty(candidate.party, results.parties[candidate.party]?.name ?? candidate.party),
      color: partyColor(candidate.party), votes: candidate.votes,
    })),
    again: again ? monthYear(again.countedOn) : null, source: sourceOf(GOA),
  };
}

export const goaSeatList = () => requireResults(GOA).seats.map((seat) => ({ value: seat.slug, label: `${seat.number}. ${seat.name}` }));

// A page's ?name=value, when it is one plain value.
export async function pick(params: Promise<Record<string, string | string[] | undefined>>, name: string) {
  const value = (await params)[name];
  return typeof value === "string" ? value : undefined;
}
