"use client";

import { useState } from "react";
import Link from "next/link";
import type { RightsTopic } from "@/lib/protest-guide";
import RightsCitation from "./RightsCitation";

const stages = [
  { id: "protesting", label: "Planning to attend", topic: "peaceful-protest" },
  { id: "stopped", label: "Stopped", topic: "dispersal" },
  { id: "questioned", label: "Called for questioning", topic: "questioning" },
  { id: "detained", label: "Detained or removed", topic: "preventive-action" },
  { id: "arrested", label: "Arrested", topic: "arrest-safeguards" },
  { id: "fir-registered", label: "FIR registered", topic: "fir-process" },
] as const;
type StageId = (typeof stages)[number]["id"];

export default function ProtestExplorer({ topics }: { topics: RightsTopic[] }) {
  const [selected, setSelected] = useState<StageId>("protesting");
  const stage = stages.find((item) => item.id === selected)!;
  const topic = topics.find((item) => item.id === stage.topic)!;
  function node(id: StageId, caption: string) {
    const item = stages.find((entry) => entry.id === id)!;
    return <button type="button" aria-pressed={selected === id} aria-controls="rights-explanation" onClick={() => setSelected(id)} className="g-node">
      <b>{item.label}</b>
      <span>{caption}</span>
      <span className="act">{selected === id ? "Selected" : "Explore this situation"}</span>
    </button>;
  }
  const connector = (text: string) => <div className="g-link"><span aria-hidden="true">↓ </span>{text}</div>;

  return <section aria-labelledby="explorer-heading">
    <p className="r-kicker">Explore the legal routes</p>
    <h2 id="explorer-heading" className="r-h2">What changes in your situation?</h2>
    <span className="r-small mt-1 block">Tap a node to read its explanation</span>
    <p className="mt-2 max-w-[40rem]">These are possible legal routes. Each connection needs its own facts and legal basis; the diagram does not predict what police will do. Arrest or questioning can also happen before an FIR is recorded.</p>
    <RightsCitation ids={["bnss-35", "bnss-170", "bnss-179"]} />
    <div className="mt-3">
      <div className="mx-auto max-w-sm">{node("protesting", "Speech, peaceful assembly and movement")}</div>
      <div className="grid gap-4 md:grid-cols-2 md:gap-8">
        <div>
          {connector("If a lawful direction or dispersal power applies")}
          {node("stopped", "Restrictions and police directions")}
          <RightsCitation ids={["bnss-148", "bnss-172"]} />
          {connector("Only if the applicable preventive power's conditions are met")}
          {node("detained", "Preventive action, removal or detention")}
          <RightsCitation ids={["bnss-170", "bnss-172"]} />
        </div>
        <div>
          {connector("If information alleges a cognizable offence")}
          {node("fir-registered", "Recording an allegation is a separate process")}
          <RightsCitation ids={["bnss-173"]} />
          {connector("Notice or arrest must follow the applicable conditions")}
          <div className="grid gap-3 sm:grid-cols-2">
            {node("questioned", "Notice or witness attendance")}
            {node("arrested", "A separate lawful basis is required")}
          </div>
          <RightsCitation ids={["bnss-35", "bnss-179"]} />
        </div>
      </div>
    </div>
    <div id="rights-explanation" role="region" aria-labelledby="selected-situation" className="r-box mt-3">
      <p role="status" aria-live="polite" className="r-small">{stage.label}</p>
      <h3 id="selected-situation" className="r-h3">{topic.title}</h3>
      <p className="mt-1 max-w-[40rem]">{topic.paragraphs[0].text}</p>
      <RightsCitation ids={topic.paragraphs[0].references} />
      <Link href={"/rights/" + selected} className="r-btn mt-1">Read this situation in detail <span aria-hidden="true">→</span></Link>
    </div>
  </section>;
}
