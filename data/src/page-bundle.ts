import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { brotliCompress, brotliDecompress, constants } from "node:zlib";

import type { BlobStore } from "./blob-store.js";

// Raw pages of one run, kept byte for byte but stored together. A portal that puts fresh tokens and links in
// every page gives each copy its own hash, so storing pages one by one keeps the same 60 KB again and again;
// together they compress to about an eighth. Each part is a tar file, compressed with Brotli, that holds
// index.json and one file per page named by the page's sha256. The index gives each page's address and the
// time it was fetched, and points to the part before it, so the last part's reference leads to the whole run.

interface PageEntry { url: string; fetchedAt: string; sha256: string; file: string }
interface PartIndex { schemaVersion: 1; source: string; part: number; previous: string | null; pages: PageEntry[] }
export interface KeptPage { url: string; fetchedAt: string; sha256: string; body: Buffer }

export interface PageBundle {
  keep(url: string, body: Buffer): Promise<void>;
  // Stores what is left and returns the last part's reference, or null when no page was kept.
  close(): Promise<string | null>;
}

const compress = promisify(brotliCompress);
const decompress = promisify(brotliDecompress);
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

const BLOCK = 512;
const INDEX = "index.json";

function tarEntry(name: string, body: Buffer): Buffer[] {
  const header = Buffer.alloc(BLOCK);
  const octal = (value: number, width: number) => `${value.toString(8).padStart(width - 1, "0")}\0`;
  header.write(name, 0, 100);
  header.write(octal(0o644, 8), 100);
  header.write(octal(0, 8), 108);
  header.write(octal(0, 8), 116);
  header.write(octal(body.length, 12), 124);
  header.write(octal(0, 12), 136);
  // The checksum is taken with its own field filled with spaces.
  header.write("        ", 148);
  header.write("0", 156);
  header.write("ustar\u000000", 257);
  header.write(`${header.reduce((sum, byte) => sum + byte, 0).toString(8).padStart(6, "0")}\0 `, 148);
  return [header, body, Buffer.alloc((BLOCK - (body.length % BLOCK)) % BLOCK)];
}

function readTar(tar: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  for (let at = 0; tar[at]; ) {
    const name = tar.toString("utf8", at, at + 100).replace(/\0.*$/s, "");
    const size = Number.parseInt(tar.toString("ascii", at + 124, at + 135), 8);
    files.set(name, tar.subarray(at + BLOCK, at + BLOCK + size));
    at += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
  }
  return files;
}

// A part is stored every `pagesPerPart` pages, so a run that is killed loses only the last few. If the store
// fails, keep() throws and the pages stay here for the next attempt.
export function bundlePages(blobs: BlobStore, { source, pagesPerPart = 50, now = () => new Date() }: { source: string; pagesPerPart?: number; now?: () => Date }): PageBundle {
  let waiting: KeptPage[] = [];
  let previous: string | null = null;
  let part = 1;

  async function store() {
    const index: PartIndex = { schemaVersion: 1, source, part, previous, pages: waiting.map(({ body: _body, ...page }) => ({ ...page, file: `${page.sha256}.html` })) };
    const files = new Map(waiting.map((page) => [`${page.sha256}.html`, page.body]));
    const tar = Buffer.concat([
      ...tarEntry(INDEX, Buffer.from(`${JSON.stringify(index, null, 2)}\n`)),
      ...[...files].flatMap(([name, body]) => tarEntry(name, body)),
      Buffer.alloc(2 * BLOCK),
    ]);
    previous = await blobs.put(await compress(tar, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_LGWIN]: constants.BROTLI_MAX_WINDOW_BITS } }));
    waiting = [];
    part++;
  }

  return {
    async keep(url, body) {
      waiting.push({ url, fetchedAt: now().toISOString(), sha256: sha256(body), body });
      if (waiting.length >= pagesPerPart) await store();
    },
    async close() {
      if (waiting.length) await store();
      return previous;
    },
  };
}

// Every page of a run, in the order it was fetched, from its last part's reference. Each page is checked
// against the hash taken when it arrived.
export async function readPages(blobs: BlobStore, last: string): Promise<KeptPage[]> {
  const pages: KeptPage[] = [];
  for (let ref: string | null = last; ref; ) {
    const files = readTar(await decompress(await blobs.get(ref)));
    const index = JSON.parse(files.get(INDEX)!.toString("utf8")) as PartIndex;
    pages.unshift(...index.pages.map(({ file, ...page }) => {
      const body = files.get(file);
      if (!body || sha256(body) !== page.sha256) throw new Error(`page ${page.url} in ${ref} is missing or damaged`);
      return { ...page, body };
    }));
    ref = index.previous;
  }
  return pages;
}
