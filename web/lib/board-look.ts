import type { BoardSeat, Lens } from "./seat-board";

// How a tile looks under each lens. Pure and small: the board in the browser uses it.

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Black or white, whichever has the higher contrast on a colour. They tie at a luminance of 0.179.
export const textOn = (hex: string) => (luminance(hex) > 0.179 ? "#111111" : "#ffffff");

// The site's own violet in steps, light to dark, so a scale never reads as a party.
export const STEPS = ["#efe9fd", "#cdbdf6", "#a68bec", "#7d55dd", "#4b269f"];
export const GAP_STEPS = [STEPS[0], STEPS[2], STEPS[4]];

const count = (value: number) => value.toLocaleString("en-IN");

const scaleValue: Record<Exclude<Lens, "won" | "gap">, (seat: BoardSeat) => number | null> = {
  // A smaller margin is a closer seat, so it gets the darker step.
  close: (seat) => (seat.margin === null ? null : -seat.margin),
  turnout: (seat) => seat.turnout,
  count: (seat) => seat.count || null,
};

// Five groups of about the same size, so one extreme seat does not wash out the rest. Equal values share a step.
export function scaleSteps(seats: readonly BoardSeat[], lens: Exclude<Lens, "won" | "gap">): Map<string, number> {
  const known = seats.flatMap((seat) => { const value = scaleValue[lens](seat); return value === null ? [] : [{ slug: seat.slug, value }]; });
  return new Map(known.map(({ slug, value }) => [slug, Math.min(4, Math.floor((known.filter((other) => other.value < value).length / known.length) * 5))]));
}

export interface TileLook { background: string | null; text: string }

// The colour and the words on a tile. The words always carry the fact, so colour is never the only sign.
// A null background is a gap in the record.
export function tileLook(seat: BoardSeat, lens: Lens, steps: Map<string, number>, colors: Map<string, string>): TileLook {
  if (lens === "won") return seat.winner ? { background: colors.get(seat.party) ?? null, text: seat.party } : { background: null, text: "No result" };
  if (lens === "gap") return seat.gapStep === null ? { background: null, text: "Not known" } : { background: GAP_STEPS[seat.gapStep], text: seat.times ?? "Tie" };
  const step = steps.get(seat.slug);
  if (step === undefined) return { background: null, text: "Not known" };
  return { background: STEPS[step], text: lens === "close" ? count(seat.margin!) : lens === "turnout" ? `${seat.turnout!.toFixed(1)}%` : String(seat.count) };
}
