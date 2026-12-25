import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";

import { bucketConfig } from "./blob-store.js";
import { ECI_GE2024_REFERENCES } from "./import-eci-2024.js";
import { ECI_HISTORY } from "./import-eci-history.js";
import { migrationFiles } from "./migrate.js";
import { ASSEMBLY_ELECTIONS, assemblyFiles } from "./normalize/eci-assembly-result.js";

// Checks the hosting settings before the first hosted sync: npm --prefix data run deploy:check
// It changes nothing except one small test object in the bucket, which it removes. It prints one line per check
// and never an error's own text, because a driver can put a host, a user name or a key in it.

type Env = Record<string, string | undefined>;
export interface Check { name: string; ok: boolean; note: string }
const pass = (name: string, note = ""): Check => ({ name, ok: true, note });
const fail = (name: string, note: string): Check => ({ name, ok: false, note });

const SETTINGS = ["DATABASE_URL", "BLOB_BUCKET", "BLOB_ENDPOINT", "BLOB_ACCESS_KEY_ID", "BLOB_SECRET_ACCESS_KEY", "NEXT_PUBLIC_SITE_URL"] as const;

export function checkSettings(env: Env): Check {
  const missing = SETTINGS.filter((name) => !env[name]?.trim());
  const padded = SETTINGS.filter((name) => env[name] && env[name] !== env[name]!.trim());
  if (missing.length) return fail("Settings filled in", `missing: ${missing.join(", ")}`);
  return padded.length ? fail("Settings filled in", `extra space around: ${padded.join(", ")}`) : pass("Settings filled in", `${SETTINGS.length} of ${SETTINGS.length}`);
}

// The rule is the website's own, the one that stops a production build.
export async function checkSite(env: Env): Promise<Check> {
  const name = "Site address";
  const { siteAddress } = await import(pathToFileURL(fileURLToPath(new URL("../../web/lib/site.ts", import.meta.url))).href) as { siteAddress: (env: Env) => string };
  try {
    return pass(name, siteAddress({ VERCEL_ENV: "production", NEXT_PUBLIC_SITE_URL: env.NEXT_PUBLIC_SITE_URL }));
  } catch {
    return fail(name, "NEXT_PUBLIC_SITE_URL must be a public https address with nothing after the domain, for example https://example.org");
  }
}

// A pooled connection can hand each statement to a different session, which breaks the lock the sync takes per source.
export function checkDirect(env: Env): Check {
  const name = "Database address is direct";
  const value = env.DATABASE_URL ?? "";
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || !/^postgres(ql)?:$/.test(url.protocol) || !url.hostname || url.pathname.length < 2) return fail(name, "DATABASE_URL is not a postgresql:// address with a host and a database name");
  if (url.hostname.split(".")[0].endsWith("-pooler")) return fail(name, "this is the pooled address; in Neon turn Connection pooling off and copy it again");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!local && !/^(require|verify-ca|verify-full)$/.test(url.searchParams.get("sslmode") ?? "")) return fail(name, "add ?sslmode=require to the end of DATABASE_URL");
  return pass(name);
}

const databaseHelp: Record<string, string> = {
  "28P01": "wrong user name or password", "28000": "the server refused this user", "3D000": "no database with that name",
  ENOTFOUND: "the host name does not exist", ECONNREFUSED: "nothing answers at that address", ETIMEDOUT: "no answer in time",
};
const databaseReason = (error: unknown) => {
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" && /^[A-Z0-9_]{3,40}$/.test(code) ? databaseHelp[code] ?? `error ${code}` : "could not connect; check the address and that the database is awake";
};

export interface ExpectedElection { id: string; candidates: number }

// What the site already shows, from the committed result files: the database must hold at least that.
export async function publishedElections(directory = fileURLToPath(new URL("../../web/records/generated/", import.meta.url))): Promise<ExpectedElection[]> {
  const found: ExpectedElection[] = [];
  for (const file of (await readdir(directory)).filter((name) => name.endsWith(".json")).sort()) {
    const { seats } = JSON.parse(await readFile(`${directory}/${file}`, "utf8")) as { seats?: { candidates: unknown[] }[] };
    if (seats) found.push({ id: file.slice(0, -".json".length), candidates: seats.reduce((sum, seat) => sum + seat.candidates.length, 0) });
  }
  return found;
}

export async function checkDatabase(connectionString: string, expected: readonly ExpectedElection[]): Promise<Check[]> {
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 15_000, max: 2 });
  pool.on("error", () => {});
  try {
    let first: pg.PoolClient;
    let second: pg.PoolClient;
    try { first = await pool.connect(); } catch (error) { return [fail("Database reachable", databaseReason(error))]; }
    try { second = await pool.connect(); } catch (error) { first.release(); return [fail("Database reachable", databaseReason(error))]; }
    const checks: Check[] = [];
    try {
      const { size, major } = (await first.query("SELECT pg_size_pretty(pg_database_size(current_database())) AS size, current_setting('server_version_num')::int / 10000 AS major")).rows[0];
      checks.push(pass("Database reachable", `Postgres ${major}, ${size}`));

      const lock = `deploy-check:${randomUUID()}`;
      const take = async (client: pg.PoolClient) => (await client.query("SELECT pg_try_advisory_lock(hashtext($1)) AS held", [lock])).rows[0].held as boolean;
      const held = await take(first);
      const taken = await take(second);
      const freed = (await first.query("SELECT pg_advisory_unlock(hashtext($1)) AS freed", [lock])).rows[0].freed as boolean;
      if (taken) await second.query("SELECT pg_advisory_unlock(hashtext($1))", [lock]);
      checks.push(held && !taken && freed ? pass("Database keeps the sync's lock") : fail("Database keeps the sync's lock", "this connection goes through a pooler; use the direct address"));

      await first.query("BEGIN READ ONLY");
      const files = await migrationFiles();
      const tables = (await first.query("SELECT to_regclass('schema_migration') IS NOT NULL AND to_regclass('sync_run') IS NOT NULL AND to_regclass('candidacy') IS NOT NULL AS ready")).rows[0].ready as boolean;
      if (!tables) return [...checks, fail("Migrations applied", "tables are missing; restore the database copy first")];
      const applied = new Map((await first.query("SELECT version, content_hash FROM schema_migration")).rows.map((row) => [row.version as string, row.content_hash as string]));
      const wrong = files.filter(({ file, hash }) => applied.get(file) !== hash).map(({ file }) => file);
      checks.push(wrong.length ? fail("Migrations applied", `missing or different: ${wrong.join(", ")}`) : pass("Migrations applied", `${files.length} of ${files.length}`));

      const counts = new Map((await first.query(`
        SELECT election.stable_key AS id, count(candidacy.id)::int AS candidates FROM election
        JOIN contest ON contest.election_id = election.id JOIN candidacy ON candidacy.contest_id = contest.id GROUP BY election.stable_key`)).rows.map((row) => [row.id as string, row.candidates as number]));
      const short = expected.filter(({ id, candidates }) => (counts.get(id) ?? 0) < candidates);
      checks.push(short.length
        ? fail("Published results present", `too few candidates: ${short.map(({ id, candidates }) => `${id} has ${counts.get(id) ?? 0} of ${candidates}`).join("; ")}`)
        : pass("Published results present", `${expected.length} elections, ${expected.reduce((sum, { candidates }) => sum + candidates, 0)} candidates`));
      const runs = (await first.query("SELECT count(DISTINCT registry_id)::int AS sources FROM sync_run WHERE outcome <> 'failed'")).rows[0].sources as number;
      checks.push(runs ? pass("Sync history present", `${runs} sources`) : fail("Sync history present", "none; without it the first sync collects every archive again"));
    } catch (error) {
      checks.push(fail("Database readable", databaseReason(error)));
    } finally {
      await first.query("ROLLBACK").catch(() => {});
      first.release();
      second.release();
    }
    return checks;
  } finally {
    await pool.end();
  }
}

// The saved reports the export opens on every run: without them in the bucket it stops.
const exportFiles: { prefix: string; urls: string[] }[] = [
  { prefix: "eci-2024/blobs/", urls: ECI_GE2024_REFERENCES.map(({ url }) => url) },
  ...([2019, 2014] as const).map((year) => ({ prefix: `eci-${year}/blobs/`, urls: [ECI_HISTORY[year].winners, ECI_HISTORY[year].parties] })),
  ...Object.values(ASSEMBLY_ELECTIONS).map((election) => ({ prefix: `${election.id}/blobs/`, urls: [assemblyFiles(election).partyList] })),
];

export async function exportKeys(connectionString: string): Promise<string[]> {
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 15_000 });
  client.on("error", () => {});
  try {
    await client.connect();
    const rows = (await client.query(`
      SELECT DISTINCT ON (source.url) source.url, snapshot.blob_ref FROM snapshot JOIN source ON source.id = snapshot.source_id
      WHERE source.url = ANY($1) AND snapshot.blob_ref IS NOT NULL ORDER BY source.url, snapshot.captured_at DESC, snapshot.recorded_at DESC`, [exportFiles.flatMap(({ urls }) => urls)])).rows;
    const refs = new Map(rows.map((row) => [row.url as string, row.blob_ref as string]));
    return exportFiles.flatMap(({ prefix, urls }) => urls.flatMap((url) => refs.has(url) ? [`${prefix}${refs.get(url)}`] : []));
  } catch {
    return [];
  } finally {
    await client.end().catch(() => {});
  }
}

const bucketHelp: Record<string, string> = {
  NoSuchBucket: "no bucket with that name", InvalidBucketName: "BLOB_BUCKET is not a valid bucket name", AccessDenied: "the key may not do this; it needs Object Read & Write on this bucket",
  InvalidAccessKeyId: "the access key ID is wrong", SignatureDoesNotMatch: "the secret does not match the key ID", Unauthorized: "the key was refused",
  InvalidArgument: "a setting is malformed; check that the key ID and the secret are not swapped",
  ENOTFOUND: "the endpoint's host name does not exist", ECONNREFUSED: "nothing answers at the endpoint", TimeoutError: "no answer in time",
};
export const bucketReason = (error: unknown) => {
  const { name, code } = error as { name?: unknown; code?: unknown };
  const known = [code, name].find((value) => typeof value === "string" && value in bucketHelp) as string | undefined;
  if (known) return bucketHelp[known];
  const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
  return status === 401 || status === 403 ? bucketHelp.AccessDenied : status ? `the bucket answered HTTP ${status}` : "could not reach the bucket; check the endpoint";
};

export async function checkBucket(client: Pick<S3Client, "send">, bucket: string, keys: readonly string[]): Promise<Check[]> {
  const checks: Check[] = [];
  const Key = `deploy-check/${randomUUID()}.txt`;
  const body = "Written by deploy:check. Safe to delete.";
  let written = false;
  let step = "write";
  try {
    await client.send(new PutObjectCommand({ Bucket: bucket, Key, Body: body }));
    written = true;
    checks.push(pass("Bucket can write"));
    step = "read";
    const read = await (await client.send(new GetObjectCommand({ Bucket: bucket, Key }))).Body!.transformToString();
    checks.push(read === body ? pass("Bucket can read") : fail("Bucket can read", "the test object came back changed"));
  } catch (error) {
    checks.push(fail(`Bucket can ${step}`, bucketReason(error)));
  }
  if (written) {
    try {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key }));
      checks.push(pass("Bucket can delete"));
    } catch (error) {
      checks.push(fail("Bucket can delete", `${bucketReason(error)}; ${Key} is left in the bucket`));
    }
  }
  if (!written) return checks;
  if (!keys.length) return [...checks, fail("Raw files uploaded", "not checked: the list comes from the database")];
  const missing: string[] = [];
  try {
    for (const key of keys) {
      await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key })).catch((error: { name?: string }) => {
        if (error.name !== "NotFound" && error.name !== "NoSuchKey") throw error;
        missing.push(key);
      });
    }
    checks.push(missing.length
      ? fail("Raw files uploaded", `${missing.length} of ${keys.length} reports the export reads are missing, in: ${[...new Set(missing.map((key) => key.split("/")[0]))].join(", ")}`)
      : pass("Raw files uploaded", `all ${keys.length} reports the export reads`));
  } catch (error) {
    checks.push(fail("Raw files uploaded", bucketReason(error)));
  }
  return checks;
}

export function checkEndpoint(env: Env): Check {
  const name = "Bucket endpoint";
  const url = URL.canParse(env.BLOB_ENDPOINT ?? "") ? new URL(env.BLOB_ENDPOINT!) : null;
  if (!url || !/^https?:$/.test(url.protocol)) return fail(name, "BLOB_ENDPOINT is not an https:// address");
  if (url.pathname !== "/" || url.search) return fail(name, "BLOB_ENDPOINT must end at the domain; remove the bucket name after it");
  if (url.protocol === "http:" && !["localhost", "127.0.0.1"].includes(url.hostname)) return fail(name, "BLOB_ENDPOINT must start with https://");
  return pass(name);
}

// Settings carry the names of the GitHub secrets, so one list serves both places.
export const bucketClient = (env: Env) => new S3Client({
  ...bucketConfig(env.BLOB_ENDPOINT!.trim()), maxAttempts: 2,
  credentials: { accessKeyId: env.BLOB_ACCESS_KEY_ID!.trim(), secretAccessKey: env.BLOB_SECRET_ACCESS_KEY!.trim() },
});

// Not in git: every .env file is ignored. Values already in the environment win.
export function loadDeploySettings(): Env {
  const file = fileURLToPath(new URL("../.env.deploy", import.meta.url));
  if (existsSync(file)) process.loadEnvFile(file);
  return process.env;
}

export const line = ({ name, ok, note }: Check) => `${ok ? "pass" : "FAIL"}  ${name}${note ? `: ${note}` : ""}`;

export async function runChecks(env: Env): Promise<Check[]> {
  const direct = checkDirect(env);
  const endpoint = checkEndpoint(env);
  const checks = [checkSettings(env), await checkSite(env), direct];
  const connection = direct.ok || direct.note.includes("pooled") ? env.DATABASE_URL!.trim() : null;
  if (connection) checks.push(...await checkDatabase(connection, await publishedElections()));
  checks.push(endpoint);
  if (endpoint.ok && env.BLOB_BUCKET?.trim() && env.BLOB_ACCESS_KEY_ID?.trim() && env.BLOB_SECRET_ACCESS_KEY?.trim()) {
    const client = bucketClient(env);
    checks.push(...await checkBucket(client, env.BLOB_BUCKET.trim(), connection ? await exportKeys(connection) : []));
    client.destroy();
  }
  return checks;
}

async function main(): Promise<void> {
  const checks = await runChecks(loadDeploySettings());
  for (const check of checks) process.stdout.write(`${line(check)}\n`);
  const failed = checks.filter(({ ok }) => !ok).length;
  process.stdout.write(failed ? `\n${failed} of ${checks.length} checks failed. Fix them in order and run this again.\n` : `\nAll ${checks.length} checks passed.\n`);
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch(() => {
    process.stderr.write("FAIL  The check itself stopped early. Nothing was changed in the database.\n");
    process.exitCode = 1;
  });
}
