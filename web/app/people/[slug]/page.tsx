import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { checkedProfileModel } from "@/lib/person-profile";
import { requireResults } from "@/lib/results";
import { getPersonProfile, listPersonSlugs } from "@/lib/verified-profile";
import ProfileView from "@/components/profile/ProfileView";

interface PageProps {
  params: Promise<{ slug: string }>;
}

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
  const profile = getPersonProfile(slug);
  if (!profile) notFound();
  return <ProfileView model={checkedProfileModel(profile)} data={requireResults("lok-sabha-2024")} />;
}
