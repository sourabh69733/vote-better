"use client";

import { useEffect, useState, type CSSProperties } from "react";

type Step = { short: string; title: string; detail: string; articles: string };

const ordinarySteps: Step[] = [
  { short: "Draft", title: "A bill is written", detail: "A minister or any MP drafts a proposed law. An ordinary bill can start in either House.", articles: "Article 107" },
  { short: "Lok Sabha", title: "Lok Sabha debates and votes", detail: "Members discuss it, may send it to a committee, suggest changes, then vote. A majority of members present and voting passes it.", articles: "Articles 100 and 107" },
  { short: "Rajya Sabha", title: "Rajya Sabha does the same", detail: "It can pass, change or reject the bill. Both Houses must agree on the same text.", articles: "Article 107" },
  { short: "Disagree?", title: "If the Houses disagree", detail: "The President can call a joint sitting of both Houses. The majority of members present and voting decides.", articles: "Article 108" },
  { short: "President", title: "The President decides", detail: "The President signs it, or returns it once for reconsideration. If Parliament passes it again, the President must sign.", articles: "Article 111" },
  { short: "Law", title: "It becomes an Act", detail: "The signed bill is now law and is published in the Gazette of India.", articles: "Article 111" },
];

const moneySteps: Step[] = [
  { short: "Draft", title: "A money bill is written", detail: "It needs the President's recommendation and is usually brought by the Finance Minister. It deals only with taxes, borrowing or government spending.", articles: "Articles 110 and 117" },
  { short: "Lok Sabha", title: "It must start in the Lok Sabha", detail: "Money bills cannot be introduced in the Rajya Sabha. The Speaker certifies that it is a money bill.", articles: "Articles 109 and 110" },
  { short: "Rajya Sabha", title: "Rajya Sabha can only suggest", detail: "It has 14 days to recommend changes. The Lok Sabha may accept or ignore them. After 14 days the bill counts as passed.", articles: "Article 109" },
  { short: "President", title: "The President signs", detail: "The President cannot return a money bill for reconsideration.", articles: "Article 111" },
  { short: "Law", title: "It becomes an Act", detail: "Budgets and tax changes take effect this way.", articles: "Article 109" },
];

export default function BillToLaw() {
  const [money, setMoney] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const steps = money ? moneySteps : ordinarySteps;
  const step = steps[index];
  const last = steps.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      const stop = setTimeout(() => setPlaying(false), 0);
      return () => clearTimeout(stop);
    }
    const timer = setTimeout(() => setIndex((current) => current + 1), 2600);
    return () => clearTimeout(timer);
  }, [playing, index, last]);

  function switchMode(next: boolean) {
    setMoney(next);
    setIndex(0);
    setPlaying(false);
  }

  function play() {
    if (index >= last) setIndex(0);
    setPlaying(!playing);
  }

  return (
    <div className="r-box">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="r-chips" role="group" aria-label="Type of bill">
          {[false, true].map((option) => (
            <button key={String(option)} type="button" onClick={() => switchMode(option)} aria-pressed={money === option} className="r-chip">
              {option ? "Money bill" : "Ordinary bill"}
            </button>
          ))}
        </div>
        <div className="r-chips">
          <button type="button" onClick={() => { setPlaying(false); setIndex(Math.max(0, index - 1)); }} disabled={index === 0} className="r-btn">← Back</button>
          <button type="button" onClick={play} className="r-btn">
            {playing ? "Pause" : index >= last ? "Replay" : "▶ Play"}
          </button>
          <button type="button" onClick={() => { setPlaying(false); setIndex(Math.min(last, index + 1)); }} disabled={index === last} className="r-btn">Next →</button>
        </div>
      </div>

      <div className="c-bill" style={{ "--n": steps.length, "--i": index } as CSSProperties}>
        <div className="paper" aria-hidden="true"><b>{index === last ? "ACT" : "BILL"}</b></div>
        <ol>
          {steps.map((item, i) => (
            <li key={item.short}>
              <button type="button" onClick={() => { setPlaying(false); setIndex(i); }} aria-label={`Step ${i + 1}: ${item.title}`} aria-current={i === index ? "step" : undefined} data-past={i <= index || undefined} />
              <span>{item.short}</span>
            </li>
          ))}
        </ol>
      </div>

      <div key={`${money}-${index}`} className="c-step" aria-live="polite">
        <p className="r-small">Step {index + 1} of {steps.length} · {step.articles}</p>
        <h3 className="r-h3">{step.title}</h3>
        <p className="mt-1 max-w-[40rem]">{step.detail}</p>
      </div>
    </div>
  );
}
