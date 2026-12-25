import Link from "next/link";
import { timesMargin } from "@/lib/turnout-gap";
import { devOnly, goaSeat, goaSeatList, pick } from "../data";
import { num, votes } from "../num";
import { Frame, Picker, SourceLine, VotedAgain } from "../parts";
import ShareButton from "../ShareButton";
import GapCard, { gapLine } from "./GapCard";
import { barsOf, scenesOf, zoomOf } from "./scenes";
import Story from "./Story";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  devOnly();
  const seat = goaSeat(await pick(searchParams, "seat"));
  const { hundred, people, name } = seat;
  const home = hundred.electors - hundred.polled;
  const [first, second] = people;
  const zoom = zoomOf(seat);
  const times = timesMargin({ didNotVote: home, margin: hundred.margin });
  const longest = Math.max(home, ...barsOf(seat).map((bar) => bar.votes));
  // On a phone the longest bar is about 330 dots of screen. Under 4 of them, the top two look alike.
  const tooClose = (hundred.margin / longest) * 330 < 4;
  const steps = [
    { title: `${num(hundred.electors)} names`, text: <p>That is the voter list for {name}. The bar is all of them.</p> },
    { title: `${num(hundred.polled)} voted`, text: <p>{num(home)} people on the list didn&apos;t. A voter list can include people who have died or moved away.</p> },
    { title: `${people.length} people stood`, text: <p>The same bar, cut up by what each person chose. {first.name} ({first.party}) got {votes(first.votes)} and {second.name} ({second.party}) got {num(second.votes)}. {tooClose ? "At this size the two look almost the same." : `${first.name} is ahead.`}</p> },
    { title: `${votes(hundred.margin)} apart`, text: <p>{zoom.from ? `So we zoom in. The bars no longer start at 0: this is only the stretch from ${num(zoom.from)} to ${num(zoom.to)} votes. ` : ""}Violet is the whole difference between first and second.</p> },
    { title: `${num(home)} didn't vote`, text: <p>Now the same two numbers as areas, on one scale. Violet is the {votes(hundred.margin)} that decided {name}. Grey is everyone on the voter list who didn&apos;t vote{times && home >= hundred.margin ? `, ${times.replace("x", "")} times as many` : ""}. Nobody knows how they would have voted.</p> },
  ];
  return (
    <Frame at="story" kicker={`Goa assembly seat ${seat.number}, 2022`} title={`How ${name} was decided`}>
      <Story key={seat.slug} scenes={scenesOf(seat)} steps={steps} />
      <section className="p1-end">
        <div>
          <h2 className="b-h2">Send it to someone in {name}</h2>
          <p className="b-note">{gapLine(seat)}</p>
          <div className="b-actions"><ShareButton title={`How ${name} was decided`} text={gapLine(seat)} /><Link href={seat.href}>Everyone who stood</Link></div>
          <VotedAgain seat={seat} />
          <table className="p1-table">
            <thead><tr><th scope="col">On the voter list</th><th scope="col">People</th></tr></thead>
            <tbody>
              {barsOf(seat).map((bar) => <tr key={bar.key}><th scope="row">{bar.key === "none" ? bar.name : `Voted for ${bar.name}`}{bar.party && ` (${bar.party})`}</th><td>{num(bar.votes)}</td></tr>)}
              <tr><th scope="row">Didn&apos;t vote</th><td>{num(home)}</td></tr>
            </tbody>
            <tfoot><tr><th scope="row">Everyone</th><td>{num(hundred.electors)}</td></tr></tfoot>
          </table>
          <SourceLine source={seat.source} />
          <Picker name="seat" label="Another Goa seat" value={seat.slug} options={goaSeatList()} />
        </div>
        <GapCard seat={seat} />
      </section>
    </Frame>
  );
}
