import type { Metadata } from "next";
import { Suspense } from "react";

import { Head, Reading, Section } from "@/components/reading/Reading";
import { CONTACT_EMAIL, mainAddress } from "@/lib/site";
import ReportActions, { Actions } from "./ReportActions";

export const metadata: Metadata = {
  title: "Contact and corrections | Vote Better",
  alternates: mainAddress("/contact"),
  description: "How to report a mistake on Vote Better: what to include, where to send it, and how a fact is checked before it changes.",
};

export default function ContactPage() {
  return (
    <Reading>
      <Head kicker="Contact and corrections" title="Report a mistake">
        <p className="r-lead">Seen a wrong name, number, date or link? Tell us. Every fact is checked against its source before it changes.</p>
      </Head>

      <Section id="include" title="What to include">
        <ul className="r-list">
          <li>The address of the page.</li>
          <li>What is wrong, and what it should say.</li>
          <li>A link to an official source that shows it, such as an Election Commission of India document. If you don&apos;t have one, say where you saw it.</li>
        </ul>
      </Section>

      <Section id="send" title="Where to send it">
        <p>
          Write it as an issue on GitHub, where this site&apos;s code and records are kept. You need a free GitHub account.{CONTACT_EMAIL ? " You can also email us." : " For now this is the only way to reach us."} Questions and ideas are welcome there too.
        </p>
        <p className="r-warn">
          <strong>GitHub issues are public.</strong> Anyone can read what you write and see your GitHub username. Leave out phone numbers, home addresses, voter ID numbers and any other personal details, yours or anyone else&apos;s.
        </p>
        <Suspense fallback={<Actions page={null} />}><ReportActions /></Suspense>
      </Section>

      <Section id="next" title="What happens next">
        <p>
          A person compares your report with the source. If the site is wrong, we correct it. If the site matches the source, the fact stays as it is. We can&apos;t change an official record: for that, contact the office that published it.
        </p>
      </Section>
    </Reading>
  );
}
