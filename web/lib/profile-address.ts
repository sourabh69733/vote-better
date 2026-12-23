import { sortableMpName } from "./mp-directory";
import { findCandidacy2024 } from "./mp-seat-link";
import { getPublicMp, type PublicMp } from "./public-mps";
import type { ResultCandidate, ResultSeat } from "./results";
import { getPersonByMemberId, getPersonProfile, listPersonSlugs, type PersonProfile } from "./verified-profile";

// Every person has one profile, at /people/<slug>. A hand-checked person keeps the slug in their record.
// Any other MP gets their name and Sansad member ID; only the ID finds them, the name is there to read.

export function mpProfileSlug(mp: Pick<PublicMp, "memberId" | "name">): string {
  const name = sortableMpName(mp.name).normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return getPersonByMemberId(mp.memberId)?.slug ?? [name, mp.memberId].filter(Boolean).join("-");
}

export const mpProfileHref = (mp: Pick<PublicMp, "memberId" | "name">) => `/people/${mpProfileSlug(mp)}`;

// The hand-checked person who is this 2024 candidate, if there is one.
export function checkedPersonFor(seat: Pick<ResultSeat, "stateSlug" | "slug">, candidate: Pick<ResultCandidate, "slug">): PersonProfile | undefined {
  return listPersonSlugs().map((slug) => getPersonProfile(slug)!).find((person) => {
    const row = findCandidacy2024(person.name, person.candidacies[0]?.election);
    return row?.seat.slug === seat.slug && row.seat.stateSlug === seat.stateSlug && row.candidate.slug === candidate.slug;
  });
}

// The records behind a profile address, with the address it should have. Without the local Sansad export
// only hand-checked people are found, so every other MP's address stays a 404.
export async function findProfile(slug: string): Promise<{ slug: string; person: PersonProfile | null; mp?: PublicMp } | undefined> {
  const person = getPersonProfile(slug);
  if (person) return { slug, person, mp: person.sansadMemberId ? await getPublicMp(person.sansadMemberId) : undefined };
  const memberId = slug.match(/(?:^|-)([1-9]\d*)$/)?.[1];
  const mp = memberId ? await getPublicMp(Number(memberId)) : undefined;
  return mp && { slug: mpProfileSlug(mp), person: getPersonByMemberId(mp.memberId), mp };
}
