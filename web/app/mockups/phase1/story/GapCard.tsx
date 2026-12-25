import type { SeatFacts } from "../data";
import { num } from "../num";
import StoryCard from "../StoryCard";
import ScenePicture from "./ScenePicture";
import { scenesOf } from "./scenes";

export const gapLine = ({ name, hundred }: SeatFacts) =>
  `${num(hundred.margin)} ${hundred.margin === 1 ? "vote" : "votes"} decided ${name}. ${num(hundred.electors - hundred.polled)} people on the voter list didn't vote.`;

// The story's last picture as something to send.
export default function GapCard({ seat }: { seat: SeatFacts }) {
  return (
    <StoryCard title={`${num(seat.hundred.margin)} votes decided ${seat.name}`} source={`Goa assembly 2022. Source: ${seat.source.authority}.`}>
      <ScenePicture scene={scenesOf(seat)[4]} at={4} />
      <p className="p1-card-line">The violet {seat.hundred.margin <= seat.hundred.electors - seat.hundred.polled ? "square is the votes that decided it. The rest is" : "part is the votes that decided it. The grey part is"} everyone on the voter list who didn&apos;t vote. Same scale.</p>
    </StoryCard>
  );
}
