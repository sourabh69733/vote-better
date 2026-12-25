// Piles of paper, one sheet for each vote, in centimetres, and the small amount of 3D needed to draw them.
// There is no perspective: a far pile is drawn as big as a near one, so equal piles always look equal.

export const SHEETS_PER_CM = 100; // A sheet of 0.1 mm.
export const WIDE = 21, DEEP = 30; // A4.

export interface Pile { key: string; label: string; sheets: number; home?: boolean; color?: string }
export interface Placed extends Pile { x: number; high: number }
export interface Camera { yaw: number; pitch: number; x: number; y: number; z: number; scale: number }
export type View = "all" | "front" | "close";

// The first two stand almost against each other, because they are the two to compare.
export function place(piles: readonly Pile[]): Placed[] {
  let x = 0;
  return piles.map((pile, index) => {
    const placed = { ...pile, x, high: pile.sheets / SHEETS_PER_CM };
    x += WIDE + (index === 0 ? 0.08 : 8);
    return placed;
  });
}

export function project(camera: Camera, wide: number, tall: number, [x, y, z]: readonly [number, number, number]) {
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const across = dx * Math.cos(camera.yaw) - dz * Math.sin(camera.yaw);
  const back = dx * Math.sin(camera.yaw) + dz * Math.cos(camera.yaw);
  return { x: wide / 2 + across * camera.scale, y: tall / 2 - (dy * Math.cos(camera.pitch) + back * Math.sin(camera.pitch)) * camera.scale, back };
}

export function cameraFor(view: View, piles: readonly Placed[], wide: number, tall: number): Camera {
  const right = piles[piles.length - 1].x + WIDE;
  const top = Math.max(...piles.map((pile) => pile.high));
  if (view === "close") {
    const gap = piles[0].high - piles[1].high;
    // Close enough to give each sheet three dots of screen, or the whole gap half the picture if it is a tall one.
    const scale = Math.min(3 * SHEETS_PER_CM, (tall * 0.55) / Math.max(gap, 0.01));
    return { yaw: -0.32, pitch: 0.16, x: WIDE + (wide * 0.08) / scale, y: piles[1].high + gap * 0.3, z: 0, scale };
  }
  const [yaw, pitch] = view === "front" ? [0, 0] : [-0.5, 0.3];
  const spread = right * Math.cos(yaw) + DEEP * Math.abs(Math.sin(yaw));
  const rise = top * Math.cos(pitch) + (DEEP * Math.cos(yaw) + right * Math.abs(Math.sin(yaw))) * Math.sin(pitch);
  return { yaw, pitch, x: right / 2, y: top / 2, z: DEEP / 2, scale: Math.min((wide - 24) / spread, (tall - 96) / rise) };
}

// Between two cameras. The zoom grows by an equal factor each moment, and the target moves with it, so it feels like one push.
export function between(a: Camera, b: Camera, t: number): Camera {
  const scale = a.scale * (b.scale / a.scale) ** t;
  const moved = Math.abs(b.scale / a.scale - 1) < 0.01 ? t : (1 - a.scale / scale) / (1 - a.scale / b.scale);
  const mix = (from: number, to: number, share: number) => from + (to - from) * share;
  return { yaw: mix(a.yaw, b.yaw, t), pitch: mix(a.pitch, b.pitch, t), x: mix(a.x, b.x, moved), y: mix(a.y, b.y, moved), z: mix(a.z, b.z, moved), scale };
}
