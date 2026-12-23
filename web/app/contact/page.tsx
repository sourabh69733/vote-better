import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, Eyebrow, SectionHeading } from "@/components/ui";
import { CONTACT_EMAIL, mainAddress } from "@/lib/site";
import ReportActions, { Actions } from "./ReportActions";

export const metadata: Metadata = {
  title: "Contact and corrections | Vote Better",
  alternates: mainAddress("/contact"),
  description: "How to report a mistake on Vote Better: what to include, where to send it, and how a fact is checked before it changes.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-[860px] px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <header className="max-w-2xl">
        <Eyebrow>Contact and corrections</Eyebrow>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-balance text-ink">Report a mistake</h1>
        <p className="mt-3 text-[15px] leading-7 text-body">Seen a wrong name, number, date or link? Tell us. Every fact is checked against its source before it changes.</p>
      </header>

      <div className="mt-8 grid gap-4">
        <Card labelledBy="include">
          <SectionHeading id="include" title="What to include" />
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-7 text-body">
            <li>The address of the page.</li>
            <li>What is wrong, and what it should say.</li>
            <li>A link to an official source that shows it, such as an Election Commission of India document. If you don&apos;t have one, say where you saw it.</li>
          </ul>
        </Card>

        <Card labelledBy="send">
          <SectionHeading id="send" title="Where to send it" />
          <p className="mt-3 text-[15px] leading-7 text-body">
            Write it as an issue on GitHub, where this site&apos;s code and records are kept. You need a free GitHub account.{CONTACT_EMAIL ? " You can also email us." : " For now this is the only way to reach us."} Questions and ideas are welcome there too.
          </p>
          <p className="mt-4 rounded-2xl bg-[#fdf1df] p-4 text-[15px] leading-7 text-ink">
            <strong>GitHub issues are public.</strong> Anyone can read what you write and see your GitHub username. Leave out phone numbers, home addresses, voter ID numbers and any other personal details, yours or anyone else&apos;s.
          </p>
          <Suspense fallback={<Actions page={null} />}><ReportActions /></Suspense>
        </Card>

        <Card labelledBy="next">
          <SectionHeading id="next" title="What happens next" />
          <p className="mt-3 text-[15px] leading-7 text-body">
            A person compares your report with the source. If the site is wrong, we correct it. If the site matches the source, the fact stays as it is. We can&apos;t change an official record: for that, contact the office that published it.
          </p>
        </Card>
      </div>
    </div>
  );
}
