import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { exportElections } from "./export-elections.js";
import { exportJaipur } from "./export-jaipur.js";
import { exportLokSabha2024 } from "./export-lok-sabha-2024.js";
import { exportSyncStatus } from "./export-sync-status.js";
import { BYE_ELECTION_TRANSCRIPTIONS } from "./import-rajasthan-bye-elections.js";
import { migrate } from "./migrate.js";
import type { Transcriptions } from "./normalize/rajasthan-form21e-transcription.js";

const generated = fileURLToPath(new URL("../../web/records/generated/", import.meta.url));

// True when the committed result files already hold what the database would give: each file's published revision
// and saved ECI reports are still the latest, and no approved result from these sources waits to be published.
// It does not notice a change to the export code; run the full export after one.
export async function resultsUnchanged(pool: pg.Pool, directory: string, otherSources: readonly string[] = []): Promise<boolean> {
  const files = (await Promise.all((await readdir(directory)).filter((name) => name.endsWith(".json")).map(async (name) =>
    JSON.parse(await readFile(join(directory, name), "utf8")) as { seats?: unknown; revisionId: string; source: { url: string }; references: { url: string; contentHash: string }[] })))
    .filter(({ seats }) => Array.isArray(seats));
  if (!files.length) return false;
  const urls = files.map(({ source }) => source.url);
  const revisions = new Map((await pool.query(`
    SELECT DISTINCT ON (s.url) s.url, af.revision_id FROM approved_fact af JOIN fact_observation fo ON fo.fact_id = af.id
    JOIN observation o ON o.id = fo.observation_id JOIN snapshot s ON s.id = o.snapshot_id
    WHERE s.url = ANY($1) ORDER BY s.url, af.published_at DESC, af.recorded_at DESC, af.id DESC`, [urls])).rows.map((row) => [row.url as string, row.revision_id as string]));
  if (files.some(({ source, revisionId }) => revisions.get(source.url) !== revisionId)) return false;
  const references = files.flatMap((file) => file.references);
  const hashes = new Map((await pool.query(`
    SELECT DISTINCT ON (src.url) src.url, s.content_hash FROM snapshot s JOIN source src ON src.id = s.source_id
    WHERE src.url = ANY($1) ORDER BY src.url, s.captured_at DESC, s.recorded_at DESC`, [references.map(({ url }) => url)])).rows.map((row) => [row.url as string, row.content_hash as string]));
  if (references.some(({ url, contentHash }) => hashes.get(url) !== contentHash)) return false;
  const waiting = await pool.query(`
    SELECT 1 FROM observation o JOIN snapshot s ON s.id = o.snapshot_id
    JOIN LATERAL (
      SELECT r.decision FROM review_observation ro JOIN review_event r ON r.id = ro.review_id
      WHERE ro.observation_id = o.id ORDER BY r.sequence DESC LIMIT 1
    ) rev ON rev.decision = 'approved'
    WHERE s.url = ANY($1) AND o.predicate = 'candidate.result'
      AND NOT EXISTS (SELECT 1 FROM fact_observation fo WHERE fo.observation_id = o.id) LIMIT 1`, [[...urls, ...otherSources]]);
  return !waiting.rowCount;
}

// Rebuilds every file the website reads from the database, in dependency order.
// Sources that write their own file while they sync (MPLADS works, Sansad archives) are not repeated here.
// With onlyChanged, the results are left alone when none has changed. Reading them all is a 43 MB download, and a
// hosted database allows only so much a month: too little for a rebuild after every candidate list.
export async function exportAll(pool: pg.Pool, write = (text: string) => { process.stdout.write(text); }, { onlyChanged = false } = {}): Promise<void> {
  write(`${await exportJaipur(pool)}\n`);
  const { returns, declarations } = JSON.parse(await readFile(BYE_ELECTION_TRANSCRIPTIONS, "utf8")) as Transcriptions;
  if (onlyChanged && await resultsUnchanged(pool, generated, [...returns, ...declarations].map(({ sourceUrl }) => sourceUrl))) {
    write("Election results unchanged since the last export.\n");
  } else {
    write(`${await exportLokSabha2024(pool)}\n`);
    await exportElections(pool, write);
  }
  write(`${await exportSyncStatus(pool)}\n`);
}

async function main(): Promise<void> {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://vote_better:local_dev_only@127.0.0.1:55432/vote_better" });
  try {
    await migrate(pool);
    await exportAll(pool, undefined, { onlyChanged: process.argv.includes("--changed") });
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
