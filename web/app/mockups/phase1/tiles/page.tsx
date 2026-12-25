import { notFound } from "next/navigation";
import { partyColor } from "@/lib/party-colors";
import { shortParty } from "@/lib/party-names";
import { isResultElection, requireResults, yearOf, type ResultElectionId } from "@/lib/results";
import { boardSeats, hasBoard } from "@/lib/seat-board";
import { countedOn, devOnly, pick, sourceOf } from "../data";
import { num } from "../num";
import { Frame, Picker, SourceLine } from "../parts";
import Tiles, { type Tile } from "./Tiles";

const STATES = ["goa", "manipur", "punjab", "uttarakhand"].map((state) => `${state}-assembly-2022` as ResultElectionId);

export function tilesOf(id: ResultElectionId): Tile[] {
  return boardSeats(requireResults(id), countedOn(id)).map(({ slug, number, name, href, winner, party, partyName, margin, turnout, didNotVote, again }) => (
    { slug, number, name, href, winner, party, partyName, margin, turnout, didNotVote, again, color: partyColor(party), short: shortParty(party, partyName) }
  ));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  devOnly();
  const id = (await pick(searchParams, "state")) ?? STATES[0];
  if (!isResultElection(id) || !STATES.includes(id) || !hasBoard(requireResults(id))) notFound();
  const state = requireResults(id).seats[0].state;
  const seats = tilesOf(id);
  return (
    <Frame at="tiles" kicker={`${state} assembly, ${yearOf(id)}`} title={`${seats.length} seats, one tile each`}>
      <Tiles key={id} seats={seats} year={yearOf(id)} />
      <p className="b-note">This is not a map. Every seat is the same size because every seat elects one MLA, and the places on screen say nothing about where seats are.</p>
      <details className="p1-details">
        <summary>All {seats.length} seats as a table</summary>
        <table className="p1-table">
          <thead><tr><th scope="col">Seat</th><th scope="col">Won by</th><th scope="col">Voted</th></tr></thead>
          <tbody>{seats.map((seat) => (
            <tr key={seat.slug}><th scope="row">{seat.number}. {seat.name}<br />{seat.winner} ({seat.short})</th><td>{seat.margin === null ? "Not known" : num(seat.margin)}</td><td>{seat.turnout === null ? "Not known" : `${seat.turnout.toFixed(1)}%`}</td></tr>
          ))}</tbody>
        </table>
      </details>
      <Picker name="state" label="Another state" value={id} options={STATES.map((item) => ({ value: item, label: `${requireResults(item).seats[0].state}, ${requireResults(item).seats.length} seats` }))} />
      <SourceLine source={sourceOf(id)} />
    </Frame>
  );
}
