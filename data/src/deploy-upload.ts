import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";

import { bucketClient, bucketReason, checkEndpoint, loadDeploySettings } from "./deploy-check.js";
import { ASSEMBLY_ELECTIONS } from "./normalize/eci-assembly-result.js";

// Copies the raw files the hosted sync works with into the bucket: npm --prefix data run deploy:upload
// Only these folders. The rest of data/raw stays on this machine: affidavit scans hold personal data, MyNeta,
// Sansad, MPLADS and map files wait on reuse decisions, and no hosted run reads any of them.
export const HOSTED_FOLDERS = [
  "eci-2024", "eci-2019", "eci-2014", ...Object.values(ASSEMBLY_ELECTIONS).map(({ id }) => id),
  "eci-nominations", "eci-results", "rajasthan-bye-elections",
];

const rawDirectory = fileURLToPath(new URL("../raw/", import.meta.url));

// Saved source files only: their names are their hashes. Anything else in these folders is a working file.
export async function hostedFiles(directory = rawDirectory): Promise<string[]> {
  const lists = await Promise.all(HOSTED_FOLDERS.map(async (folder) => (await readdir(`${directory}/${folder}`, { recursive: true }).catch(() => [])).map((path) => `${folder}/${path}`)));
  return lists.flat().filter((path) => /\/sha256\/[0-9a-f]{64}$/.test(path)).sort();
}

async function main(): Promise<void> {
  const env = loadDeploySettings();
  const missing = ["BLOB_BUCKET", "BLOB_ENDPOINT", "BLOB_ACCESS_KEY_ID", "BLOB_SECRET_ACCESS_KEY"].filter((name) => !env[name]?.trim());
  if (missing.length) throw new Error(`not set: ${missing.join(", ")}`);
  const endpoint = checkEndpoint(env);
  if (!endpoint.ok) throw new Error(endpoint.note);
  const files = await hostedFiles();
  if (!files.length) throw new Error("data/raw has none of these files here; run this on the machine that collected them");
  const Bucket = env.BLOB_BUCKET!.trim();
  const client = bucketClient(env);
  const queue = [...files];
  let sent = 0;
  let bytes = 0;
  const work = async () => {
    for (let Key = queue.shift(); Key; Key = queue.shift()) {
      try {
        await client.send(new HeadObjectCommand({ Bucket, Key }));
      } catch (error) {
        const { name } = error as { name?: string };
        if (name !== "NotFound" && name !== "NoSuchKey") throw new Error(bucketReason(error));
        const Body = await readFile(`${rawDirectory}/${Key}`);
        await client.send(new PutObjectCommand({ Bucket, Key, Body })).catch((failure: unknown) => { throw new Error(bucketReason(failure)); });
        sent += 1;
        bytes += Body.length;
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  client.destroy();
  process.stdout.write(`${files.length} files: ${sent} uploaded (${(bytes / 1e6).toFixed(1)} MB), ${files.length - sent} already there.\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((error: unknown) => {
    process.stderr.write(`Upload stopped: ${error instanceof Error ? error.message : "unknown error"}. Running it again carries on from here.\n`);
    process.exitCode = 1;
  });
}
