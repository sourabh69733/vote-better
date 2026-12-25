import Link from "next/link";
import { Ballot } from "@/components/ballot/Ballot";
import { tileGroups } from "@/lib/tile-order";
import FlowPicture from "../changed/FlowPicture";
import { changedView } from "../changed/view";
import { devOnly, GOA, goaSeat } from "../data";
import HundredPicture from "../hundred/HundredPicture";
import { pilesOf } from "../stack/pilesOf";
import { StackCanvas } from "../stack/Stack";
import GapCard from "../story/GapCard";
import StoryCard from "../StoryCard";
import { TileFace } from "../tiles/Tiles";
import { tilesOf } from "../tiles/page";

// The five pictures as phone stories, side by side, to judge which one still works with no page around it.
export default function Cards() {
  devOnly();
  const seat = goaSeat(undefined);
  const tiles = tilesOf(GOA);
  const view = changedView("uttar-pradesh")!;
  const goa = `Goa assembly 2022. Source: ${seat.source.authority}.`;
  return (
    <Ballot className="p1">
      <nav className="b-crumbs"><Link href="/mockups/phase1"><span aria-hidden="true">←</span> All five</Link></nav>
      <h1 className="p1-title">As story images</h1>
      <div className="p1-cards">
        <StoryCard title={`If ${seat.name} were 100 people`} source={goa}><HundredPicture hundred={seat.hundred} people={seat.people} step="chose" /></StoryCard>
        <StoryCard title="Goa's 40 seats, closest first" source={`${goa} Number on each tile: votes the seat was won by.`}>
          <div className="p1-tiles" data-card="">
            <ul>{tileGroups(tiles, "close").flatMap((group) => group.slugs).map((slug) => (
              <li key={slug}><span className="p1-tile" aria-pressed={slug === seat.slug ? "true" : undefined}><TileFace seat={tiles.find((tile) => tile.slug === slug)!} view="close" /></span></li>
            ))}</ul>
          </div>
        </StoryCard>
        <StoryCard title={`${view.changed} of ${view.seats.length} Uttar Pradesh seats changed party`} source={`Lok Sabha 2014, 2019, 2024. Source: ${seat.source.authority}.`}><FlowPicture flow={view.flow} names={view.names} colors={view.colors} /></StoryCard>
        <GapCard seat={seat} />
        <StoryCard title={`${seat.name}, one sheet per vote`} source={goa}><StackCanvas piles={pilesOf(seat)} view="all" label="Piles of paper, one sheet per vote" /></StoryCard>
      </div>
    </Ballot>
  );
}
