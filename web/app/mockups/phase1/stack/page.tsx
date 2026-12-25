import { devOnly, goaSeat, goaSeatList, pick } from "../data";
import { num, votes } from "../num";
import { Frame, Picker, SourceLine, VotedAgain } from "../parts";
import { tallText } from "./draw";
import { pilesOf } from "./pilesOf";
import Stack from "./Stack";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  devOnly();
  const seat = goaSeat(await pick(searchParams, "seat"));
  const { hundred, people, name } = seat;
  const piles = pilesOf(seat);
  const [first, second] = people;
  const named: Record<string, string> = { winner: `${first.name} (${first.party}), who won`, second: `${second.name} (${second.party}), second`, others: people.length === 3 ? people[2].name : `The other ${people.length - 2} together`, home: "On the voter list, didn't vote" };
  const gap = tallText(hundred.margin);
  return (
    <Frame at="stack" kicker={`Goa assembly seat ${seat.number}, 2022`} title={`${name}, one sheet per vote`}>
      <Stack key={seat.slug} piles={piles}
        label={`Piles of paper, one sheet per vote. ${piles.map((pile) => `${named[pile.key]}: ${tallText(pile.sheets)}`).join(". ")}. The winner's pile is ${gap} taller than the second.`}
        captions={{
          all: "If every vote were a sheet of paper, these would be the piles. Drag to walk around them.",
          front: "Straight on, heights are easiest to compare. The top two are the first two piles.",
          close: `${gap} of paper decided ${name}: the ${votes(hundred.margin)} in violet.`,
        }} />
      <table className="p1-table p1-gap">
        <thead><tr><th scope="col">Pile</th><th scope="col">Sheets</th><th scope="col">Height</th></tr></thead>
        <tbody>{piles.map((pile) => <tr key={pile.key}><th scope="row">{named[pile.key]}</th><td>{num(pile.sheets)}</td><td>{tallText(pile.sheets)}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">Between first and second</th><td>{num(hundred.margin)}</td><td>{gap}</td></tr></tfoot>
      </table>
      <p className="b-note">India votes on machines, so there are no such piles. We took A4 sheets 0.1 mm thick, about what office paper is. The drawing has no perspective: a pile at the back is drawn as big as one at the front.</p>
      <p className="b-note">Voter lists can include people who have died or moved away. NOTA and votes that were not counted ({num(hundred.groups[3].votes)}) have no pile.</p>
      <VotedAgain seat={seat} />
      <Picker name="seat" label="Another Goa seat" value={seat.slug} options={goaSeatList()} />
      <SourceLine source={seat.source} />
    </Frame>
  );
}
