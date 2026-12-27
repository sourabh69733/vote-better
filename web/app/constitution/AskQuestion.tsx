"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { searchQuestions, type ConstitutionQuestion } from "@/lib/constitution";

const suggestions = ["What are my protest rights?", "What are my rights if I am arrested?", "Who fixes roads in my area?", "Can I criticise the government?", "At what age can I vote?"];

export default function AskQuestion({ questions }: { questions: ConstitutionQuestion[] }) {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => searchQuestions(questions, query), [questions, query]);
  const [best, ...related] = matches;
  const searched = query.trim().length > 2;

  return (
    <div className="r-box self-start">
      <label htmlFor="constitution-question" className="font-bold">Ask a question</label>
      <div className="r-search mt-2 items-center">
        <span aria-hidden="true" className="pl-3">⌕</span>
        <input
          id="constitution-question"
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="e.g. Can police arrest me?"
          autoComplete="off"
        />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear question">✕</button>}
      </div>

      {!searched && (
        <div className="r-chips mt-3">
          {suggestions.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => setQuery(suggestion)} className="r-chip">
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite">
        {searched && best && (
          <div className="mt-4">
            <article>
              <p className="r-small">{best.articles}</p>
              <h3 className="r-h3">{best.question}</h3>
              <p className="mt-1">{best.answer}</p>
              <div className="mt-1 flex flex-wrap gap-x-5">
                {best.rightsSituation && (
                  <Link href={`/rights/${best.rightsSituation}`} className="r-back">Read the detailed rights guide →</Link>
                )}
                <a href={`#${best.topicId}`} className="r-back">Related topic ↓</a>
              </div>
            </article>
            {related.length > 0 && (
              <div className="mt-3">
                <p className="r-small">Related</p>
                <ul className="r-rows mt-1">
                  {related.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => setQuery(item.question)} className="min-h-11 w-full cursor-pointer py-1.5 text-left font-semibold leading-snug hover:underline">{item.question}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        {searched && !best && (
          <p className="r-warn mt-4">
            No answer yet for this question. Try simpler words like &quot;arrest&quot;, &quot;vote&quot; or &quot;roads&quot;, or browse the topics below.
          </p>
        )}
      </div>
    </div>
  );
}
