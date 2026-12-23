import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { sortableMpName } from "@/lib/mp-directory";
import { personProfileModel } from "@/lib/person-profile";
import { findProfile } from "@/lib/profile-address";
import { requireResults } from "@/lib/results";
import { listPersonSlugs } from "@/lib/verified-profile";
import { mainAddress } from "@/lib/site";
import ProfileView from "@/components/profile/ProfileView";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Pages are saved once drawn. An MP's age is worked out on the day, so redraw daily.
export const revalidate = 86400;

// Hand-checked people only. Other MPs come from a local export and are drawn on first visit.
export function generateStaticParams() {
  return listPersonSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const found = await findProfile(slug);
  if (!found) return { title: "Profile not found" };
  return {
    title: `${found.person?.name ?? `${sortableMpName(found.mp!.name)}, MP for ${found.mp!.constituency}`} | Vote Better`,
    alternates: mainAddress(`/people/${found.slug}`),
    description: (await personProfileModel(found)).headline,
  };
}

export default async function PersonPage({ params }: PageProps) {
  const { slug } = await params;
  const found = await findProfile(slug);
  if (!found) notFound();
  // The member ID was right but the rest was not. Temporary, as the spelling of a name can change.
  if (found.slug !== slug) redirect(`/people/${found.slug}`);
  return <ProfileView model={await personProfileModel(found)} data={requireResults("lok-sabha-2024")} />;
}
