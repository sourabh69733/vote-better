// Draws share images and link previews and reports any that fail, or whose content touches the progress bars, the
// footer, the side margins or the areas Instagram covers.
//
//   npm run share-images -- seat/goa-assembly-2022     every deck whose address starts with this
//   npm run share-images -- all 1/8                    everything, one eighth of it, to run eight at once
//   npm run share-images -- quiz/ out=/some/folder     also saves the images
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

import { loadNominations, nominationElectionIds } from "@/lib/nominations";
import { loadResults, RESULT_ELECTIONS, statesOf } from "@/lib/results";
import { FORMATS, resolveDeck, type Format } from "@/lib/share/decks";
import { previewResponse } from "@/lib/share/preview-image";
import { electionPreview, seatPreview, type Preview } from "@/lib/share/previews";
import { C, FrameImage, loadFonts, PAD } from "@/lib/share/render";
import { elections } from "@/records/elections";

const args = process.argv.slice(2);
const [part, parts] = (args.find((arg) => /^\d+\/\d+$/.test(arg)) ?? "1/1").split("/").map(Number);
const out = args.find((arg) => arg.startsWith("out="))?.slice(4);
const wanted = args.find((arg) => !/^\d+\/\d+$/.test(arg) && !arg.startsWith("out=")) ?? "all";

const keys = new Set(["mp-role", "first-time-voter", ...elections.map((election) => `upcoming/${election.id}`)]);
const previews = new Map<string, () => Preview | null>([["preview/site", () => null], ...elections.map((election) => [`preview/${election.id}`, () => electionPreview(election)] as const)]);
for (const id of RESULT_ELECTIONS) {
  const results = loadResults(id);
  if (!results) continue;
  for (const { stateSlug, slug } of results.seats) {
    for (const key of [`seat/${id}/${stateSlug}/${slug}`, `quiz/${id}/${stateSlug}/${slug}`, `reps/${stateSlug}/${slug}`]) keys.add(key);
    previews.set(`preview/${id}/${stateSlug}/${slug}`, () => seatPreview(id, stateSlug, slug));
  }
  for (const { stateSlug } of statesOf(results)) keys.add(`closest/${id}/${stateSlug}`);
}
for (const id of nominationElectionIds()) for (const seat of loadNominations(id)?.seats ?? []) keys.add(`ballot/${id}/${seat.stateSlug}/${seat.slug}`);

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const [paper, ink] = [rgb(C.paper), rgb(C.ink)];

async function pixels(png: Buffer) {
  const { data, info: { width, height, channels } } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  // Whether a block of the image is all one colour.
  const plain = (colour: number[], left: number, top: number, right: number, bottom: number) => {
    for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) for (let c = 0; c < 3; c++) if (Math.abs(data[(y * width + x) * channels + c] - colour[c]) > 8) return false;
    return true;
  };
  return { width, height, plain };
}

async function problems(png: Buffer, pad: { top: number; bottom: number; side: number }, bars: number) {
  const { width: W, height: H, plain } = await pixels(png);
  const found: string[] = [];
  if (!plain(paper, 0, 0, W, pad.top) || !plain(paper, 0, H - pad.bottom + 2, W, H)) found.push("outside the top or bottom margin");
  if (!plain(paper, 0, 0, pad.side - 1, H) || !plain(paper, W - pad.side + 1, 0, W, H)) found.push("outside the side margins");
  if (!plain(paper, 0, pad.top + bars + 2, W, pad.top + bars + 12)) found.push("touches the progress bars");
  let line = H - pad.bottom - 1;
  while (line > H / 2 && !plain(ink, pad.side, line, W - pad.side, line + 1)) line--;
  if (line <= H / 2 || !plain(paper, 0, line - 18, W, line - 6)) found.push("touches the footer");
  return found;
}

const jobs: { name: string; draw: () => Promise<Buffer>; check: (png: Buffer) => Promise<string[]> }[] = [];
for (const key of keys) {
  if (wanted !== "all" && !key.startsWith(wanted)) continue;
  const deck = resolveDeck(key.split("/"));
  deck?.scenes.forEach((_, index) => {
    for (const format of Object.keys(FORMATS) as Format[]) {
      jobs.push({
        name: `${key} ${format} ${index + 1}`, check: (png) => problems(png, PAD[format], 14),
        draw: async () => Buffer.from(await new ImageResponse(<FrameImage deck={deck} index={index} format={format} />, { ...FORMATS[format], fonts: await loadFonts() }).arrayBuffer()),
      });
    }
  });
}
for (const [name, build] of previews) {
  if (wanted !== "all" && !name.startsWith(wanted)) continue;
  const preview = build();
  if (!preview && name !== "preview/site") continue;
  jobs.push({
    name, draw: async () => Buffer.from(await (await previewResponse(preview)).arrayBuffer()),
    // Under the header's rule there has to be paper, and below everything too.
    check: async (png) => {
      const { width, height, plain } = await pixels(png);
      let rule = 60;
      while (rule < 200 && !plain(ink, 64, rule, width - 64, rule + 1)) rule++;
      return rule < 200 && plain(paper, 0, rule + 6, width, rule + 14) && plain(paper, 0, height - 30, width, height) && plain(paper, 0, 0, 60, height) && plain(paper, width - 60, 0, width, height) ? [] : ["runs into the header or the margins"];
    },
  });
}

async function run() {
  if (out) mkdirSync(out, { recursive: true });
  let drawn = 0, bad = 0;
  for (const job of jobs.filter((_, index) => index % parts === part - 1)) {
    try {
      const png = await job.draw();
      const found = await job.check(png);
      if (found.length) { bad++; console.log(`${job.name}: ${found.join(", ")}`); }
      if (out) writeFileSync(join(out, `${job.name.replace(/[/ ]/g, "_")}.png`), png);
    } catch (error) { bad++; console.log(`${job.name}: failed, ${error}`); }
    drawn++;
  }
  console.log(`${drawn} images drawn, ${bad} with a problem`);
  process.exitCode = bad ? 1 : 0;
}
run();
