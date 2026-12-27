import type { Metadata } from "next";
import Link from "next/link";

import { Head, Reading } from "@/components/reading/Reading";
import { PROCESSES_CHECKED_ON, processes } from "@/records/processes";
import { mainAddress } from "@/lib/site";

export const metadata: Metadata = {
  title: "How it works: getting things done, step by step | Vote Better",
  alternates: mainAddress("/how-it-works"),
  description: "What happens after you file a police complaint, an RTI request, a voter form, a consumer complaint or a government grievance, and how an MP's fund work gets built. Each step from the law.",
};

const checkedOn = new Date(`${PROCESSES_CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Every common request, end to end: who acts at each step, the time limit the law sets, and the line of
// the law behind it. Plain HTML, so it works without JavaScript and every step can be linked to.
export default function HowItWorks() {
  return (
    <Reading>
      <Head kicker="How it works" title="How things get done, step by step.">
        <p className="r-lead">
          What happens after you ask the government for something: who acts next, how long they have, and where to go if they don&apos;t. Every step comes from the law or official rules, linked to the exact page.
        </p>
      </Head>

      <nav aria-label="Processes" className="r-contents">
        {processes.map((process, index) => (
          <a key={process.id} href={`#${process.id}`}>
            <span className="r-num">{index + 1}</span>
            <span>
              <span className="block font-bold leading-snug">{process.title}</span>
              <span className="r-small block">{process.tagline} · {process.steps.length} steps</span>
            </span>
          </a>
        ))}
      </nav>

      {processes.map((process) => (
        <section key={process.id} id={process.id} aria-labelledby={`${process.id}-title`} className="r-sec">
          <div>
            <h2 id={`${process.id}-title`} className="r-h2">{process.title}</h2>
            <p className="mt-1 leading-normal">{process.tagline}</p>
            <a href={process.start.url} target="_blank" rel="noopener noreferrer" className="r-btn mt-3 flex-wrap gap-y-0!">
              <span>Start</span>
              {process.start.number ? <span className="text-[1.2em]">{process.start.number}</span> : null}
              <span className="font-semibold">{process.start.label} ↗</span>
            </a>
          </div>

          <div className="r-body pt-3 min-[900px]:pt-0">
            <ol className="r-steps">
              {process.steps.map((step, index) => (
                <li key={step.title}>
                  <span className={`r-num ${step.who === "You" ? "on" : ""}`} aria-hidden="true">{index + 1}</span>
                  <div className="min-w-0">
                    <div className="flex min-h-[34px] flex-wrap items-center gap-x-3 text-[.92rem] leading-snug">
                      <span className="font-semibold">{step.who}</span>
                      {step.time && <span className="r-tag">⏱ {step.time}</span>}
                    </div>
                    <h3 className="r-h3 mt-1">{step.title}</h3>
                    <p className="max-w-[40rem]">{step.detail}</p>
                    <a href={step.ref.url} target="_blank" rel="noopener noreferrer" className="r-ref">{step.ref.label} ↗</a>
                  </div>
                </li>
              ))}
            </ol>

            {(process.note || process.see) && (
              <div className="mt-4 border-l-2 border-current pl-4">
                {process.note && (
                  <p className="max-w-[40rem]">
                    {process.note}
                    {process.noteRef && <> <a href={process.noteRef.url} target="_blank" rel="noopener noreferrer">{process.noteRef.label} ↗</a></>}
                  </p>
                )}
                {process.see && <Link href={process.see.href} className="r-back">{process.see.label} →</Link>}
              </div>
            )}
          </div>
        </section>
      ))}

      <p className="r-sec r-small block!">
        Checked {checkedOn} against each linked document. This explains the general process, not your case: states can add their own rules, and the law or an official&apos;s order decides an individual situation. Not legal advice.
      </p>
    </Reading>
  );
}
