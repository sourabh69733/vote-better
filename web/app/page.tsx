import type { Metadata } from "next";
import Link from "next/link";

import { Ballot, Status } from "@/components/ballot/Ballot";
import SeatFinder from "@/components/home/SeatFinder";
import { BODY_LABEL, STATUS_LABEL, electionStatus, formatDay, listOf, termSources, todayIso, type Election } from "@/lib/elections";
import { homeExample, homeRounds, votingNext } from "@/lib/home";
import { pinLookupAvailable } from "@/lib/my-area";
import { electionTotals, formatNumber, requireResults, seatHref } from "@/lib/results";
import { DESCRIPTION, mainAddress } from "@/lib/site";
import "@/components/home/home.css";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Vote Better: who won your seat, and by how much",
  alternates: mainAddress("/"),
  description: DESCRIPTION,
};

// The home page speaks to every voter in India, most of whom first meet Vote Better through a shared story, on a phone.
// So the first screen is something to do: pick a seat and see its last result. Everything else is a short list below.

const LEARN = [
  { title: "Voting for the first time?", text: "Three steps, from getting on the roll to poll day.", href: "/share/first-time-voter" },
  { title: "What does an MP actually do?", text: "Four jobs, straight from the Constitution.", href: "/share/mp-role" },
  { title: "Who does what in government", text: "Union, state and local, and how a bill becomes law.", href: "/constitution" },
  { title: "Five small things to try", text: "Find your MP, read a result, check a source yourself.", href: "/quests" },
];

const PROMISES = [
  { title: "Every fact has a source.", text: "Each result links to the official record it came from." },
  { title: "Same fields for everyone.", text: "Every candidate is shown the same way, whatever their party." },
  { title: "No scores, no ratings.", text: "We show what the records say. Deciding is your call." },
];

const isLive = (election: Election, today: string) => ["polling", "counting"].includes(electionStatus(election, today));

function when(election: Election) {
  const [first] = election.polls;
  if (first) return `Polling ${election.polls.length > 1 ? "from" : "on"} ${formatDay(first.date)}${election.countingOn ? `, counting on ${formatDay(election.countingOn)}` : ""}`;
  return election.termEndsOn ? `Term ends ${formatDay(election.termEndsOn)}` : "Dates not announced";
}

export default function Home() {
  const today = todayIso();
  const next = votingNext(today);
  const rounds = homeRounds(next, today);
  const example = homeExample(rounds);
  const live = next.filter((election) => isLive(election, today));
  const reported = termSources(next);
  const pin = pinLookupAvailable();

  const results = requireResults("lok-sabha-2024");
  const { turnout, closest } = electionTotals(results);

  return (
    <Ballot className="home mx-auto w-full max-w-[1100px] px-4 pb-12 pt-5 sm:px-6 sm:pt-10 lg:px-8">
      <div className="h-top">
        <header>
          <h1 className="b-h1 h-h1">Know your ballot before the booth.</h1>
          {live.length > 0 && (
            <Status title={`${STATUS_LABEL[electionStatus(live[0], today)]}: ${live[0].states.join(", ")}.`}>
              <Link href={`/elections/${live[0].id}`} prefetch={false}>Open this election</Link>
            </Status>
          )}
          <p className="h-lead">{example ? "See how your seat voted, as 100 people." : DESCRIPTION}</p>
        </header>
        {example ? <SeatFinder rounds={rounds} example={example} pin={pin} /> : (
          <form action="/seats" method="get" role="search" className="h-form">
            <label className="h-step" htmlFor="home-search">Find your seat</label>
            <div className="h-pick">
              <input id="home-search" name="q" type="text" className="b-input" autoComplete="off" placeholder={pin ? "Any seat, state, name or PIN" : "Any seat, state or name"} />
              <button type="submit" className="h-go">Search</button>
            </div>
          </form>
        )}

        {next.length > 0 && (
          <section aria-labelledby="next-heading" className="h-section">
            <h2 id="next-heading" className="b-h2">{next.every((election) => election.body === "assembly") ? "States that vote next" : "Elections coming up"}</h2>
            <ul className="b-rows h-rows">
              {next.map((election) => (
                <li key={election.id}>
                  <Link href={`/elections/${election.id}`} prefetch={false}>
                    <span className="who">
                      <span className="name">{election.states.join(", ")}{electionStatus(election, today) !== "due" && <> <span className="b-tag">{STATUS_LABEL[electionStatus(election, today)]}</span></>}</span>
                      <span className="sub">{election.body === "assembly" ? "" : `${BODY_LABEL[election.body]} · `}{when(election)}</span>
                    </span>
                    {election.seats && <span className="side"><b>{election.seats}</b> {election.seats === 1 ? "seat" : "seats"}</span>}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="b-src">
              {[next.some((election) => !election.polls.length) && "Where only a term end is shown, polling dates are not announced yet.",
                next.some((election) => election.polls.length) && "Polling dates come from the Election Commission.",
                reported.length > 0 && `The month a term ends is as reported by ${listOf(reported)}, not the Election Commission.`].filter(Boolean).join(" ")}
            </p>
            <Link href="/elections" prefetch={false} className="b-link">Full calendar, with sources</Link>
          </section>
        )}
      </div>

      <div className="h-pair">
        <section aria-labelledby="mp-heading" className="h-section">
          <h2 id="mp-heading" className="b-h2">Your MP: Lok Sabha 2024</h2>
          <p className="b-note">
            {formatNumber(results.seats.length)} seats{turnout !== null && <>, and {turnout.toFixed(1)}% of people on the voter list voted</>}.
            {closest && <> The closest was <Link href={seatHref(closest.seat)} prefetch={false}>{closest.seat.name}</Link>, decided by {formatNumber(closest.margin)} votes.</>}
          </p>
          <p className="b-src">Source: <a href={results.source.url} target="_blank" rel="noopener noreferrer">{results.source.authority}, {results.source.title}</a>.</p>
          <Link href="/elections/lok-sabha-2024" prefetch={false} className="b-link">See every seat</Link>
        </section>

        <section aria-labelledby="learn-heading" className="h-section">
          <h2 id="learn-heading" className="b-h2">60-second reads</h2>
          <ul className="b-rows h-rows">
            {LEARN.map((item) => (
              <li key={item.href}>
                <Link href={item.href} prefetch={false}><span className="who"><span className="name">{item.title}</span><span className="sub">{item.text}</span></span></Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ul className="h-promises" aria-label="How Vote Better handles records">
        {PROMISES.map((promise) => <li key={promise.title}><b>{promise.title}</b> {promise.text}</li>)}
      </ul>
    </Ballot>
  );
}
