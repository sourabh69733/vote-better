import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import { resultsUnchanged } from "../src/export-all.js";
import { publishApproved } from "../src/publish.js";
import { CivicStore } from "../src/store.js";
import { createTestPool, prepareTestDatabase } from "./db.js";

const pool = createTestPool();
const store = new CivicStore(pool);
before(async () => { await prepareTestDatabase(pool); });
after(async () => { await pool.end(); });

const hash = () => `sha256:${createHash("sha256").update(randomUUID()).digest("hex")}`;

async function approvedResult(url: string) {
  const source = await store.saveSource({ authority: "Test election authority", url, documentType: "Result" });
  const snapshot = await store.saveSnapshot(source.id, url, hash(), new Date().toISOString());
  const [observation] = await store.saveObservations(snapshot.id, [{
    locator: "row 1", predicate: "candidate.result", rawValue: "1", normalizedValue: 1, normalizedAt: new Date().toISOString(), normalizerVersion: "test-v1",
  }]);
  const person = await pool.query("INSERT INTO person (stable_key, display_name) VALUES ($1, 'Test Person') RETURNING id", [`test-${randomUUID()}`]);
  await pool.query("INSERT INTO entity_match (observation_id, entity_id, status, reason, reviewer_id) VALUES ($1, $2, 'confirmed', 'Verified', 'reviewer-test')", [observation.id, person.rows[0].id]);
  await store.recordDecision([observation.id], "approved", "reviewer-test", "Checked");
  return observation.id;
}

test("the hosted export skips the results only while every file matches the database", async () => {
  const directory = await mkdtemp(join(tmpdir(), "vote-better-export-"));
  try {
    const url = `https://example.org/${randomUUID()}.xls`;
    const listUrl = `https://example.org/${randomUUID()}-parties.xls`;
    const list = await store.saveSource({ authority: "Test election authority", url: listUrl, documentType: "Parties" });
    const listed = await store.saveSnapshot(list.id, listUrl, hash(), "2026-01-01T00:00:00.000Z");
    const { revisionId } = await publishApproved(pool, url, [await approvedResult(url)]);
    const save = (revision: string | null) => writeFile(join(directory, "x.json"), JSON.stringify({ seats: [], revisionId: revision, source: { url }, references: [{ url: listUrl, contentHash: listed.contentHash }] }));

    assert.equal(await resultsUnchanged(pool, directory), false, "no files yet");
    await save(revisionId);
    assert.equal(await resultsUnchanged(pool, directory), true);
    await save(randomUUID());
    assert.equal(await resultsUnchanged(pool, directory), false, "a newer revision is published");
    await save(revisionId);

    const other = `https://example.org/${randomUUID()}.pdf`;
    await approvedResult(other);
    assert.equal(await resultsUnchanged(pool, directory), true);
    assert.equal(await resultsUnchanged(pool, directory, [other]), false, "an approved result waits to be published");

    await store.saveSnapshot(list.id, listUrl, hash(), "2026-02-01T00:00:00.000Z");
    assert.equal(await resultsUnchanged(pool, directory), false, "a saved report was replaced");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
