import type { CSSProperties, ReactNode } from "react";

import { Party } from "@/components/ballot/Ballot";
import StoryMotion from "@/components/election/StoryMotion";
import { partyColor } from "@/lib/party-colors";
import { formatNumber as num, type ElectionResults, type ResultSeat } from "@/lib/results";
import { shortParty } from "@/lib/party-names";
import { boxSide, seatStory } from "@/lib/seat-story";

const votes = (value: number) => `${num(value)} ${value === 1 ? "vote" : "votes"}`;

// One bar. x and w are shares of the picture's width; x0 and w0 are where it starts from when the picture moves.
function Bar({ x = 0, w, x0 = x, w0 = w, tone }: { x?: number; w: number; x0?: number; w0?: number; tone?: "home" | "gap" }) {
  const style = Object.fromEntries(Object.entries({ x, w, x0, w0 }).map(([key, value]) => [`--${key}`, Number(value.toFixed(5))]));
  return <i data-tone={tone} style={style as CSSProperties} />;
}

const Step = ({ title, children }: { title: string; children: ReactNode }) => <li><h3>{title}</h3>{children}</li>;

// How a seat was decided, in up to four pictures, each with its own words, so the two are never apart on any screen.
// A step the official record can't fill is left out. Every bar and box is worked out from the published counts.
export default function SeatStory({ results, seat, year }: { results: ElectionResults; seat: ResultSeat; year: number }) {
  const { list, choices, zoom, gap, why } = seatStory(seat);
  if (!list && !choices && !gap) {
    return (
      <section aria-labelledby="story-heading">
        <h2 id="story-heading" className="b-h2">Who didn&apos;t vote</h2>
        <p className="b-note">Not shown for this seat. {why}</p>
      </section>
    );
  }
  const [first, second] = seat.candidates;
  const total = choices?.rows.reduce((sum, row) => sum + row.votes, 0) ?? 0;
  const at = (value: number) => (zoom ? (value - zoom.from) / (zoom.to - zoom.from) : 0);
  // Where the zoomed bars start is far off the left edge. Four widths is far enough to read as zooming in.
  const left = zoom ? Math.max(at(0), -4) : 0;
  const side = gap ? boxSide(gap) : 0;
  const more = gap !== null && gap.margin > gap.didNotVote;

  return (
    <section aria-labelledby="story-heading">
      <h2 id="story-heading" className="b-h2">How {seat.name} was decided in {year}</h2>
      <StoryMotion className="b-story">
        {list && (
          <Step title={`${num(list.polled)} of ${num(list.electors)} people voted`}>
            <div className="b-bar-pic tall" data-moves="" role="img" aria-label={`One bar for everyone on the voter list: ${num(list.polled)} voted and ${num(list.home)} didn't.`}>
              <Bar w={list.polled / list.electors} />
              <Bar tone="home" x={list.polled / list.electors} w={list.home / list.electors} />
            </div>
            <p className="b-ends"><span>Voted</span><span>{num(list.home)} didn&apos;t vote</span></p>
            <p className="b-note">The bar is everyone on the voter list. Voter lists can include people who have died or moved away.</p>
          </Step>
        )}

        {choices && (
          <Step title={`${num(choices.stood)} people stood`}>
            <ul className="b-choices" data-moves="">
              {choices.rows.map((row, index) => {
                // Before it moves, each row is its own piece of the bar above.
                const before = choices.rows.slice(0, index).reduce((sum, item) => sum + item.votes, 0);
                const name = row.party ? `${row.name}, ${shortParty(row.party, results.parties[row.party]?.name ?? row.party)}` : row.name;
                return (
                  <li key={row.key}>
                    <p>{row.party ? <Party color={partyColor(row.party)}>{name}</Party> : <span>{name}</span>}<b>{num(row.votes)}</b></p>
                    <div className="b-bar-pic" aria-hidden="true">
                      <Bar w={row.votes / choices.most} x0={before / total} w0={row.votes / total} />
                      {index === 0 && choices.margin > 0 && <Bar tone="gap" x={second.votes / choices.most} w={choices.margin / choices.most} x0={second.votes / total} w0={choices.margin / total} />}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="b-note">
              {choices.margin === 0 ? "The top two got the same number of votes."
                : `Violet is how far ${first.name} finished ahead of ${second.name}: ${votes(choices.margin)}.${choices.margin / choices.most < 0.014 ? " At this size you can hardly see it." : ""}`}
            </p>
          </Step>
        )}

        {zoom && (
          <Step title={`${votes(zoom.to - zoom.second)} apart, up close`}>
            <div className="b-zoom" data-moves="" role="img" aria-label={`The ends of the top two bars, from ${num(zoom.from)} to ${num(zoom.to)} votes. ${first.name} reaches ${num(zoom.to)} and ${second.name} reaches ${num(zoom.second)}.`}>
              <p>{first.name}<b>{num(zoom.to)}</b></p>
              <div className="b-bar-pic tall">
                <Bar x={left} w={1 - left} x0={0} w0={1} />
                <Bar tone="gap" x={at(zoom.second)} w={1 - at(zoom.second)} x0={zoom.second / zoom.to} w0={1 - zoom.second / zoom.to} />
                <b style={{ left: `${at(zoom.second) * 100}%` }}>{num(zoom.to - zoom.second)}</b>
              </div>
              <p>{second.name}<b>{num(zoom.second)}</b></p>
              <div className="b-bar-pic tall"><Bar x={left} w={at(zoom.second) - left} x0={0} w0={zoom.second / zoom.to} /></div>
            </div>
            <p className="b-ends"><span>Starts at {num(zoom.from)}, not 0</span><span>{num(zoom.to)}</span></p>
            <p className="b-note">The same two bars, zoomed in on their ends. Only the violet part is the difference.</p>
          </Step>
        )}

        {gap ? (
          <Step title={gap.margin === 0 ? "A tie, beside who didn't vote" : "The gap, beside who didn't vote"}>
            <dl className="b-pair">
              <div data-lit=""><dt>{gap.margin === 0 ? "votes between the top two, a tie" : gap.margin === 1 ? "vote decided the seat" : "votes decided the seat"}</dt><dd>{num(gap.margin)}</dd></div>
              <div><dt>{gap.didNotVote === 1 ? "person" : "people"} on the voter list didn&apos;t vote</dt><dd>{num(gap.didNotVote)}</dd></div>
            </dl>
            {gap.margin > 0 && gap.didNotVote > 0 && (
              <>
                <div className="b-boxes" data-moves="" data-more={more ? "" : undefined} role="img" aria-label={`Two boxes on one scale: ${votes(gap.margin)} that decided the seat, and ${num(gap.didNotVote)} people on the voter list who didn't vote.`}>
                  <i style={{ "--side": Number(side.toFixed(5)) } as CSSProperties} />
                </div>
                <p className="b-note">
                  Both are on one scale. {more ? "Violet is the votes that decided the seat, the bigger number here. The grey box is" : "The violet box is the votes that decided the seat. Grey is"} everyone on the voter list who didn&apos;t vote. These are two separate counts, and nothing here says who anyone would pick.
                </p>
              </>
            )}
          </Step>
        ) : <Step title="Who didn't vote"><p className="b-note">Not shown for this seat. {why}</p></Step>}
      </StoryMotion>
      <p className="b-src">Counted from <a href={results.source.url} target="_blank" rel="noopener noreferrer">{results.source.authority}, {results.source.title}</a>.</p>
    </section>
  );
}
