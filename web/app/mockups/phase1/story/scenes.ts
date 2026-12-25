import type { SeatFacts } from "../data";
import { num } from "../num";

// The story's one picture, scene by scene. It is always the same few rectangles: they are cut, moved and zoomed, and never
// swapped for others. Positions and sizes are shares of the frame, and every size is worked out from the real counts.

// The frame's width over its height. phase1.css gives .p1-scene the same shape.
export const SHAPE = 328 / 300;

export interface Piece { key: string; x: number; y: number; w: number; h: number; tone: "ink" | "home" | "gap"; gone?: boolean; top?: boolean }
export interface Label { x: number; y: number; text: string; right?: boolean; big?: boolean; color?: string; white?: boolean }
// `cut` is set when the bars start above 0, so the picture can show a torn edge there.
export interface Scene { pieces: Piece[]; labels: Label[]; cut?: boolean }

const MOST = 5; // Candidates with a bar of their own. The rest are added together.

export function barsOf({ people, hundred }: SeatFacts) {
  const own = people.length <= MOST + 1 ? people : people.slice(0, MOST);
  const rest = people.slice(own.length);
  const none = hundred.groups.find((group) => group.key === "none")!.votes;
  return [
    ...own.map((person, index) => ({ key: `c${index}`, name: person.name, party: person.party, color: person.color as string | undefined, votes: person.votes })),
    ...(rest.length ? [{ key: "rest", name: `${rest.length} others together`, party: "", color: undefined, votes: rest.reduce((sum, person) => sum + person.votes, 0) }] : []),
    ...(none ? [{ key: "none", name: "NOTA or not counted", party: "", color: undefined, votes: none }] : []),
  ];
}

// The stretch of votes shown when zoomed in on the top two. It starts at 0 when the gap is easy to see without zooming.
export function zoomOf({ hundred }: SeatFacts) {
  const [winner, second] = hundred.groups;
  const from = Math.max(0, Math.floor(second.votes - hundred.margin * 1.6));
  return { from, to: Math.ceil(winner.votes + Math.max(1, hundred.margin * 0.15)) };
}

export function scenesOf(seat: SeatFacts): Scene[] {
  const { hundred } = seat;
  const bars = barsOf(seat);
  const home = hundred.electors - hundred.polled;
  const [winner, second] = hundred.groups;
  const all = hundred.electors;
  const inside = { x: 0, y: 0, w: 0, h: 0 };

  const line = (gap: number, tone: Piece["tone"]) => {
    const fit = 1 - gap;
    let x = 0;
    const pieces: Piece[] = bars.map((bar) => {
      const w = (bar.votes / all) * fit;
      // A hair wider than its share, so no seam shows before the bar is cut.
      const piece = { key: bar.key, x, y: 0.34, w: w + 0.004, h: 0.36, tone: "ink" as const }; x += w;
      return piece;
    });
    pieces.push({ key: "home", x: x + gap, y: 0.34, w: (home / all) * fit, h: 0.36, tone });
    pieces.push({ ...inside, key: "gap", x: (winner.votes / all) * fit, y: 0.34, h: 0.36, tone: "gap", gone: true });
    return pieces;
  };
  const list: Scene = { pieces: line(0, "ink"), labels: [{ x: 0, y: 0.13, text: num(all), big: true }, { x: 0, y: 0.72, text: "Everyone on the voter list" }] };
  const voted: Scene = {
    pieces: line(0.03, "home"),
    labels: [{ x: 0, y: 0.13, text: num(hundred.polled), big: true }, { x: 0, y: 0.72, text: "Voted" }, { x: 1, y: 0.13, text: num(home), big: true, right: true }, { x: 1, y: 0.72, text: "Didn't vote", right: true }],
  };

  // Every group on its own row, on one scale that starts at 0, so any two can be compared.
  const rows = [...bars.map((bar) => ({ ...bar, tone: "ink" as const })), { key: "home", name: "On the list, didn't vote", party: "", color: undefined, votes: home, tone: "home" as const }];
  const most = Math.max(...rows.map((row) => row.votes));
  const pitch = 1 / rows.length;
  const choices: Scene = {
    pieces: [
      ...rows.map((row, index) => ({ key: row.key, x: 0, y: index * pitch + pitch * 0.56, w: row.votes / most, h: pitch * 0.34, tone: row.tone })),
      { key: "gap", x: second.votes / most, y: pitch * 0.56, w: hundred.margin / most, h: pitch * 0.34, tone: "gap", gone: true },
    ],
    labels: rows.flatMap((row, index) => [
      { x: 0, y: index * pitch, text: row.party && row.party.length <= 11 ? `${row.name}, ${row.party}` : row.name, color: row.color },
      { x: 1, y: index * pitch, text: num(row.votes), right: true },
    ]),
  };

  // The same two bars, magnified until the difference fills a good part of the frame.
  const { from, to } = zoomOf(seat);
  const at = (value: number) => Math.min(1.02, Math.max(-0.02, (value - from) / (to - from)));
  const gap: Scene = {
    cut: from > 0,
    pieces: [
      ...rows.map((row, index) => index < 2
        ? { key: row.key, x: at(0), y: index * 0.46 + 0.13, w: at(row.votes) - at(0), h: 0.24, tone: row.tone }
        : { key: row.key, x: at(0), y: 1.05, w: at(row.votes) - at(0), h: 0.1, tone: row.tone, gone: true }),
      { key: "gap", x: at(second.votes), y: 0.13, w: at(winner.votes) - at(second.votes), h: 0.24, tone: "gap" },
    ],
    labels: [
      { x: 0, y: 0.03, text: seat.people[0].name, color: seat.people[0].color }, { x: 1, y: 0.03, text: num(winner.votes), right: true },
      { x: 0, y: 0.49, text: seat.people[1].name, color: seat.people[1].color }, { x: 1, y: 0.49, text: num(second.votes), right: true },
      { x: 0, y: 0.89, text: from ? `starts at ${num(from)}` : "starts at 0" }, { x: 1, y: 0.89, text: num(to), right: true },
      { x: (at(second.votes) + at(winner.votes)) / 2 - 0.02 * num(hundred.margin).length, y: 0.19, text: num(hundred.margin), big: true, white: true },
    ],
  };

  // Two areas on one scale: the bigger one is the whole frame, the smaller one a square inside it.
  const share = Math.min(home, hundred.margin) / Math.max(home, hundred.margin);
  const side = Math.sqrt(share / SHAPE);
  const small = side > 1 ? { x: 0, y: 0, w: share, h: 1 } : { x: 0, y: 1 - share / side, w: side, h: share / side };
  const whole = { x: 0, y: 0, w: 1, h: 1 };
  const homeWins = home >= hundred.margin;
  const field: Scene = {
    pieces: [
      ...bars.map((bar, index) => ({ key: bar.key, x: 0, y: index < 2 ? index * 0.46 + 0.13 : 1.05, w: 0, h: 0.1, tone: "ink" as const, gone: true })),
      { key: "home", ...(homeWins ? whole : small), tone: "home", top: !homeWins }, { key: "gap", ...(homeWins ? small : whole), tone: "gap" },
    ],
    labels: homeWins ? [{ x: 0.03, y: 0.03, text: num(home), big: true }, { x: 0.03, y: 0.19, text: "on the voter list didn't vote" }, { x: small.x + small.w + 0.03, y: 0.91, text: `${num(hundred.margin)} decided the seat` }]
      : [{ x: 0.03, y: 0.03, text: num(hundred.margin), big: true, white: true }, { x: 0.03, y: 0.19, text: "votes decided the seat", white: true }, { x: small.x + small.w + 0.03, y: 0.91, text: `${num(home)} didn't vote`, white: true }],
  };
  return [list, voted, choices, gap, field];
}
