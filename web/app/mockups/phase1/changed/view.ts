import { partyColor } from "@/lib/party-colors";
import { shortParty } from "@/lib/party-names";
import { movesOf, stateChanges } from "@/lib/seat-changes";
import { flowOf } from "./flow";

// A name that fits beside a column on a phone. A longer one shows the report's own short code, with a key below the picture.
const FITS = 17;

export function changedView(stateSlug: string) {
  const changes = stateChanges(stateSlug);
  if (!changes || !changes.seats.length) return null;
  const names: Record<string, string> = {}, colors: Record<string, string> = {}, key: { code: string; name: string }[] = [];
  for (const { party, partyName } of changes.seats.flatMap((seat) => seat.then)) {
    if (names[party]) continue;
    const short = shortParty(party, partyName);
    names[party] = short.length <= FITS ? short : party;
    colors[party] = partyColor(party);
    if (short.length > FITS) key.push({ code: party, name: partyName });
  }
  const changed = changes.seats.filter((seat) => new Set(seat.then.map((then) => then.party)).size > 1).length;
  return {
    ...changes, names, colors, key, changed, flow: flowOf(changes.seats), moves: movesOf(changes.seats),
    lines: [...changes.seats].sort((a, b) => a.name.localeCompare(b.name)).map((seat) => ({ slug: seat.slug, name: seat.name, number: seat.number, winners: seat.then.map((then) => then.winner) as [string, string, string] })),
  };
}
