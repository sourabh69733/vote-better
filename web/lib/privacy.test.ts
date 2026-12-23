import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

// The privacy page says what the site stores and sends. These are the ways code could make it untrue. If one
// is needed, change app/privacy/page.tsx in the same commit and then this list.
test("the code stores and sends only what the privacy page says", () => {
  const files = ["app", "components", "lib"].flatMap((folder) => readdirSync(folder, { recursive: true }).map((name) => `${folder}/${name}`))
    .filter((name) => /\.tsx?$/.test(name) && !name.endsWith(".test.ts") && !/^app\/(research|mockups)\//.test(name));
  assert.ok(files.length > 100);
  const using = (pattern: RegExp) => files.filter((name) => pattern.test(readFileSync(name, "utf8")));
  assert.deepEqual(using(/localStorage\./), ["lib/quests.ts"]);
  assert.deepEqual(using(/sessionStorage|indexedDB|document\.cookie|next\/headers|sendBeacon|serviceWorker|geolocation|<iframe|<script|next\/script/), []);
  // The share kit fetches its own pictures; nothing else in the browser asks for anything.
  assert.deepEqual(using(/\bfetch\(|XMLHttpRequest|new WebSocket|EventSource/), ["components/share/ShareKit.tsx"]);
});
