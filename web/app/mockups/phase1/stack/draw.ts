import { DEEP, project, SHEETS_PER_CM, WIDE, type Camera, type Placed } from "./piles";

type Spot = readonly [number, number, number];
const INK = "#161616", SOFT = "#3d3b35", VIOLET = "#4a2bb3";
const EVERY = [1, 10, 50, 100, 500, 1000, 5000];

// How many sheets there are between two lines on a pile's side, at this zoom.
export const sheetsPerLine = (scale: number) => EVERY.find((step) => (step / SHEETS_PER_CM) * scale >= (step === 1 ? 2.6 : 4)) ?? EVERY[EVERY.length - 1];

export function draw(canvas: HTMLCanvasElement, camera: Camera, piles: readonly Placed[], fonts: { head: string; body: string }) {
  const ink = canvas.getContext("2d")!;
  const ratio = Math.min(2, devicePixelRatio || 1);
  const wide = canvas.width / ratio, tall = canvas.height / ratio;
  ink.setTransform(ratio, 0, 0, ratio, 0, 0);
  ink.clearRect(0, 0, wide, tall);
  const spot = (at: Spot) => project(camera, wide, tall, at);
  const shape = (spots: Spot[], fill: string, edge = INK) => {
    ink.beginPath();
    spots.map(spot).forEach((p, index) => (index ? ink.lineTo(p.x, p.y) : ink.moveTo(p.x, p.y)));
    ink.closePath();
    ink.fillStyle = fill; ink.fill();
    ink.strokeStyle = edge; ink.lineWidth = 1.4; ink.stroke();
  };
  const step = sheetsPerLine(camera.scale) / SHEETS_PER_CM;
  const second = piles[1].high;

  // Farthest first. The piles never overlap on the ground, so sorting by their middles is enough.
  const order = [...piles].sort((a, b) => spot([b.x + WIDE / 2, 0, DEEP / 2]).back - spot([a.x + WIDE / 2, 0, DEEP / 2]).back);
  for (const pile of order) {
    const [l, r, h] = [pile.x, pile.x + WIDE, pile.high];
    const side = Math.sin(camera.yaw) < 0 ? r : l;
    const faces: { a: [number, number]; b: [number, number]; fill: string; lit: string }[] = [];
    if (Math.abs(Math.sin(camera.yaw)) > 0.001) faces.push({ a: [side, 0], b: [side, DEEP], fill: pile.home ? "#a39c86" : "#ddd5bd", lit: "#36208a" });
    faces.push({ a: [l, 0], b: [r, 0], fill: pile.home ? "#bdb69f" : "#fffefa", lit: VIOLET });
    const parts: [number, number, boolean][] = pile === piles[0] && h > second ? [[0, second, false], [second, h, true]] : [[0, h, false]];
    for (const { a, b, fill, lit } of faces) {
      for (const [low, high, isLit] of parts) {
        shape([[a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]]], isLit ? lit : fill);
        // Sheet edges, only where they are on screen.
        const at = spot([a[0], 0, a[1]]).y, perCm = Math.cos(camera.pitch) * camera.scale;
        const from = Math.max(low, (at - tall - 400) / perCm), to = Math.min(high, (at + 400) / perCm);
        ink.beginPath();
        for (let y = Math.ceil(from / step + 0.001) * step; y < to - step * 0.2; y += step) {
          const p = spot([a[0], y, a[1]]), q = spot([b[0], y, b[1]]);
          ink.moveTo(p.x, p.y); ink.lineTo(q.x, q.y);
        }
        ink.strokeStyle = isLit ? "rgba(255,255,255,.55)" : "rgba(22,22,22,.22)"; ink.lineWidth = 0.8; ink.stroke();
      }
    }
    if (Math.sin(camera.pitch) > 0.001) shape([[l, h, 0], [r, h, 0], [r, h, DEEP], [l, h, DEEP]], pile === piles[0] && h > second ? "#7a63cf" : pile.home ? "#cfc8b4" : "#fff");
  }

  // Words last, on top. The names fade away in the close-up, where a pile is wider than the picture, and the gap's own label comes in.
  if ("fontStretch" in ink) ink.fontStretch = "condensed";
  const near = Math.max(0, Math.min(1, 2 - camera.scale / (wide / 60)));
  const slab = piles[0].high - second;
  if (near < 1 && slab * camera.scale > 60) {
    const edge = spot([piles[0].x + WIDE, second + slab / 2, 0]);
    const lines = [`${(piles[0].sheets - piles[1].sheets).toLocaleString("en-IN")} sheets`, tallText(piles[0].sheets - piles[1].sheets)];
    ink.globalAlpha = 1 - near; ink.textAlign = "right"; ink.lineJoin = "round"; ink.lineWidth = 7; ink.strokeStyle = VIOLET; ink.fillStyle = "#fff"; ink.font = `800 26px ${fonts.head}`;
    lines.forEach((text, index) => { ink.strokeText(text, edge.x - 14, edge.y + index * 28 - 4); ink.fillText(text, edge.x - 14, edge.y + index * 28 - 4); });
    ink.globalAlpha = 1;
  }
  if (near > 0) {
    ink.globalAlpha = near; ink.textAlign = "center";
    piles.forEach((pile, index) => {
      const foot = spot([pile.x + WIDE / 2, 0, 0]), top = spot([pile.x + WIDE / 2, pile.high, Math.sin(camera.pitch) > 0.001 ? DEEP : 0]);
      ink.lineJoin = "round"; ink.lineWidth = 4; ink.strokeStyle = "#f3efe2";
      const word = (text: string, x: number, y: number, font: string, color: string) => { ink.font = font; ink.strokeText(text, x, y); ink.fillStyle = color; ink.fillText(text, x, y); };
      // The first two stand close, so their labels lean apart.
      word(tallText(pile.sheets), top.x + ([-5, 5][index] ?? 0), top.y - 7, `800 18px ${fonts.head}`, INK);
      // Thin piles get their names on two lines, taking turns.
      word(pile.label, foot.x, foot.y + 17 + (WIDE * camera.scale < 48 && index % 2 ? 16 : 0), `700 13px ${fonts.body}`, SOFT);
    });
    ink.globalAlpha = 1;
  }
}

// A pile's height the way you'd say it.
export function tallText(sheets: number) {
  const mm = sheets / 10;
  return mm < 100 ? `${Number(mm.toFixed(1))} mm` : mm < 1000 ? `${Math.round(mm / 10)} cm` : `${(mm / 1000).toFixed(2)} m`;
}
