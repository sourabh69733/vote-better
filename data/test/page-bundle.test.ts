import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { access, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { brotliDecompressSync } from "node:zlib";

import { LocalBlobStore, type BlobStore } from "../src/blob-store.js";
import { syncNominations, type NominationTarget } from "../src/eci-nominations.js";
import { bundlePages, readPages } from "../src/page-bundle.js";

const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const folder = () => mkdtemp(path.join(tmpdir(), "page-bundle-"));

test("a run's pages come back byte for byte, with their address, time and hash, across several parts", async () => {
  const blobs = new LocalBlobStore(await folder());
  let clock = Date.parse("2027-01-20T04:00:00Z");
  const archive = bundlePages(blobs, { source: "test", pagesPerPart: 2, now: () => new Date((clock += 1000)) });
  // Bytes that are not valid text, an empty page, a size that fills a tar block exactly, and one page twice.
  const bodies = [Buffer.from([0xff, 0xfe, 0x00, 0x41]), Buffer.alloc(0), Buffer.alloc(512, "x"), Buffer.from("same"), Buffer.from("same")];
  for (const [index, body] of bodies.entries()) await archive.keep(`https://example.org/?page=${index}`, body);
  const last = (await archive.close())!;
  assert.equal(await archive.close(), last);

  const pages = await readPages(blobs, last);
  assert.deepEqual(pages.map((page) => page.body), bodies);
  assert.deepEqual(pages.map((page) => page.url), bodies.map((_, index) => `https://example.org/?page=${index}`));
  assert.deepEqual(pages.map((page) => page.sha256), bodies.map(sha256));
  assert.deepEqual([pages[0].fetchedAt, pages[4].fetchedAt], ["2027-01-20T04:00:01.000Z", "2027-01-20T04:00:05.000Z"]);
});

test("a part is an ordinary tar file, so the evidence can be opened without this code", async () => {
  const blobs = new LocalBlobStore(await folder());
  const archive = bundlePages(blobs, { source: "test" });
  const body = Buffer.from("<html>नामांकन</html>");
  await archive.keep("https://example.org/a", body);
  await archive.keep("https://example.org/b", body);
  const tar = brotliDecompressSync(await blobs.get((await archive.close())!));
  const name = `${sha256(body)}.html`;
  assert.deepEqual(execFileSync("tar", ["-tf", "-"], { input: tar }).toString().trim().split("\n"), ["index.json", name]);
  assert.deepEqual(execFileSync("tar", ["-xOf", "-", name], { input: tar }), body);
  const index = JSON.parse(execFileSync("tar", ["-xOf", "-", "index.json"], { input: tar }).toString());
  assert.deepEqual([index.source, index.part, index.previous, index.pages.length], ["test", 1, null, 2]);
});

test("pages are not dropped when the store fails; they go into the next part that is written", async () => {
  const real = new LocalBlobStore(await folder());
  let down = true;
  const blobs: BlobStore = { get: (ref) => real.get(ref), put: async (bytes) => { if (down) throw new Error("store is down"); return real.put(bytes); } };
  const archive = bundlePages(blobs, { source: "test", pagesPerPart: 1 });
  await assert.rejects(archive.keep("https://example.org/1", Buffer.from("1")), /store is down/);
  await assert.rejects(archive.close(), /store is down/);
  down = false;
  await archive.keep("https://example.org/2", Buffer.from("2"));
  assert.deepEqual((await readPages(real, (await archive.close())!)).map(({ body }) => body.toString()), ["1", "2"]);
});

test("a run that read nothing has no bundle", async () => {
  assert.equal(await bundlePages(new LocalBlobStore(await folder()), { source: "test" }).close(), null);
});

const target: NominationTarget = { electionId: "test-bye-election", title: "test", electionType: "34-AC-BYE-4-63", contests: [{ election: "34-AC-BYE-4-63", states: ["U07"] }] };
const ZERO = ["All", "Accepted", "Rejected", "Withdrawn", "Contesting"].map((label) => `<p><span>0</span></p>\n<h4>${label}</h4>`).join("");
// A state of `seats` seats where nobody has filed; every seat's page is broken if `broken`.
const portal = (seats: number, broken = false) => (async (input: Parameters<typeof fetch>[0]) => {
  const url = new URL(String(input));
  if (url.pathname.startsWith("/allConstList/")) return new Response(Array.from({ length: seats }, (_, index) => `<option value="${index + 1}">SEAT ${"ABCDEFGHIJ"[Math.floor(index / 10)]}${"ABCDEFGHIJ"[index % 10]}</option>`).join(""));
  if (!url.searchParams.has("constId")) return new Response('<select id="states"><option value="U07">Puducherry</option></select><select id="phase"><option value="1">1</option></select>');
  return new Response(broken ? "maintenance" : `${ZERO} No Data`);
}) as typeof fetch;

test("a run keeps every page it read and names the bundle first in the run log", async () => {
  const blobs = new LocalBlobStore(await folder());
  const directory = await folder();
  const run = await syncNominations(target, { blobs, directory, today: "2027-01-20", request: portal(3), pauseMs: 0 });
  assert.equal(run.outcome, "succeeded");
  // sync_run keeps the first 2,000 characters, and a bad run can name hundreds of seats.
  const ref = run.detail.match(/^raw pages (sha256\/[0-9a-f]{64}); 3 seats/)![1];
  const pages = await readPages(blobs, ref);
  assert.equal(pages.length, 5);
  assert.match(pages[2].url, /constId=1$/);
  assert.equal(JSON.parse(await readFile(path.join(directory, "test-bye-election.json"), "utf8")).seats.length, 3);
});

test("nothing is published when its pages could not be stored", async () => {
  const directory = await folder();
  const blobs: BlobStore = { get: async () => { throw new Error("unused"); }, put: async () => { throw new Error("store is down"); } };
  await assert.rejects(syncNominations(target, { blobs, directory, today: "2027-01-20", request: portal(3), pauseMs: 0 }), /store is down/);
  await assert.rejects(access(path.join(directory, "test-bye-election.json")));
});

test("a failed run still keeps the pages that show why, and says where", async () => {
  const blobs = new LocalBlobStore(await folder());
  const error: Error = await syncNominations(target, { blobs, directory: await folder(), today: "2027-01-20", request: portal(1, true), pauseMs: 0 }).then(() => assert.fail("should fail"), (reason) => reason);
  assert.match(error.message, /no seat could be read/);
  const pages = await readPages(blobs, error.message.match(/sha256\/[0-9a-f]{64}/)![0]);
  assert.ok(pages.some(({ body }) => body.toString() === "maintenance"));
});
