import type { Metadata } from "next";
import Link from "next/link";

import { Head, Reading, Section } from "@/components/reading/Reading";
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

export default function PrivacyPage() {
  return (
    <Reading>
      <Head kicker="Privacy" title="What this site knows about you">
        <p className="r-lead">Very little. Vote Better has no accounts, no ads and no visitor tracking, and it sets no cookies. It doesn&apos;t ask for your location, camera or microphone.</p>
        <p className="r-small mt-3">Last updated {UPDATED}</p>
      </Head>

      <Section id="browser" title="What stays in your browser">
        <p>
          <Link href="/quests">Quests</Link> remember what you have done. Your browser keeps which quests are finished and when, the last official source you opened from this site, and the last story you shared or saved. This stays on your device and is not sent to us. To remove it, clear this site&apos;s data in your browser settings.
        </p>
      </Section>

      <Section id="searches" title="Searches">
        <p>
          When you search for a seat or a name, your words become part of the page&apos;s address, like <span className="whitespace-nowrap font-semibold">/seats?q=jaipur</span>. The candidates you pick to compare work the same way. The state and seat you pick on the home page work the same way, and picking a state asks our host for that state&apos;s results. That address goes to our host so it can send you the page, and it stays in your browser&apos;s history.
        </p>
      </Section>

      <Section id="host" title="What our host can see">
        <p>
          The site runs on Vercel, a hosting company. As with any website, opening a page sends the host your IP address, your browser type, the page&apos;s address and the time. Vercel works out your city and country from the IP address. It keeps request logs for a limited time, and the people who run this site can see some of them. Read <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel&apos;s privacy notice ↗</a>.
        </p>
      </Section>

      <Section id="others" title="Other companies">
        <p>
          Pages load nothing from anyone else: the fonts, pictures and scripts all come from this site. If you follow a link to another site, such as the Election Commission&apos;s, that site&apos;s own privacy rules apply. When you share a story, your device hands the pictures and caption to the app you choose.
        </p>
      </Section>

      <Section id="reports" title="When you report a mistake">
        <p>
          Reports are written on GitHub and are public, along with your GitHub username. If you came to the contact page from a link on another page, the report button gives GitHub that page&apos;s address. Nothing is posted until you submit it there.{CONTACT_EMAIL ? " If you email us instead, we get your email address and whatever you write." : ""} See <Link href="/contact">how to report a mistake</Link>.
        </p>
      </Section>

      <Section id="people" title="People named on this site">
        <p>
          Pages name candidates and elected representatives, using public records linked on the page. The site has no voter list and no records about individual voters. If something about a person is wrong, <Link href="/contact">tell us</Link>.
        </p>
      </Section>
    </Reading>
  );
}
