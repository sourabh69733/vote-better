import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Card, Eyebrow, SectionHeading } from "@/components/ui";
import { CONTACT_EMAIL, mainAddress } from "@/lib/site";

// Every line here describes what the code and the host do today. If error monitoring, visit counts, accounts,
// PIN search or anything loaded from another company is added, change this text in the same commit, and the
// date below with it. lib/privacy.test.ts fails when the code starts to store or send something new.
const UPDATED = "26 December 2026";

export const metadata: Metadata = {
  title: "Privacy | Vote Better",
  alternates: mainAddress("/privacy"),
  description: "What Vote Better keeps in your browser, what the site's host can see, and what happens when you report a mistake.",
};

const text = "mt-3 text-[15px] leading-7 text-body";
const link = "font-semibold text-link underline underline-offset-4";

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <Card labelledBy={id}><SectionHeading id={id} title={title} />{children}</Card>;
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[860px] px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <header className="max-w-2xl">
        <Eyebrow>Privacy</Eyebrow>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-balance text-ink">What this site knows about you</h1>
        <p className="mt-3 text-[15px] leading-7 text-body">Very little. Vote Better has no accounts, no ads and no visitor tracking, and it sets no cookies. It doesn&apos;t ask for your location, camera or microphone.</p>
        <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>
      </header>

      <div className="mt-8 grid gap-4">
        <Part id="browser" title="What stays in your browser">
          <p className={text}>
            <Link href="/quests" className={link}>Quests</Link> remember what you have done. Your browser keeps which quests are finished and when, the last official source you opened from this site, and the last story you shared or saved. This stays on your device and is not sent to us. To remove it, clear this site&apos;s data in your browser settings.
          </p>
        </Part>

        <Part id="searches" title="Searches">
          <p className={text}>
            When you search for a seat or a name, your words become part of the page&apos;s address, like <span className="whitespace-nowrap font-semibold text-ink">/seats?q=jaipur</span>. The candidates you pick to compare work the same way. The state and seat you pick on the home page work the same way, and picking a state asks our host for that state&apos;s results. That address goes to our host so it can send you the page, and it stays in your browser&apos;s history.
          </p>
        </Part>

        <Part id="host" title="What our host can see">
          <p className={text}>
            The site runs on Vercel, a hosting company. As with any website, opening a page sends the host your IP address, your browser type, the page&apos;s address and the time. Vercel works out your city and country from the IP address. It keeps request logs for a limited time, and the people who run this site can see some of them. Read <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer" className={link}>Vercel&apos;s privacy notice ↗</a>.
          </p>
        </Part>

        <Part id="others" title="Other companies">
          <p className={text}>
            Pages load nothing from anyone else: the fonts, pictures and scripts all come from this site. If you follow a link to another site, such as the Election Commission&apos;s, that site&apos;s own privacy rules apply. When you share a story, your device hands the pictures and caption to the app you choose.
          </p>
        </Part>

        <Part id="reports" title="When you report a mistake">
          <p className={text}>
            Reports are written on GitHub and are public, along with your GitHub username. If you came to the contact page from a link on another page, the report button gives GitHub that page&apos;s address. Nothing is posted until you submit it there.{CONTACT_EMAIL ? " If you email us instead, we get your email address and whatever you write." : ""} See <Link href="/contact" className={link}>how to report a mistake</Link>.
          </p>
        </Part>

        <Part id="people" title="People named on this site">
          <p className={text}>
            Pages name candidates and elected representatives, using public records linked on the page. The site has no voter list and no records about individual voters. If something about a person is wrong, <Link href="/contact" className={link}>tell us</Link>.
          </p>
        </Part>
      </div>
    </div>
  );
}
