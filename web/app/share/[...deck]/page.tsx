import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import QuestMark from "@/components/quests/QuestMark";
import { Head, Reading, Section } from "@/components/reading/Reading";
import ShareKit from "@/components/share/ShareKit";
import { relatedLinks, resolveDeck } from "@/lib/share/decks";

interface PageProps { params: Promise<{ deck: string[] }> }

// Drawn on every request, never from a stored copy: the ballot deck has to stop on time before a poll.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const deck = resolveDeck((await params).deck);
  return deck
    ? { title: `Share: ${deck.title} | Vote Better`, description: deck.caption.en, robots: { index: false }, openGraph: { images: [`/share/image/post/1/${deck.key}`] } }
    : { title: "Not found" };
}

export default async function SharePage({ params }: PageProps) {
  const deck = resolveDeck((await params).deck);
  if (!deck) notFound();
  return (
    <Reading>
      {deck.template === "first-time-voter" ? <QuestMark quest="first-time-voter" /> : null}
      <nav aria-label="Breadcrumb"><Link href={deck.link} className="r-back">← Back to the page</Link></nav>
      <div className="mt-2">
        <Head kicker="Share" title={deck.title}>
          <p className="r-lead">
            Ready-made images for an Instagram story, carousel or reel. Every frame shows its source, and the caption links back to the page so anyone can check it.
          </p>
        </Head>
      </div>
      <ShareKit deckKey={deck.key} title={deck.title} frames={deck.scenes.length} link={deck.link} caption={deck.caption} hashtags={deck.hashtags} />
      <Section id="more-heading" title="More to share" text={false}>
        <ul className="r-rows">
          {relatedLinks(deck).map((link) => <li key={link.href}><Link href={link.href} className="r-go">{link.label}</Link></li>)}
        </ul>
      </Section>
      <p className="r-small mt-9">
        Templates run the same way for every seat and party. They show results and official facts only: no predictions, no photos, no opinions about anyone.
      </p>
    </Reading>
  );
}
