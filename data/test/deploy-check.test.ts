import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";

import { checkBucket, checkDatabase, checkDirect, checkEndpoint, checkSettings, checkSite, line, publishedElections } from "../src/deploy-check.js";
import { HOSTED_FOLDERS, hostedFiles } from "../src/deploy-upload.js";
import { createTestPool, prepareTestDatabase, testDatabaseUrl } from "./db.js";

const pool = createTestPool();
before(async () => { await prepareTestDatabase(pool); });
after(async () => { await pool.end(); });

const SECRET = "s3cr3t-value";
const neon = (host: string, query = "?sslmode=require") => ({ DATABASE_URL: `postgresql://owner:${SECRET}@${host}/neondb${query}` });

test("the database address must be complete, encrypted and not pooled", () => {
  assert.equal(checkDirect(neon("ep-quiet-sun-123.ap-southeast-1.aws.neon.tech")).ok, true);
  assert.match(checkDirect(neon("ep-quiet-sun-123-pooler.ap-southeast-1.aws.neon.tech")).note, /pooled/);
  assert.match(checkDirect(neon("ep-quiet-sun-123.ap-southeast-1.aws.neon.tech", "")).note, /sslmode/);
  for (const DATABASE_URL of [undefined, SECRET, `https://${SECRET}.example/db`, `psql 'postgresql://owner:${SECRET}@host/db'`]) {
    const check = checkDirect({ DATABASE_URL });
    assert.equal(check.ok, false);
    assert.ok(!line(check).includes(SECRET));
  }
});

test("missing or padded settings are named, never shown", () => {
  const env = { DATABASE_URL: SECRET, BLOB_BUCKET: "raw", BLOB_ENDPOINT: "x", BLOB_ACCESS_KEY_ID: "y", BLOB_SECRET_ACCESS_KEY: `${SECRET} `, NEXT_PUBLIC_SITE_URL: "https://example.org" };
  assert.match(checkSettings(env).note, /extra space around: BLOB_SECRET_ACCESS_KEY/);
  assert.match(checkSettings({ ...env, BLOB_BUCKET: "" }).note, /missing: BLOB_BUCKET/);
  assert.ok(!line(checkSettings(env)).includes(SECRET));
});

test("the site address follows the website's own rule", async () => {
  assert.equal((await checkSite({ NEXT_PUBLIC_SITE_URL: "https://example.org" })).ok, true);
  for (const value of [undefined, "http://example.org", "https://example.org/home", "example.org"]) assert.equal((await checkSite({ NEXT_PUBLIC_SITE_URL: value })).ok, false, String(value));
});

test("the endpoint is the account's, without the bucket name", () => {
  assert.equal(checkEndpoint({ BLOB_ENDPOINT: "https://account.r2.cloudflarestorage.com" }).ok, true);
  assert.match(checkEndpoint({ BLOB_ENDPOINT: "https://account.r2.cloudflarestorage.com/vote-better-raw" }).note, /remove the bucket name/);
  assert.equal(checkEndpoint({ BLOB_ENDPOINT: "http://account.example" }).ok, false);
});

test("the database check wants migrations and at least the published candidates", async () => {
  const checks = await checkDatabase(testDatabaseUrl(), [{ id: "no-such-election", candidates: 5 }]);
  const named = (name: string) => checks.find((check) => check.name === name);
  assert.equal(named("Database reachable")?.ok, true);
  assert.equal(named("Database keeps the sync's lock")?.ok, true);
  assert.equal(named("Migrations applied")?.ok, true);
  assert.match(named("Published results present")!.note, /no-such-election has 0 of 5/);
});

test("a refused login says why without the password, the user or the host", async () => {
  const url = new URL(testDatabaseUrl());
  url.username = "no_such_user";
  url.password = SECRET;
  const [check] = await checkDatabase(url.toString(), []);
  assert.deepEqual([check.name, check.ok], ["Database reachable", false]);
  assert.doesNotMatch(line(check), new RegExp(`${SECRET}|no_such_user|${url.hostname}`));
});

test("the published elections are read from the site's own files", async () => {
  const elections = await publishedElections();
  assert.equal(elections.length, 9);
  assert.ok(elections.every(({ candidates }) => candidates > 0));
});

type Command = { constructor: { name: string }; input: { Key: string; Body?: string } };
const bucket = (refuse?: { command: string; name: string }) => {
  const objects = new Map<string, string>();
  const client = {
    async send({ constructor: { name }, input: { Key, Body } }: Command) {
      if (refuse?.command === name) throw Object.assign(new Error(`${SECRET} was refused`), { name: refuse.name });
      if (name === "PutObjectCommand") objects.set(Key, Body!);
      else if (name === "DeleteObjectCommand") objects.delete(Key);
      else if (!objects.has(Key)) throw Object.assign(new Error("missing"), { name: "NotFound" });
      return { Body: { transformToString: async () => objects.get(Key) } };
    },
  };
  return { objects, client: client as unknown as Parameters<typeof checkBucket>[0] };
};

test("the bucket check writes, reads and deletes one object, then looks for the export's files", async () => {
  const good = bucket();
  good.objects.set("eci-2024/blobs/sha256/a", "report");
  assert.ok((await checkBucket(good.client, "raw", ["eci-2024/blobs/sha256/a"])).every(({ ok }) => ok));
  assert.deepEqual([...good.objects.keys()], ["eci-2024/blobs/sha256/a"], "the test object is gone");
  assert.match((await checkBucket(good.client, "raw", ["eci-2024/blobs/sha256/a", "eci-2019/blobs/sha256/b"])).at(-1)!.note, /1 of 2 .* eci-2019$/);
  assert.equal((await checkBucket(good.client, "raw", [])).at(-1)!.ok, false, "an empty list is not a pass");
});

test("a refused bucket step is named in plain words, and an object left behind is reported", async () => {
  const [refused, ...rest] = await checkBucket(bucket({ command: "PutObjectCommand", name: "SignatureDoesNotMatch" }).client, "raw", ["a"]);
  assert.equal(line(refused), "FAIL  Bucket can write: the secret does not match the key ID");
  assert.equal(rest.length, 0);
  const stuck = await checkBucket(bucket({ command: "DeleteObjectCommand", name: "AccessDenied" }).client, "raw", ["a"]);
  assert.match(stuck.find(({ name }) => name === "Bucket can delete")!.note, /deploy-check\/.* is left in the bucket/);
  assert.ok(!stuck.map(line).join().includes(SECRET));
});

test("only the hosted sync's own source files are uploaded", async () => {
  for (const folder of ["eci-affidavits", "affidavits", "myneta-dashboard", "public-profiles", "sansad-biography", "mplads", "maps"]) assert.ok(!HOSTED_FOLDERS.includes(folder), folder);
  const directory = await mkdtemp(join(tmpdir(), "vote-better-upload-"));
  try {
    const hash = "a".repeat(64);
    for (const path of [`eci-2024/blobs/sha256/${hash}`, "eci-2024/notes.txt", `eci-affidavits/sha256/${hash}`]) {
      await mkdir(dirname(join(directory, path)), { recursive: true });
      await writeFile(join(directory, path), "x");
    }
    assert.deepEqual(await hostedFiles(directory), [`eci-2024/blobs/sha256/${hash}`]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
