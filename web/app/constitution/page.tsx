import type { Metadata } from "next";
import Link from "next/link";
import { Head, Reading } from "@/components/reading/Reading";
import { constitutionSource } from "@/lib/constitution";
import { mainAddress } from "@/lib/site";
import { constitutionQuestions, constitutionReviewNote, constitutionTopics } from "@/records/constitution";
import AskQuestion from "./AskQuestion";
import BillToLaw from "./BillToLaw";
import WhoDoesWhat from "./WhoDoesWhat";
import "./constitution.css";

export const metadata: Metadata = {
  title: "The Constitution, simply | Vote Better",
  alternates: mainAddress("/constitution"),
  description: "Plain-language answers about the Constitution of India, with the articles behind each one.",
};

function PartHeading({ index, title, text, id }: { index: string; title: string; text: string; id: string }) {
  return (
    <div className="mb-4">
      <p className="r-kicker">{index}</p>
      <h2 id={id} className="r-h2">{title}</h2>
      <p className="mt-1 max-w-[40rem]">{text}</p>
    </div>
  );
}

export default function ConstitutionPage() {
  return (
    <Reading>
      <div className="c-top grid gap-7 min-[900px]:grid-cols-2 min-[900px]:gap-14">
        <Head kicker="Constitution of India" title={<>Your Constitution, <span className="block">in plain words.</span></>}>
          <p className="r-lead">
            Ask a question or pick a topic. Every answer names the article it comes from, so you can check the original.
          </p>
          <nav className="r-chips mt-5" aria-label="Topics">
            {constitutionTopics.map((topic) => (
              <a key={topic.id} href={`#${topic.id}`} className="r-chip">{topic.question}</a>
            ))}
          </nav>
          <Link href="/rights" className="r-back mt-3">Police, protest and your rights →</Link>
        </Head>
        <AskQuestion questions={constitutionQuestions} />
      </div>

      <section className="r-sec block!" aria-labelledby="who-heading">
        <PartHeading index="01 / Who handles what" id="who-heading" title="Union, State or Local?" text="The Constitution decides which level of government is responsible for what. Knowing this tells you whom to ask." />
        <WhoDoesWhat />
      </section>

      <section className="r-sec block!" aria-labelledby="topics-heading">
        <PartHeading index="02 / Topics" id="topics-heading" title="The big ideas" text="A short answer first. Open a topic for the details and articles." />
        {constitutionTopics.map((topic) => (
          <article key={topic.id} id={topic.id} className="c-topic">
            <div>
              <h3 className="r-h3">{topic.question}</h3>
              <p className="mt-1">{topic.answer}</p>
            </div>
            <div className="c-example">
              <p className="r-small font-semibold">For example</p>
              <p>{topic.example}</p>
            </div>
            <details className="r-open">
              <summary>
                <span className="font-semibold underline underline-offset-4">See the details and articles</span>
                <span className="c-turn" aria-hidden="true">⌄</span>
              </summary>
              <ul className="c-points">
                {topic.points.map((point) => (
                  <li key={point.label}>
                    <p className="font-bold">{point.label}</p>
                    <p>{point.detail}</p>
                    <p className="r-small">{point.articles}</p>
                  </li>
                ))}
              </ul>
            </details>
          </article>
        ))}
      </section>

      <section className="r-sec block!" aria-labelledby="bill-heading">
        <PartHeading index="03 / Step by step" id="bill-heading" title="How a bill becomes law" text="Press play, or tap any step. Switch to a money bill to see how budgets and taxes pass." />
        <BillToLaw />
      </section>

      <footer className="r-sec block!">
        <p className="font-bold">These are simple summaries, not legal advice.</p>
        <p className="mt-1 max-w-[40rem]">
          The official text is the final word. Read it at{" "}
          <a href={constitutionSource.url} target="_blank" rel="noopener noreferrer">{constitutionSource.title} ↗</a>. {constitutionReviewNote}
        </p>
      </footer>
    </Reading>
  );
}
