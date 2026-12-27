"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { doneCount, loadProgress, QUEST_EVENT, QUESTS, type QuestProgress } from "@/lib/quests";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function QuestBoard() {
  const [progress, setProgress] = useState<QuestProgress | null>(null);
  useEffect(() => {
    const update = () => setProgress(loadProgress());
    update();
    window.addEventListener(QUEST_EVENT, update);
    window.addEventListener("storage", update);
    return () => { window.removeEventListener(QUEST_EVENT, update); window.removeEventListener("storage", update); };
  }, []);
  const done = progress ? doneCount(progress) : 0;
  const card = progress?.["know-your-reps"]?.detail;

  return (
    <div className="q-board">
      <p className="font-bold" aria-live="polite">{progress ? `${done} of ${QUESTS.length} done` : "Loading your progress…"}</p>
      <div className="q-bar" aria-hidden="true">
        {QUESTS.map((quest) => <span key={quest.id} className={progress?.[quest.id] ? "on" : undefined} />)}
      </div>
      <ol className="r-rows">
        {QUESTS.map((quest, index) => {
          const entry = progress?.[quest.id];
          return (
            <li key={quest.id}>
              <span className={`r-num ${entry ? "on" : ""}`} aria-hidden="true">{entry ? "✓" : index + 1}</span>
              <div className="min-w-0">
                <h2 className="r-h3">{quest.title}</h2>
                <p>{quest.why}</p>
                {entry ? <p className="r-small">Done on {day(entry.at)}</p> : null}
              </div>
              {!entry ? <Link href={quest.start.href} className="r-btn">{quest.start.label}</Link> : null}
            </li>
          );
        })}
      </ol>
      {card ? (
        <p className="mt-4">
          You know who represents you. <Link href={card}>Share your card</Link> so a friend looks up theirs.
        </p>
      ) : null}
      <p className="r-small mt-4">Your progress is saved only in this browser. Vote Better does not see it, and quests never score or rank any politician.</p>
    </div>
  );
}
