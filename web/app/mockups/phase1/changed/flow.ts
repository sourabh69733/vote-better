import type { SeatOverTime } from "@/lib/seat-changes";

// Where every seat's line runs. In each year the seats stand in party groups; the groups keep one order in all
// three years, so a line that stays level is a seat that stayed with its party.

export interface FlowLabel { step: number; party: string; seats: number; y: number }
export interface FlowLine { slug: string; ys: [number, number, number]; parties: [string, string, string] }
export interface Flow { height: number; pitch: number; labels: FlowLabel[]; lines: FlowLine[] }

const TOP = 34, LABEL = 19;

export function flowOf(seats: readonly SeatOverTime[]): Flow {
  const pitch = seats.length > 50 ? 5 : seats.length > 30 ? 8 : seats.length > 12 ? 12 : 18;
  const total = new Map<string, number>();
  for (const seat of seats) for (const then of seat.then) total.set(then.party, (total.get(then.party) ?? 0) + 1);
  const order = [...total].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([party]) => party);
  const place = (party: string) => order.indexOf(party);
  const labels: FlowLabel[] = [];
  const ys = new Map(seats.map((seat) => [seat.slug, [0, 0, 0] as [number, number, number]]));
  let height = 0;
  for (const step of [0, 1, 2] as const) {
    // Inside a group, seats that go to or came from the same party stand together, so lines cross less.
    const by = step === 1 ? [1, 0, 2] : step === 0 ? [0, 1, 2] : [2, 1, 0];
    const sorted = [...seats].sort((a, b) => by.map((at) => place(a.then[at].party) - place(b.then[at].party)).find((value) => value !== 0) ?? a.number - b.number);
    let y = TOP, at = "";
    for (const seat of sorted) {
      const { party } = seat.then[step];
      if (party !== at) { y += LABEL; labels.push({ step, party, seats: 0, y: y - 5 }); at = party; }
      labels[labels.length - 1].seats += 1;
      ys.get(seat.slug)![step] = y + pitch / 2;
      y += pitch;
    }
    height = Math.max(height, y + 6);
  }
  return { height, pitch, labels, lines: seats.map((seat) => ({ slug: seat.slug, ys: ys.get(seat.slug)!, parties: seat.then.map((then) => then.party) as [string, string, string] })) };
}
