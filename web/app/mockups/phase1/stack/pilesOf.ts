import type { SeatFacts } from "../data";
import type { Pile } from "./piles";

export function pilesOf({ hundred, people }: SeatFacts): Pile[] {
  const count = (key: string) => hundred.groups.find((group) => group.key === key)!.votes;
  return [
    { key: "winner", label: "Won", sheets: count("winner") }, { key: "second", label: "Second", sheets: count("second") },
    ...(count("others") ? [{ key: "others", label: people.length === 3 ? "Third" : `${people.length - 2} others`, sheets: count("others") }] : []),
    { key: "home", label: "Didn't vote", sheets: count("home"), home: true },
  ];
}
