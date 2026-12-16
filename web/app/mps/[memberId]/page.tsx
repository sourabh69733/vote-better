import { notFound, permanentRedirect } from "next/navigation";
import { mpProfileHref } from "@/lib/profile-address";
import { getPublicMp } from "@/lib/public-mps";

interface PageProps { params: Promise<{ memberId: string }> }

// MP profiles used to live here. Old links go to the person's one profile.
export default async function OldMpProfilePage({ params }: PageProps) {
  const { memberId } = await params;
  const mp = /^\d+$/.test(memberId) ? await getPublicMp(Number(memberId)) : undefined;
  if (!mp) notFound();
  permanentRedirect(mpProfileHref(mp));
}
