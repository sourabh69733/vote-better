// Share decks: short sequences of frames built from published facts, for Instagram stories,
// carousels and reels. Every template runs the same way for every seat and party, and every
// frame carries its source. No photos, no predictions, no opinion about anyone.

import { electionStatus, formatDay, listOf, pauseState, termSources, todayIso, type Election } from "../elections";
import { elections as calendar } from "../../records/elections";
import { heldByeElections } from "../../records/held-bye-elections";
import { ELECTION_INFO, findSeat, latestResult, pendingByElections, previousResult, formatNumber, formatShort, isResultElection, leadingParties, loadResults, type ElectionResults, marginsInState, ordinal, type ResultElectionId, type ResultSeat, seatHistory, seatHref, seatWinner, turnout, yearOf } from "../results";
import { ballotIsShareable, candidateGroups, findNominationSeat, loadNominations, nominationSeatHref, seatName, seatPoll, sharingPause, type Nominations, type NominationSeat } from "../nominations";
import { partyColor } from "../party-colors";
import { hasBoard, votedAgain } from "../seat-board";
import { boxSide } from "../seat-story";
import { turnoutGap } from "../turnout-gap";
import type { Scene, Story } from "../scenes";

export type Format = "story" | "post";
export const FORMATS: Record<Format, { width: number; height: number; label: string }> = {
  story: { width: 1080, height: 1920, label: "Story and reel, 9:16" },
  post: { width: 1080, height: 1350, label: "Carousel post, 4:5" },
};

// Share decks use the site's one scene format, so the same deck plays on the site and renders as images.
export interface Deck extends Story {
  key: string;
  template: "seat" | "quiz" | "closest" | "mp-role" | "first-time-voter" | "reps" | "upcoming" | "ballot";
  title: string;
  // The page on this site the deck comes from; every frame and caption points there.
  link: string;
  caption: { en: string; hi: string };
  hashtags: string[];
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const tag = (value: string) => `#${value.replace(/[^A-Za-z0-9]/g, "")}`;

function resultSource(results: ElectionResults, seat?: ResultSeat) {
  const year = yearOf(results.election.id);
  const file = seat?.winnerOnly ? "list of successful candidates" : "statistical report";
  return `Election Commission of India, ${year} ${file} · checked ${day(results.publishedAt)}`;
}

function rankLine(results: ElectionResults, seat: ResultSeat) {
  const margins = marginsInState(results, seat.stateSlug);
  const rank = margins.findIndex((row) => row.seat.slug === seat.slug) + 1;
  const total = margins.length;
  if (!rank || total < 2) return undefined;
  if (rank === 1) return `The widest margin of ${total} seats in ${seat.state}.`;
  if (rank === total) return `The closest result of ${total} seats in ${seat.state}.`;
  return rank <= total / 2
    ? `The ${ordinal(rank)} widest margin of ${total} seats in ${seat.state}.`
    : `The ${ordinal(total - rank + 1)} closest result of ${total} seats in ${seat.state}.`;
}

function stateTurnout(results: ElectionResults, stateSlug: string) {
  let electors = 0, polled = 0;
  for (const seat of results.seats) if (seat.stateSlug === stateSlug && seat.electors && seat.votesPolled !== null) { electors += seat.electors; polled += seat.votesPolled; }
  return electors ? (polled / electors) * 100 : null;
}

// "LOK SABHA 2024 · RAJASTHAN" or "RAJASTHAN ASSEMBLY 2023": the state is already in an assembly label.
const kickerOf = (id: ResultElectionId, state: string) => ELECTION_INFO[id].body === "lok-sabha" ? `${ELECTION_INFO[id].label.toUpperCase()} · ${state.toUpperCase()}` : ELECTION_INFO[id].label.toUpperCase();
const chamber = (id: ResultElectionId) => ELECTION_INFO[id].body === "lok-sabha" ? { en: "Lok Sabha", hi: "Lok Sabha" } : { en: "assembly", hi: "Vidhan Sabha" };

const pagePath = (id: ResultElectionId, seat: ResultSeat) => id === "lok-sabha-2024" ? `/seats/${seat.stateSlug}/${seat.slug}` : `/elections/${id}/${seat.stateSlug}/${seat.slug}`;

const BRAND = "#1e6b4d";

// The seat page's last picture: the votes that decided the seat, beside the people who didn't vote. Only for the states
// whose seat pages show it, and not for a tie, where there is no gap to draw. An image travels without its page, so it
// carries the note on voter lists, and says so when the seat has voted again since.
function gapScene(results: ElectionResults, seat: ResultSeat, kicker: string, source: string): Scene | null {
  const gap = hasBoard(results) ? turnoutGap(seat) : null;
  if (!gap || !gap.margin || !gap.didNotVote) return null;
  const again = votedAgain(seat, calendar.find((election) => election.id === results.election.id)?.countingOn ?? "");
  return {
    kind: "gap", kicker, source, side: boxSide(gap), marginIsMore: gap.margin > gap.didNotVote,
    margin: formatNumber(gap.margin), decided: `${gap.margin === 1 ? "vote" : "votes"} decided ${seat.name}`,
    home: formatNumber(gap.didNotVote), didNotVote: `${gap.didNotVote === 1 ? "person" : "people"} on the voter list didn't vote`,
    note: `Both on one scale. Voter lists can include people who have died or moved away.${again ? ` ${seat.name} voted again in a bye-election, counted on ${formatDay(again.countedOn)}.` : ""}`,
  };
}

const cta = (title: string, text: string): Scene => ({ kind: "cta", kicker: "CHECK IT YOURSELF", title, text });

function seatDeck(id: ResultElectionId, stateSlug: string, seatSlug: string): Deck | null {
  const results = loadResults(id);
  const seat = findSeat(id, stateSlug, seatSlug);
  const winner = seat && seatWinner(seat);
  if (!results || !seat || !winner) return null;
  const party = (code: string) => results.parties[code]?.name ?? code;
  const source = resultSource(results, seat);
  const label = ELECTION_INFO[id].label;
  const kicker = kickerOf(id, seat.state);
  const scenes: Scene[] = [{ kind: "cover", kicker, title: seat.name, subtitle: "Your seat in 60 seconds", source }];

  if (winner.how === "contested" && seat.candidates.length > 1) {
    const top = seat.candidates.slice(0, 2);
    const rest = seat.candidates.length - 2;
    const restShare = Math.max(100 - top.reduce((sum, c) => sum + c.shareOfValidVotes, 0), 0);
    scenes.push({
      kind: "race", kicker, title: "Who won", source,
      rows: top.map((c) => ({ name: c.name, party: `${c.party} · ${party(c.party)}`, color: partyColor(c.party), share: c.shareOfValidVotes, votes: `${formatShort(c.votes)} votes` })),
      ...(rest > 0 ? { others: `${rest} other${rest === 1 ? "" : "s"} and NOTA · ${restShare.toFixed(1)}% together` } : {}),
    });
  } else if (winner.how === "unopposed") {
    scenes.push({ kind: "big", kicker, value: "0", unit: "votes cast", line: `${winner.name} (${winner.party}) was elected unopposed.`, detail: "Every other nomination was rejected or withdrawn.", source });
  }

  if (winner.margin !== null) {
    const runnerUp = seat.candidates[1];
    scenes.push({
      kind: "big", kicker, value: formatNumber(winner.margin), unit: "votes", highlight: true, source,
      line: runnerUp ? `between ${winner.name} (${winner.party}) and ${runnerUp.name} (${runnerUp.party})` : `${winner.name} (${winner.party}) won by this margin`,
      ...(rankLine(results, seat) ? { detail: rankLine(results, seat) } : {}),
    });
  }

  const share = turnout(seat);
  if (share !== null && seat.electors && seat.votesPolled !== null) {
    const state = stateTurnout(results, seat.stateSlug);
    scenes.push({
      kind: "big", kicker, value: `${share.toFixed(1)}%`, unit: "turnout", source,
      line: `${formatShort(seat.votesPolled)} of ${formatShort(seat.electors)} registered voters voted`,
      ...(state !== null ? { detail: `${state.toFixed(1)}% across ${seat.state}.` } : {}),
    });
  }

  const gap = gapScene(results, seat, kicker, source);
  if (gap) scenes.push(gap);

  const history = seatHistory(seat.stateSlug, seat.slug, ELECTION_INFO[id].body);
  if (history.length > 1) {
    const max = Math.max(...history.map((h) => h.winner.margin ?? 0), 1);
    scenes.push({
      kind: "list", kicker: `${seat.name.toUpperCase()} · ${chamber(id).en.toUpperCase()}`, title: "Over the years", note: "Winner and winning margin in votes",
      source: "Election Commission of India statistical reports",
      rows: history.map((h) => ({
        label: String(h.year), detail: `${h.winner.name} · ${h.winner.party}`,
        value: h.winner.margin === null ? "unopposed" : formatShort(h.winner.margin), width: ((h.winner.margin ?? 0) / max) * 100, color: partyColor(h.winner.party),
      })),
    });
  }
  scenes.push(cta("How close was your seat?", "Every seat, every candidate and every number, from the Election Commission of India."));

  const rank = rankLine(results, seat);
  const marginText = winner.margin === null ? "" : ` by ${formatNumber(winner.margin)} votes`;
  return {
    key: `seat/${id}/${seat.stateSlug}/${seat.slug}`, template: "seat", title: `${seat.name}, ${label}`, link: pagePath(id, seat), name: seat.name, color: partyColor(winner.party), scenes,
    caption: {
      en: `${seat.name}, ${label}: ${winner.name} (${winner.party}) won${winner.how === "unopposed" ? " unopposed" : marginText}.${rank ? ` ${rank}` : ""}${share !== null ? ` Turnout was ${share.toFixed(1)}%.` : ""} How close was your seat? Check it yourself on Vote Better. Every number is from the Election Commission of India.`,
      hi: `${seat.name}, ${label}: ${winner.name} (${winner.party}) ne${winner.margin === null ? " bina muqable ke" : ` ${formatNumber(winner.margin)} votes se`} jeet haasil ki.${share !== null ? ` Turnout ${share.toFixed(1)}% raha.` : ""} Aapki seat kitni close thi? Vote Better par khud check karo. Saare numbers Election Commission of India se.`,
    },
    hashtags: ["#VoteBetter", tag(label), tag(seat.state), tag(seat.name)],
  };
}

function roundTo(value: number) {
  const step = value >= 100_000 ? 1000 : value >= 10_000 ? 100 : 10;
  return Math.max(Math.round(value / step) * step, step);
}

export function quizOptions(margin: number) {
  return [...new Set([roundTo(margin / 10), margin, roundTo(margin * 10)])].sort((a, b) => a - b).map(formatNumber);
}

function quizDeck(id: ResultElectionId, stateSlug: string, seatSlug: string): Deck | null {
  const results = loadResults(id);
  const seat = findSeat(id, stateSlug, seatSlug);
  const winner = seat && seatWinner(seat);
  const runnerUp = seat?.candidates[1];
  if (!results || !seat || !winner || winner.how !== "contested" || winner.margin === null || !runnerUp) return null;
  const year = yearOf(id);
  const source = resultSource(results, seat);
  const rank = rankLine(results, seat);
  return {
    key: `quiz/${id}/${seat.stateSlug}/${seat.slug}`, template: "quiz", title: `Guess the margin: ${seat.name}, ${year}`, link: pagePath(id, seat), name: seat.name, color: partyColor(winner.party),
    scenes: [
      { kind: "quiz", kicker: "GUESS THE MARGIN", question: `${seat.name}, ${seat.state}. ${ELECTION_INFO[id].label}. How many votes decided it?`, options: quizOptions(winner.margin), hint: "Answer on the next slide" },
      { kind: "big", kicker: "THE ANSWER", value: formatNumber(winner.margin), unit: "votes", highlight: true, source,
        line: `${winner.name} (${winner.party}) beat ${runnerUp.name} (${runnerUp.party})`, ...(rank ? { detail: rank } : {}) },
      cta("Guess your own seat", "Find any seat and see how close it was."),
    ],
    caption: {
      en: `Guess the margin: how many votes decided ${seat.name} in ${year}? Answer on the next slide. Then find your own seat on Vote Better. Source: Election Commission of India.`,
      hi: `Guess karo: ${year} mein ${seat.name} kitne votes se decide hua? Answer agli slide mein. Phir apni seat Vote Better par dekho. Source: Election Commission of India.`,
    },
    hashtags: ["#VoteBetter", "#GuessTheMargin", tag(ELECTION_INFO[id].label), tag(seat.state)],
  };
}

function closestDeck(id: ResultElectionId, stateSlug: string): Deck | null {
  const results = loadResults(id);
  if (!results) return null;
  const margins = marginsInState(results, stateSlug).reverse();
  if (margins.length < 3) return null;
  const top = margins.slice(0, 5);
  const state = top[0].seat.state;
  const year = yearOf(id);
  const max = top.at(-1)!.margin;
  return {
    key: `closest/${id}/${stateSlug}`, template: "closest", title: `Closest fights in ${state}, ${year}`, link: `/elections/${id}`, name: state, color: BRAND,
    scenes: [
      { kind: "list", kicker: kickerOf(id, state), title: `The ${top.length} closest fights`, note: "Winning margin in votes", source: resultSource(results),
        rows: top.map(({ seat, margin }) => {
          const winner = seatWinner(seat)!;
          return { label: seat.name, detail: `${winner.name} · ${winner.party}`, value: formatNumber(margin), width: Math.max((margin / max) * 100, 2), color: partyColor(winner.party) };
        }) },
      cta("What about your seat?", `All ${margins.length} ${state} seats, every candidate and every number, from the Election Commission of India.`),
    ],
    caption: {
      en: `The ${top.length} closest ${chamber(id).en} fights in ${state}, ${year}. ${top[0].seat.name} was decided by just ${formatNumber(top[0].margin)} votes. How close was yours? Check it on Vote Better. Source: Election Commission of India.`,
      hi: `${state} ki ${top.length} sabse kareebi takkar, ${chamber(id).hi} ${year}. ${top[0].seat.name} sirf ${formatNumber(top[0].margin)} votes se decide hua. Aapki seat kitni close thi? Vote Better par dekho. Source: Election Commission of India.`,
    },
    hashtags: ["#VoteBetter", tag(ELECTION_INFO[id].label), tag(state), "#EveryVoteCounts"],
  };
}

// A state that votes next: who won last time, by seats and votes, the closest fight, the seats that have
// voted again since, and turnout. Built only from the last result and official notices. ECI sets the counting
// day along with the poll days, so the deck lasts until the votes are counted, not until that day is known.
export function upcomingDeck(election: Election, today = todayIso()): Deck | null {
  const last = previousResult(election);
  if (!last || electionStatus(election, today) === "counted") return null;
  const state = election.states.join(", ");
  const year = last.election.countingOn!.slice(0, 4);
  const nextYear = (election.polls[0]?.date ?? election.termEndsOn ?? "").slice(0, 4);
  const results = last.results;
  const total = results.seats.length;
  const source = resultSource(results);
  const top = leadingParties(last.parties);
  const margins = marginsInState(results, results.seats[0].stateSlug).reverse();
  const closest = margins[0];
  const closestWinner = closest && seatWinner(closest.seat);
  const held = heldByeElections.filter((item) => election.states.includes(item.state) && item.countedOn > last.election.countingOn!);
  const share = stateTurnout(results, results.seats[0].stateSlug);
  const when = election.polls.length ? `Polling from ${formatDay(election.polls[0].date)}` : election.termEndsOn ? `The house's term ends ${formatDay(election.termEndsOn)}` : "Dates not announced yet";
  return {
    key: `upcoming/${election.id}`, template: "upcoming", title: `${state} votes in ${nextYear}`, link: `/elections/${election.id}`, name: state, color: BRAND,
    scenes: [
      { kind: "cover", kicker: `${state.toUpperCase()} · ${formatNumber(total)} SEATS`, title: `${state} votes in ${nextYear}`, subtitle: `${when}. Here is what happened last time.`, source: listOf(termSources([election])) || "Election Commission of India" },
      { kind: "list", kicker: `${state.toUpperCase()} ASSEMBLY ${year}`, title: `Who won in ${year}`, note: `Seats won, and share of the vote (NOTA counted in the total)`, source,
        rows: top.map((party) => ({ label: party.name, detail: `${party.share === null ? "" : `${party.share.toFixed(1)}% of votes`}`, value: `${party.seats} of ${total}`, dot: "label", width: Math.max((party.seats / total) * 100, 2), color: partyColor(party.code) })) },
      ...(closest && closestWinner ? [{ kind: "big" as const, kicker: `CLOSEST FIGHT OF ${year}`, value: formatNumber(closest.margin), unit: closest.margin === 1 ? "vote" : "votes", line: `decided ${closest.seat.name}`, detail: `${closestWinner.name} (${closestWinner.party}) won`, highlight: true, source }] : []),
      ...(held.length ? [{ kind: "big" as const, kicker: `SINCE ${year}`, value: String(held.length), unit: held.length === 1 ? "seat" : "seats", line: `${held.length === 1 ? "has" : "have"} voted again in a bye-election`, detail: held.slice(0, 4).map((item) => item.name).join(", ") + (held.length > 4 ? " and more" : ""), source: "ECI bye-election notices" }] : []),
      ...(share !== null ? [{ kind: "big" as const, kicker: `TURNOUT IN ${year}`, value: `${share.toFixed(1)}%`, unit: "voted", line: `of ${state}'s registered voters`, source }] : []),
      cta("Who won your seat?", `Every ${state} seat, its ${year} winner and the votes, from the Election Commission of India.`),
    ],
    caption: {
      en: `${state} votes in ${nextYear}. Last time, ${top[0].name} won ${top[0].seats} of ${total} seats${closest ? `, and ${closest.seat.name} was decided by just ${formatNumber(closest.margin)} votes` : ""}. Find your seat and who won it on Vote Better. Source: Election Commission of India.`,
      hi: `${state} mein ${nextYear} mein chunav hai. Pichhli baar ${top[0].name} ne ${total} mein se ${top[0].seats} seats jeeti${closest ? `, aur ${closest.seat.name} sirf ${formatNumber(closest.margin)} votes se decide hua` : ""}. Apni seat aur uska result Vote Better par dekho. Source: Election Commission of India.`,
    },
    hashtags: ["#VoteBetter", tag(`${state}Elections${nextYear}`), tag(state), "#FirstTimeVoter"],
  };
}

// The most candidates one frame holds at a readable size.
const BALLOT_ROWS = 6;

// Who is on one seat's ballot, from ECI's final list, in ballot order with the same fields for everyone.
// There is no deck before the final list is out, while the list could not be re-read, when one candidate
// is left and no vote is held, or in the quiet period before voting ends.
export function ballotDeck(election: Election, nominations: Pick<Nominations, "changedOn" | "source" | "seats">, seat: NominationSeat, today = todayIso()): Deck | null {
  if (!ballotIsShareable(seat) || pauseState(sharingPause(election, seat), today) === "paused") return null;
  const { ballot } = candidateGroups(seat);
  const name = seatName(nominations.seats, seat);
  const poll = seatPoll(election, seat);
  const voting = poll ? formatDay(poll.date) : null;
  const source = `${nominations.source.publisher}, ${nominations.source.title.toLowerCase()} · list as of ${formatDay(nominations.changedOn)}`;
  const kicker = `${name.toUpperCase()} · ${seat.state.toUpperCase()}`;
  // Shared out evenly, so no candidate stands alone on a frame.
  const count = Math.ceil(ballot.length / BALLOT_ROWS);
  const frames = Array.from({ length: count }, (_, index) => ballot.slice(Math.round((index * ballot.length) / count), Math.round(((index + 1) * ballot.length) / count)));
  const year = (poll ?? election.polls[0])?.date.slice(0, 4);
  return {
    key: `ballot/${election.id}/${seat.stateSlug}/${seat.slug}`, template: "ballot", title: `On the ballot: ${name}`, link: nominationSeatHref(election.id, seat), name, color: BRAND,
    scenes: [
      { kind: "cover", kicker: voting ? `${seat.state} · Voting ${voting}` : seat.state, title: name, subtitle: `Who is on the ballot? All ${ballot.length} candidates, in ballot order.`, source },
      ...frames.map((rows): Scene => ({
        kind: "ballot", kicker, title: frames.length === 1 ? "On the ballot" : `On the ballot, ${rows[0].ballot} to ${rows.at(-1)!.ballot}`, source,
        rows: rows.map((candidate) => ({ number: candidate.ballot!, name: candidate.name, party: candidate.party })),
      })),
      { ...cta("Who is on your ballot?", "Find your seat and every candidate in it, with a link to the Election Commission's list."), source },
    ],
    caption: {
      en: `On the ballot in ${name}, ${seat.state}: all ${ballot.length} candidates, in ballot order.${voting ? ` Voting: ${voting}.` : ""} See who is on yours on Vote Better. Source: ${nominations.source.publisher}. The returning officer's list is final.`,
      hi: `${name}, ${seat.state} ke ballot par kaun hai? Saare ${ballot.length} candidates, ballot ke order mein.${voting ? ` Voting: ${voting}.` : ""} Apni seat ke candidates Vote Better par dekho. Source: ${nominations.source.publisher}. Returning officer ki list hi final hai.`,
    },
    hashtags: ["#VoteBetter", "#OnTheBallot", ...(election.body === "assembly" && year ? [tag(`${seat.state}Elections${year}`)] : []), tag(seat.state), tag(seat.name)],
  };
}

const MP_SOURCE = "Constitution of India, Articles 75, 107 and 113 · MPLADS guidelines, Ministry of Statistics";

function mpRoleDeck(): Deck {
  return {
    key: "mp-role", template: "mp-role", title: "What does an MP actually do?", link: "/constitution", name: "Vote Better", color: BRAND,
    scenes: [
      { kind: "cover", kicker: "EXPLAINED", title: "What does an MP actually do?", subtitle: "Four jobs, from the Constitution", source: MP_SOURCE },
      { kind: "points", kicker: "THE JOB · 1 OF 2", title: "In Parliament", source: MP_SOURCE, points: [
        { title: "Makes Union laws", text: "A bill becomes law only after both Houses of Parliament pass it. (Article 107)" },
        { title: "Keeps the government in check", text: "The council of ministers answers to the Lok Sabha. MPs question ministers in the House. (Article 75)" },
      ] },
      { kind: "points", kicker: "THE JOB · 2 OF 2", title: "Money", source: MP_SOURCE, points: [
        { title: "Votes on spending", text: "The Lok Sabha votes on the government's demands for grants. (Article 113)" },
        { title: "Recommends local works", text: "Each MP can recommend development works in their area under the MPLADS scheme." },
      ] },
      cta("Who won your seat?", "Find your Lok Sabha seat, the votes and everyone who stood."),
    ],
    caption: {
      en: "What does an MP actually do? Four jobs, straight from the Constitution. Then see who won your seat on Vote Better.",
      hi: "MP actually karte kya hain? Constitution ke hisaab se chaar kaam. Phir apni seat ka result Vote Better par dekho.",
    },
    hashtags: ["#VoteBetter", "#KnowYourMP", "#Constitution"],
  };
}

const VOTER_SOURCE = "Election Commission of India · CEO Delhi press release, 1 Aug 2022";

function firstTimeVoterDeck(): Deck {
  return {
    key: "first-time-voter", template: "first-time-voter", title: "Voting for the first time?", link: "/elections", name: "Vote Better", color: BRAND,
    scenes: [
      { kind: "cover", kicker: "FIRST-TIME VOTER", title: "Voting for the first time?", subtitle: "Three things to do before poll day", source: VOTER_SOURCE },
      { kind: "points", kicker: "STEP 1 AND 2", title: "Get on the roll", source: VOTER_SOURCE, points: [
        { title: "Turning 18?", text: "You can enrol once you turn 18 on 1 January, 1 April, 1 July or 1 October. You can apply in advance." },
        { title: "Register", text: "Fill Form 6 on voters.eci.gov.in or in the Voter Helpline app." },
      ] },
      { kind: "points", kicker: "STEP 3", title: "Before you go", source: VOTER_SOURCE, points: [
        { title: "Check your name", text: "Search the electoral roll at electoralsearch.eci.gov.in." },
        { title: "On poll day", text: "Carry your voter ID card (EPIC), or another photo ID that ECI allows for that election." },
      ] },
      cta("Know who is on your ballot", "See every election coming up and every candidate in your seat."),
    ],
    caption: {
      en: "Voting for the first time? Turn 18 on 1 Jan, 1 Apr, 1 Jul or 1 Oct and you can enrol. Register with Form 6 on voters.eci.gov.in, check your name at electoralsearch.eci.gov.in, and see who is on your ballot on Vote Better.",
      hi: "Pehli baar vote? 1 Jan, 1 Apr, 1 Jul ya 1 Oct ko 18 ke ho rahe ho toh enrol kar sakte ho. voters.eci.gov.in par Form 6 bharo, electoralsearch.eci.gov.in par apna naam check karo, aur Vote Better par dekho ki ballot par kaun hai.",
    },
    hashtags: ["#VoteBetter", "#FirstTimeVoter", "#MyVoteMyRight"],
  };
}

// "I know who represents me": the MP and MLA for one assembly seat, from the latest published results.
function repsDeck(stateSlug: string, seatSlug: string): Deck | null {
  const mla = latestResult(stateSlug, seatSlug, "assembly");
  const mlaWinner = mla?.winner;
  const general = mla && (mla.seat.parliament ? mla.seat : findSeat("rajasthan-assembly-2023", stateSlug, seatSlug));
  const pcSeat = general?.parliament ? findSeat("lok-sabha-2024", stateSlug, general.parliament.slug) : undefined;
  const mp = pcSeat && seatWinner(pcSeat);
  if (!mla || !mlaWinner || !pcSeat || !mp) return null;
  const pending = pendingByElections(mla.seat, mla.id);
  const mlaNote = pending.length
    ? `Elected in ${ELECTION_INFO[mla.id].label}. A bye-election was held on ${formatDay(pending[0].polls[0].date)}; its result is awaiting review.`
    : `Represents ${mla.seat.name} in the Rajasthan Assembly. Won ${ELECTION_INFO[mla.id].label}.`;
  const source = `Election Commission of India: Lok Sabha 2024, ${ELECTION_INFO[mla.id].label}`;
  return {
    key: `reps/${stateSlug}/${seatSlug}`, template: "reps", title: `My representatives: ${mla.seat.name}`, link: seatHref(mla.seat, mla.id),
    name: mla.seat.name, color: partyColor(mlaWinner.party),
    scenes: [
      { kind: "cover", kicker: `MY AREA · ${mla.seat.state.toUpperCase()}`, title: "I know who represents me", subtitle: `${mla.seat.name}, in ${pcSeat.name}`, source },
      { kind: "points", kicker: "MY REPRESENTATIVES", title: "Three people, three jobs", source, points: [
        { title: `MP · ${mp.name} (${mp.party})`, text: `Represents ${pcSeat.name} in the Lok Sabha. Votes on Union laws and questions ministers.` },
        { title: `MLA · ${mlaWinner.name} (${mlaWinner.party})`, text: mlaNote },
        { title: "Ward councillor", text: "Not on Vote Better yet." },
      ] },
      cta("Do you know yours?", "Find your seat by name and see who won it."),
    ],
    caption: {
      en: `I know who represents me: ${mp.name} (MP, ${pcSeat.name}) and ${mlaWinner.name} (MLA, ${mla.seat.name}). Do you know yours? Find them on Vote Better. Every name comes from Election Commission of India results.`,
      hi: `Mujhe pata hai mera pratinidhi kaun hai: ${mp.name} (MP, ${pcSeat.name}) aur ${mlaWinner.name} (MLA, ${mla.seat.name}). Aapko pata hai aapka kaun hai? Vote Better par dekho. Saare naam Election Commission of India ke results se.`,
    },
    hashtags: ["#VoteBetter", "#KnowYourMP", "#KnowYourMLA", tag(mla.seat.state)],
  };
}

// Deck keys are path segments: seat/<election>/<state>/<seat>, quiz/<election>/<state>/<seat>,
// closest/<election>/<state>, upcoming/<election>, ballot/<election>/<state>/<seat>, mp-role, first-time-voter.
export function resolveDeck(parts: readonly string[]): Deck | null {
  const [template, id, state, seat, ...rest] = parts;
  if (rest.length) return null;
  if (template === "mp-role" && !id) return mpRoleDeck();
  if (template === "first-time-voter" && !id) return firstTimeVoterDeck();
  if (template === "reps") return id && state && !seat ? repsDeck(id, state) : null;
  if (template === "upcoming") {
    const election = calendar.find((item) => item.id === id);
    return election && !state ? upcomingDeck(election) : null;
  }
  if (template === "ballot") {
    const election = calendar.find((item) => item.id === id);
    const nominations = election && state && seat ? loadNominations(election.id) : undefined;
    const listed = nominations && findNominationSeat(election!.id, state, seat);
    return listed ? ballotDeck(election!, nominations, listed) : null;
  }
  if (!id || !isResultElection(id) || !state) return null;
  if (template === "seat" && seat) return seatDeck(id, state, seat);
  if (template === "quiz" && seat) return quizDeck(id, state, seat);
  if (template === "closest" && !seat) return closestDeck(id, state);
  return null;
}

// The closest-fights deck for a state, or null where it does not exist: it needs three seats with a margin.
export const closestHref = (id: ResultElectionId, stateSlug: string) => closestDeck(id, stateSlug) && `/share/closest/${id}/${stateSlug}`;

// Other decks a voter might share next, from the same seat or state. Not every seat has every deck: a state with
// two seats has no closest fights, and a seat won unopposed has no quiz, so a deck is listed only if it exists.
export function relatedLinks(deck: Pick<Deck, "key">): { href: string; label: string }[] {
  const [template, id, state, seat] = deck.key.split("/");
  const links: { href: string; label: string }[] = [];
  if ((template === "seat" || template === "quiz") && seat) {
    links.push(template === "seat" ? { href: `/share/quiz/${id}/${state}/${seat}`, label: "Make it a quiz" } : { href: `/share/seat/${id}/${state}/${seat}`, label: "Seat in 60 seconds" });
    links.push({ href: `/share/closest/${id}/${state}`, label: "Closest fights in this state" });
  }
  if (template === "ballot") links.push({ href: `/elections/${id}`, label: "Candidates in other seats" });
  if (template === "closest") links.push({ href: `/elections/${id}`, label: "Pick a seat from this election" });
  links.push({ href: "/share/first-time-voter", label: "First-time voter guide" }, { href: "/share/mp-role", label: "What does an MP do?" });
  return links.filter(({ href }) => href !== `/share/${deck.key}` && (!href.startsWith("/share/") || resolveDeck(href.split("/").slice(2))));
}

export const isFormat = (value: string): value is Format => value === "story" || value === "post";
export const imagePath = (deck: Pick<Deck, "key">, format: Format, index: number) => `/share/image/${format}/${index + 1}/${deck.key}`;
