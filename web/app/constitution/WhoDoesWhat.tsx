"use client";

import { useRef, useState } from "react";

import Link from "next/link";

import { CONSTITUTION_TEXT, EVERYDAY_ISSUES_CHECKED_ON, everydayIssues, type Level } from "@/records/everyday-issues";

// Problems that have a step-by-step process on the How it works page.
const STEPS: Record<string, { id: string; label: string }> = {
  police: { id: "police-complaint", label: "From an FIR to court, step by step" },
  voter: { id: "voter-list", label: "Getting on the voter list, step by step" },
  consumer: { id: "consumer", label: "A consumer complaint, step by step" },
  "central-office": { id: "central-grievance", label: "A grievance on CPGRAMS, step by step" },
};

const levels: { id: Level; name: string; body: string }[] = [
  { id: "union", name: "Union", body: "Parliament and the central government" },
  { id: "state", name: "State", body: "The state assembly and government" },
  { id: "local", name: "Local", body: "Panchayat or municipality" },
];

const groups = [...new Set(everydayIssues.map((issue) => issue.group))];
const checkedOn = new Date(`${EVERYDAY_ISSUES_CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Pick an everyday problem to see which level of government handles it, which office does the work,
// whom to ask, a national help channel, and the line of the Constitution behind it.
export default function WhoDoesWhat() {
  const [selected, setSelected] = useState(everydayIssues.findIndex((issue) => issue.id === "local-roads"));
  const issue = everydayIssues[selected];
  const answer = useRef<HTMLDivElement>(null);
  // On a phone the answer sits below thirty buttons, so a tap brings it into view.
  function choose(index: number) {
    setSelected(index);
    if (window.matchMedia("(max-width: 639px)").matches) {
      setTimeout(() => answer.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 0);
    }
  }

  return (
    <div className="r-box">
      <p className="font-bold">Pick an everyday problem</p>
      <div className="mt-2 grid gap-3">
        {groups.map((group) => (
          <div key={group}>
            <p className="r-small">{group}</p>
            <div className="r-chips mt-1" role="group" aria-label={group}>
              {everydayIssues.map((item, index) => item.group !== group ? null : (
                <button key={item.id} type="button" onClick={() => choose(index)} aria-pressed={index === selected} className="r-chip">
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div key={issue.id} ref={answer} className="c-answer" aria-live="polite">
        <h3 className="r-h2">{issue.label}</h3>
        <p className="mt-1 max-w-[40rem]">{issue.note}</p>

        <div className="c-levels">
          {levels.map((level) => {
            const active = issue.levels.includes(level.id);
            return (
              <div key={level.id} className={active ? "on" : undefined}>
                <p className="flex flex-wrap items-center justify-between gap-x-3">
                  <b>{level.name}</b>{active ? <span className="r-tag on">Handles it</span> : null}
                </p>
                <p className="r-small">{level.body}</p>
              </div>
            );
          })}
        </div>

        <dl className="r-facts mt-4">
          <div>
            <dt>Who does the work</dt>
            <dd>{issue.office}</dd>
          </div>
          <div>
            <dt>Who to ask if it is not fixed</dt>
            <dd>{issue.ask}</dd>
          </div>
          {issue.channel && (
            <div>
              <dt>Get help</dt>
              <dd className="flex flex-wrap items-baseline gap-x-5">
                {issue.channel.number && <a href={`tel:${issue.channel.number.replace(/\s/g, "")}`} className="c-number">{issue.channel.number}</a>}
                <a href={issue.channel.url} target="_blank" rel="noopener noreferrer" className="r-back">{issue.channel.label} ↗</a>
                {issue.channel.source && <a href={issue.channel.source.url} target="_blank" rel="noopener noreferrer" className="r-ref">Number confirmed by {issue.channel.source.title}</a>}
              </dd>
            </div>
          )}
        </dl>

        {STEPS[issue.id] && <Link href={`/how-it-works#${STEPS[issue.id].id}`} className="r-btn mt-3">{STEPS[issue.id].label} →</Link>}

        {issue.basis.length > 0 && (
          <div className="r-small mt-4">
            <span className="font-semibold">In the Constitution: </span>
            {issue.basis.map((basis, index) => (
              <span key={`${basis.where}-${basis.entry}`}>
                {index ? "; " : ""}{basis.where === "Article" ? `Article ${basis.entry}` : `${basis.where}, entry ${basis.entry}`} (&ldquo;{basis.text}&rdquo;)
              </span>
            ))}.
          </div>
        )}
      </div>

      <p className="r-small mt-5 border-t border-current pt-3">
        Article 246 and the Seventh Schedule split subjects between the Union and the states; Articles 243G and 243W let states hand local subjects to panchayats and municipalities, so the exact office varies by state.
        Checked {checkedOn} against <a href={CONSTITUTION_TEXT.url} target="_blank" rel="noopener noreferrer">{CONSTITUTION_TEXT.title}</a> and each helpline&apos;s official site.
      </p>
    </div>
  );
}
