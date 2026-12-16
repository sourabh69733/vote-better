import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { personProfileModel } from "@/lib/person-profile";
import { getPublicMp } from "@/lib/public-mps";
import { requireResults } from "@/lib/results";
import { getPersonProfile, listPersonSlugs } from "@/lib/verified-profile";
import ProfileView from "@/components/profile/ProfileView";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Pages are saved once drawn. An MP's age is worked out on the day, so redraw daily.
export const revalidate = 86400;

export function generateStaticParams() {
  return listPersonSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = getPersonProfile(slug);
  return { title: profile ? `${profile.name} | Vote Better` : "Profile not found" };
}

export default async function PersonPage({ params }: PageProps) {
  const { slug } = await params;
  const person = getPersonProfile(slug);
  if (!person) notFound();
  const mp = person.sansadMemberId ? await getPublicMp(person.sansadMemberId) : undefined;
  return <ProfileView model={await personProfileModel({ person, mp })} data={requireResults("lok-sabha-2024")} />;
}
