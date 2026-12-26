// One scene format for every story on the site and every share image. The on-site player
// (components/story/Scene.tsx) and the image renderer (lib/share/render.tsx) both draw these.
// A scene shows one fact; `source` names where it comes from.

export type Scene = { source?: string } & (
  | { kind: "cover"; kicker: string; title: string; subtitle: string }
  | { kind: "person"; kicker: string; name: string; initials: string; party: string | null; color: string; role: string; place: string }
  | { kind: "race"; kicker: string; title: string; rows: { name: string; party: string; color: string; share: number; votes: string; self?: boolean }[]; others?: string }
  | { kind: "big"; kicker: string; value: string; unit: string; line: string; detail?: string; highlight?: boolean }
  // Two counts as two boxes of one shape, on one scale. `side` is the smaller box's share of the bigger one's width and height.
  | { kind: "gap"; kicker: string; margin: string; decided: string; home: string; didNotVote: string; side: number; marginIsMore: boolean; note: string }
  | { kind: "money"; kicker: string; title: string; assets?: string; liabilities?: string; assetShare?: number; cases?: number }
  | { kind: "work"; kicker: string; title: string; questions?: number; debates?: number; topics: { name: string; width: number }[] }
  | { kind: "list"; kicker: string; title: string; note?: string; // The dot in a party's colour sits beside its name: in the detail, or in the label when `dot` says so.
    rows: { label: string; detail: string; value: string; width: number; color: string; dot?: "label" }[] }
  // The candidates on one ballot, in ballot order. Every row has the same fields and the same look: no colours, photos or figures.
  | { kind: "ballot"; kicker: string; title: string; rows: { number: number; name: string; party: string }[] }
  | { kind: "timeline"; kicker: string; title: string; items: { when: string; text: string }[] }
  | { kind: "quiz"; kicker: string; question: string; options: string[]; hint: string }
  | { kind: "points"; kicker: string; title: string; points: { title: string; text: string }[] }
  | { kind: "sources"; title: string; labels: string[] }
  | { kind: "cta"; kicker: string; title: string; text: string }
);

export type SceneKind = Scene["kind"];

export interface Story {
  name: string;
  // Accent colour, usually the party colour of the person the story is about.
  color: string;
  scenes: Scene[];
}

// How wide a line of the condensed title face is, in the type's own size. Rounded up for each kind of letter, so a
// title sized with it stays inside its frame.
const WIDE: readonly (readonly [RegExp, number])[] = [[/[MW%@]/, 0.8], [/[mw]/, 0.74], [/[A-HJ-LN-VX-Z&₹]/, 0.64], [/[Iijlrtf]/, 0.32], [/[ .,:;'’·-]/, 0.28]];
export const textWidth = (text: string) => [...text].reduce((sum, letter) => sum + (WIDE.find(([kind]) => kind.test(letter))?.[1] ?? 0.5), 0);

// The size for a title, so a long one-word seat name such as Thattanchavady stays inside the frame.
// `width` is the room in the same unit as `size`.
export function coverSize(title: string, size: number, width: number) {
  const longest = Math.max(...title.split(/\s+/).map(textWidth), 0.5);
  return Math.min(size, Math.floor((width / longest) * 100) / 100);
}

// The same, for a title that also has to fit a number of lines.
export function titleSize(title: string, size: number, width: number, lines: number) {
  const words = title.split(/\s+/).map(textWidth);
  const rows = (at: number) => {
    let count = 1, line = 0;
    for (const word of words) { const next = line ? line + 0.28 + word : word; if (next * at > width && line) { count += 1; line = word; } else line = next; }
    return count;
  };
  let at = coverSize(title, size, width);
  while (rows(at) > lines && at > size / 4) at *= 0.96;
  return Math.floor(at * 100) / 100;
}
