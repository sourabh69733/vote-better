"use client";

import { useEffect, useRef, useState } from "react";
import Chips from "@/components/ballot/Chips";
import { peopleText, type SeatHundred } from "@/lib/hundred";
import { num } from "../num";
import type { Person } from "../data";
import { isCalm } from "@/components/ballot/useCalm";
import HundredPicture, { STEPS, type Step } from "./HundredPicture";

export default function Hundred({ name, hundred, people }: { name: string; hundred: SeatHundred; people: Person[] }) {
  const [step, setStep] = useState<Step>("list");
  // It plays through once, under four seconds, and stops at what people chose. A tap ends it.
  const [playing, setPlaying] = useState(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const calm = isCalm();
    const show = (next: Step, last: boolean) => () => { setStep(next); if (last) setPlaying(false); };
    timers.current = calm ? [setTimeout(show("chose", true), 0)] : [setTimeout(show("voted", false), 900), setTimeout(show("chose", true), 2300)];
    return () => timers.current.forEach(clearTimeout);
  }, []);
  const go = (next: Step) => { timers.current.forEach(clearTimeout); setPlaying(false); setStep(next); };

  const { groups, each, margin } = hundred;
  const [winner, second, others, none, home] = groups;
  const inside = margin < each;
  const said: Record<Step, string> = {
    list: `Take the whole voter list of ${name} and shrink it to 100 people. Each figure is about ${num(Math.round(each))} people.`,
    voted: `${100 - home.people} came out to vote. ${home.people} on the voter list didn't.`,
    chose: `${peopleText(winner)} chose the winner, ${peopleText(second)} the runner-up, and ${peopleText(others)} someone else.`,
    gap: inside ? `${num(margin)} votes decided it. That is less than one of the 100 figures.` : `${num(margin)} votes decided it, about ${Math.round(margin / each)} of the 100.`,
  };
  return (
    <section aria-label={`${name} as 100 people`}>
      <Chips label="Steps" options={STEPS} value={step} onChange={go} tight />
      <p className="p1-said" aria-live={playing ? "off" : "polite"}>{said[step]}</p>
      <HundredPicture hundred={hundred} people={people} step={step} />
      <h2 className="b-h2 p1-gap">The same in numbers</h2>
      <table className="p1-table">
        <thead><tr><th scope="col">On the voter list</th><th scope="col">Of 100</th><th scope="col">Real number</th></tr></thead>
        <tbody>
          <tr><th scope="row">Voted for {people[0].name} ({people[0].party}), who won</th><td>{peopleText(winner)}</td><td>{num(winner.votes)}</td></tr>
          <tr><th scope="row">Voted for {people[1].name} ({people[1].party}), second</th><td>{peopleText(second)}</td><td>{num(second.votes)}</td></tr>
          <tr><th scope="row">Voted for someone else</th><td>{peopleText(others)}</td><td>{num(others.votes)}</td></tr>
          <tr><th scope="row">Pressed NOTA, or the vote was not counted</th><td>{peopleText(none)}</td><td>{num(none.votes)}</td></tr>
          <tr><th scope="row">On the list and didn&apos;t vote</th><td>{peopleText(home)}</td><td>{num(home.votes)}</td></tr>
        </tbody>
        <tfoot><tr><th scope="row">Everyone</th><td>100</td><td>{num(hundred.electors)}</td></tr></tfoot>
      </table>
      <p className="b-note">Won by {num(margin)} {margin === 1 ? "vote" : "votes"}.</p>
    </section>
  );
}
