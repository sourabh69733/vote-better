import { notFound } from "next/navigation";
import { comparableStates, LEFT_OUT_WHY, NOT_COMPARED } from "@/lib/seat-changes";
import { devOnly, pick, sourceOf } from "../data";
import { Frame, Picker } from "../parts";
import Changed from "./Changed";
import { changedView } from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  devOnly();
  // The state with the most seats, because it is the hardest one to draw.
  const stateSlug = (await pick(searchParams, "state")) ?? "uttar-pradesh";
  const view = changedView(stateSlug);
  if (!view) notFound();
  const { state, seats, changed, key, leftOut } = view;
  const sources = [sourceOf("lok-sabha-2014"), sourceOf("lok-sabha-2019"), sourceOf("lok-sabha-2024")];
  return (
    <Frame at="changed" kicker={`${state}, Lok Sabha 2014, 2019 and 2024`} title="What changed">
      <p className="p1-big"><b>{changed}</b><span>of {seats.length} {seats.length === 1 ? "seat" : "seats"} changed party at least once in three elections. {seats.length - changed} stayed with one party.</span></p>
      <Changed key={stateSlug} flow={view.flow} moves={view.moves} seats={view.lines} names={view.names} colors={view.colors} />
      {key.length > 0 && <p className="b-note">{key.map((item) => `${item.code} is ${item.name}`).join(". ")}.</p>}
      <h2 className="b-h2 p1-gap">What we left out</h2>
      <p className="b-note">A seat is only followed when it is the same seat in all three elections. {Object.values(NOT_COMPARED).map((place) => `${place.state} is not here because ${place.why}`).join(". ")}.</p>
      {leftOut.length > 0 && <p className="b-note">In {state}, {leftOut.join(" and ")} {leftOut.length === 1 ? "is" : "are"} left out because {LEFT_OUT_WHY}.</p>}
      <p className="b-note">Parties are counted under the name printed in each year&apos;s report. When a party split or took a new name, as Shiv Sena and the NCP did, its seats count as changed. Bye-elections in between are not shown.</p>
      <Picker name="state" label="Another state" value={stateSlug} options={comparableStates().map((item) => ({ value: item.stateSlug, label: `${item.state}, ${item.seats} ${item.seats === 1 ? "seat" : "seats"}` }))} />
      <p className="b-src">Sources: {sources[0].authority}, {sources.map((source, index) => <span key={source.url}>{index > 0 && "; "}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></span>)}.</p>
    </Frame>
  );
}
