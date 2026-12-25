import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { indianDay } from "./contracts.js";
import type { CalendarElection } from "./elections/link.js";
import { loadCalendar } from "./export-elections.js";
import { migrate } from "./migrate.js";
import { registry, validateRegistry, type RunResult, type SourceDefinition } from "./registry.js";
import { CivicStore } from "./store.js";

export interface LastRun { registryId: string; finishedAt: string; outcome: RunResult["outcome"] }

// What the run log says about one source. A run "completed" when it succeeded or was partial;
// consecutiveFailures counts failed runs since the last completed one.
export interface RunHistory { last?: LastRun; lastCompleted?: string; consecutiveFailures: number }

// What the runner reports for one source. "skipped" means nothing ran and nothing was logged.
export type RunOutcome = (RunResult & { timedOut?: boolean }) | { outcome: "skipped"; detail: string };

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
export const DEFAULT_TIMEOUT_MINUTES = 90;
export const MAX_BACKOFF_MS = 7 * DAY_MS;

export async function lastRuns(pool: pg.Pool): Promise<Map<string, RunHistory>> {
  const result = await pool.query(`
    WITH completed AS (
      SELECT registry_id, max(finished_at) AS at FROM sync_run WHERE outcome <> 'failed' GROUP BY registry_id
    )
    SELECT DISTINCT ON (run.registry_id) run.registry_id, run.finished_at, run.outcome, completed.at AS last_completed,
      (SELECT count(*) FROM sync_run failed
        WHERE failed.registry_id = run.registry_id AND failed.outcome = 'failed'
          AND failed.finished_at > coalesce(completed.at, '-infinity'::timestamptz)) AS consecutive_failures
    FROM sync_run run LEFT JOIN completed USING (registry_id)
    ORDER BY run.registry_id, run.finished_at DESC
  `);
  return new Map(result.rows.map((row) => [row.registry_id, {
    last: { registryId: row.registry_id, finishedAt: (row.finished_at as Date).toISOString(), outcome: row.outcome },
    ...(row.last_completed ? { lastCompleted: (row.last_completed as Date).toISOString() } : {}),
    consecutiveFailures: Number(row.consecutive_failures),
  }]));
}

// After n failures in a row, wait 1h, 2h, 4h, ... (at most a week) before trying again.
export function backoffMs(consecutiveFailures: number): number {
  if (consecutiveFailures < 1) return 0;
  return Math.min(2 ** (consecutiveFailures - 1) * HOUR_MS, MAX_BACKOFF_MS);
}

// Elections between their announcement and their last poll day (India time), when candidate lists change.
export function openPollWindows(calendar: readonly CalendarElection[], now = new Date()): Set<string> {
  const today = indianDay(now);
  return new Set(calendar
    .filter((election) => election.announcedOn && election.lastPollOn && election.announcedOn <= today && today <= election.lastPollOn)
    .map((election) => election.id));
}

// The scheduled cloud job puts what it collects in a pull request against a public repository, so it leaves out
// every source whose reuse is still undecided, even when named. Local runs still collect them as drafts.
export function heldInCloud(source: Pick<SourceDefinition, "reuse">, inCloud = process.env.GITHUB_ACTIONS === "true"): boolean {
  return inCloud && source.reuse.status === "under-review";
}

const COUNTING_STARTS = "T08:00:00+05:30";

// Elections whose votes are being counted, from 8 am on counting day, when counting starts everywhere, to the
// end of the second day after (India time). Late seats, recounts and corrections come in over those days.
export function openCountingWindows(calendar: readonly CalendarElection[], now = new Date()): Set<string> {
  return new Set(calendar
    .filter(({ countingOn }) => countingOn && now.getTime() >= Date.parse(`${countingOn}${COUNTING_STARTS}`) && Date.parse(`${indianDay(now)}T00:00:00Z`) <= Date.parse(`${countingOn}T00:00:00Z`) + 2 * DAY_MS)
    .map((election) => election.id));
}

// A source is due when it has never completed, or when its refresh interval has passed since
// the last completed run. Fixed archives (no interval) are due only until they first complete.
// A source tied to an election uses its shorter poll window interval while that window is open.
// A source that reads the count is due only while its counting window is open. It can be
// tried again as soon after a failure as after a good run, because a growing wait would miss most of counting day.
// A source whose recent runs failed waits out its backoff before it is due again.
// A local-only source is never due in the scheduled cloud job (GitHub Actions), which would discard its files.
export function isDue(
  source: Pick<SourceDefinition, "refreshDays" | "pollWindow" | "countingWindow" | "onRequestOnly" | "localOnly">, history: RunHistory | undefined, now = new Date(), openWindows: ReadonlySet<string> = new Set(),
  inCloud = process.env.GITHUB_ACTIONS === "true", counting: ReadonlySet<string> = new Set(),
): boolean {
  if (source.onRequestOnly) return false;
  if (source.localOnly && inCloud) return false;
  if (source.countingWindow) {
    return counting.has(source.countingWindow.electionId)
      && (!history?.last || now.getTime() - Date.parse(history.last.finishedAt) >= source.countingWindow.everyHours * HOUR_MS);
  }
  if (history?.last?.outcome === "failed" && now.getTime() - Date.parse(history.last.finishedAt) < backoffMs(history.consecutiveFailures)) return false;
  if (!history?.lastCompleted) return true;
  const since = now.getTime() - Date.parse(history.lastCompleted);
  if (source.pollWindow && openWindows.has(source.pollWindow.electionId)) return since >= source.pollWindow.everyHours * HOUR_MS;
  if (source.refreshDays === null) return false;
  return since >= source.refreshDays * DAY_MS;
}

// Sources come before anything that depends on them.
export function inDependencyOrder<T extends Pick<SourceDefinition, "id" | "dependsOn">>(sources: readonly T[], all: readonly T[] = sources): T[] {
  const byId = new Map(all.map((source) => [source.id, source]));
  const wanted = new Set(sources.map((source) => source.id));
  const ordered: T[] = [];
  const visiting = new Set<string>();
  const visit = (source: T) => {
    if (ordered.includes(source)) return;
    if (visiting.has(source.id)) throw new Error(`dependency cycle at ${source.id}`);
    visiting.add(source.id);
    for (const id of source.dependsOn ?? []) if (wanted.has(id)) visit(byId.get(id)!);
    visiting.delete(source.id);
    ordered.push(source);
  };
  for (const source of sources) visit(source);
  return ordered;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Runs one source under a per-source lock and a deadline, then logs the run.
// The lock is held on a dedicated connection until the source's own promise settles, so an
// overlapping sync skips the source instead of running it twice. A run that passes its deadline
// is logged as failed and the runner moves on; its work may still be finishing in the background.
// Reading a big election can take an hour without touching the database, and a hosted one goes to sleep after a
// few idle minutes. A small query each minute keeps it, and the lock, awake; if the connection drops anyway, the
// run carries on and is logged over a new one.
export async function runSource(
  pool: pg.Pool, source: SourceDefinition, log: (message: string) => void = () => {}, options: { timeoutMs?: number; heartbeatMs?: number } = {},
): Promise<RunOutcome> {
  const timeoutMs = options.timeoutMs ?? (source.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES) * 60_000;
  const lock = await pool.connect();
  let locked = false;
  try {
    locked = (await lock.query("SELECT pg_try_advisory_lock(hashtext($1)) AS locked", [`sync:${source.id}`])).rows[0].locked === true;
  } catch (error) {
    lock.release();
    return { outcome: "skipped", detail: `could not take the run lock: ${message(error)}` };
  }
  if (!locked) {
    lock.release();
    return { outcome: "skipped", detail: "another sync is running this source" };
  }

  let dropped = false;
  const onDrop = () => { if (!dropped) log("the database connection dropped; the run carries on without its lock"); dropped = true; };
  lock.on("error", onDrop);
  const heartbeat = setInterval(() => { if (!dropped) lock.query("SELECT 1").catch(onDrop); }, options.heartbeatMs ?? 60_000);
  const startedAt = new Date();
  const run = source.run({ pool, store: new CivicStore(pool), log })
    .then((result): RunResult & { timedOut?: boolean } => result, (error): RunResult => ({ outcome: "failed", items: 0, detail: message(error) }));
  void run.finally(async () => {
    clearInterval(heartbeat);
    if (!dropped) await lock.query("SELECT pg_advisory_unlock(hashtext($1))", [`sync:${source.id}`]).catch(() => { dropped = true; });
    lock.off("error", onDrop);
    if (dropped) lock.on("error", () => {});
    lock.release(dropped);
  });

  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<RunResult & { timedOut: true }>((done) => {
    timer = setTimeout(() => done({
      outcome: "failed", items: 0, timedOut: true,
      detail: `timed out after ${Math.round(timeoutMs / 60_000)} minutes; the run may still be finishing in the background`,
    }), timeoutMs);
  });
  const result = await Promise.race([run, deadline]).finally(() => clearTimeout(timer));

  try {
    await pool.query(
      `INSERT INTO sync_run (registry_id, started_at, finished_at, outcome, items, detail) VALUES ($1, $2, $3, $4, $5, $6)`,
      [source.id, startedAt.toISOString(), new Date().toISOString(), result.outcome, result.items, result.detail.slice(0, 2000)],
    );
  } catch (error) {
    log(`could not write the run log: ${message(error)}`);
    return { ...result, detail: `${result.detail} (run log not written: ${message(error)})` };
  }
  return result;
}

function table(rows: string[][]): string {
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)));
  return rows.map((row) => row.map((cell, column) => cell.padEnd(widths[column])).join("  ")).join("\n");
}

async function main(args: string[]): Promise<void> {
  validateRegistry();
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://vote_better:local_dev_only@127.0.0.1:55432/vote_better" });
  // An idle connection the server closes is replaced on the next query; without a listener it would end the process.
  pool.on("error", () => {});
  let timedOut = false;
  try {
    await migrate(pool);
    const runs = await lastRuns(pool);
    const calendar = await loadCalendar();
    const windows = openPollWindows(calendar);
    const counting = openCountingWindows(calendar);
    const due = (source: SourceDefinition) => !heldInCloud(source) && isDue(source, runs.get(source.id), new Date(), windows, undefined, counting);
    const dryRun = args.includes("--dry-run");
    const names = args.filter((arg) => !arg.startsWith("--"));

    if (args.includes("--list") || (!names.length && !args.includes("--due"))) {
      process.stdout.write(`${table([
        ["SOURCE", "EVERY", "REUSE", "REVIEW", "LAST RUN", "LAST OK", "FAILS", "DUE"],
        ...registry.map((source) => {
          const run = runs.get(source.id);
          return [source.id, `${source.refreshDays === null ? "archive" : `${source.refreshDays}d`}${source.pollWindow ? (windows.has(source.pollWindow.electionId) ? ` (poll: ${source.pollWindow.everyHours}h)` : " (poll)") : ""}${source.countingWindow ? " (counting)" : ""}`, source.reuse.status, source.review,
            run?.last ? `${run.last.finishedAt.slice(0, 16)} ${run.last.outcome}` : "never", run?.lastCompleted?.slice(0, 10) ?? "-",
            String(run?.consecutiveFailures ?? 0), due(source) ? "yes" : "no"];
        }),
      ])}\n\nRun: npm run sync -- --due   or   npm run sync -- <source-id> ...\n`);
      return;
    }

    const unknown = names.filter((name) => !registry.some((source) => source.id === name));
    if (unknown.length) throw new Error(`unknown source: ${unknown.join(", ")}`);
    // Local-only and on-request sources are never due in the cloud job, so they need no line here.
    const held = registry.filter((source) => heldInCloud(source) && (names.length ? names.includes(source.id) : !source.localOnly && !source.onRequestOnly));
    if (held.length) process.stdout.write(`Skipped, reuse not decided yet: ${held.map((source) => source.id).join(", ")}\n`);
    const selected = (names.length
      ? registry.filter((source) => names.includes(source.id))
      : registry.filter(due)).filter((source) => !held.includes(source));
    const ordered = inDependencyOrder(selected, registry);
    if (!ordered.length) { process.stdout.write("Nothing is due.\n"); return; }

    let failures = 0;
    for (const source of ordered) {
      if (dryRun) { process.stdout.write(`would run ${source.id}\n`); continue; }
      process.stdout.write(`▶ ${source.id} …\n`);
      try {
        const result = await runSource(pool, source, (line) => process.stdout.write(`  ${line}\n`));
        process.stdout.write(`  ${result.outcome}: ${result.detail}\n`);
        if (result.outcome !== "succeeded") failures++;
        if ("timedOut" in result && result.timedOut) timedOut = true;
      } catch (error) {
        failures++;
        process.stdout.write(`  failed: ${message(error)}\n`);
      }
    }
    if (failures) process.exitCode = 1;
  } finally {
    // A timed-out run still holds a connection; do not wait on it forever.
    let giveUp: NodeJS.Timeout | undefined;
    await Promise.race([pool.end(), new Promise((done) => { giveUp = setTimeout(done, timedOut ? 5_000 : 60_000); })]);
    clearTimeout(giveUp);
    if (timedOut) process.exit(process.exitCode ?? 1);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
