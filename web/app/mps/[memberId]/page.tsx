import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sortableMpName } from "@/lib/mp-directory";
import { personProfileModel } from "@/lib/person-profile";
import { getPublicMp } from "@/lib/public-mps";
import { requireResults } from "@/lib/results";
import { getPersonByMemberId } from "@/lib/verified-profile";
import ProfileView from "@/components/profile/ProfileView";

interface PageProps { params: Promise<{ memberId: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { memberId } = await params;
  const profile = /^\d+$/.test(memberId) ? await getPublicMp(Number(memberId)) : undefined;
  return { title: profile ? `${sortableMpName(profile.name)}, MP for ${profile.constituency} | Vote Better` : "MP profile | Vote Better" };
}

export default async function MpProfilePage({ params }: PageProps) {
  const { memberId } = await params;
  const mp = /^\d+$/.test(memberId) ? await getPublicMp(Number(memberId)) : undefined;
  if (!mp) notFound();
  return <ProfileView model={await personProfileModel({ person: getPersonByMemberId(mp.memberId), mp })} data={requireResults("lok-sabha-2024")} />;
}
