import { devOnly, goaSeat, goaSeatList, pick } from "../data";
import { Frame, Picker, SourceLine, VotedAgain } from "../parts";
import Hundred from "./Hundred";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  devOnly();
  const seat = goaSeat(await pick(searchParams, "seat"));
  return (
    <Frame at="hundred" kicker={`Goa assembly seat ${seat.number}, 2022`} title={`If ${seat.name} were 100 people`}>
      <Hundred key={seat.slug} name={seat.name} hundred={seat.hundred} people={seat.people} />
      <p className="b-note">How we round: every group first gets its whole number of people, and the few left over go to the groups with the biggest leftovers, so it always adds up to 100. A group can be off by less than one figure.</p>
      <p className="b-note">Voter lists can include people who have died or moved away.</p>
      <VotedAgain seat={seat} />
      <Picker name="seat" label="Try another Goa seat" value={seat.slug} options={goaSeatList()} />
      <SourceLine source={seat.source} />
    </Frame>
  );
}
