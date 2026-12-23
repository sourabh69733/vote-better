import assert from "node:assert/strict";
import test from "node:test";

import { siteAddress } from "./site";

test("a Vercel production build stops when the site address is missing or is not a public one", () => {
  const build = (NEXT_PUBLIC_SITE_URL?: string) => () => siteAddress({ VERCEL_ENV: "production", NEXT_PUBLIC_SITE_URL });
  for (const missing of [undefined, "", "  "]) assert.throws(build(missing), /NEXT_PUBLIC_SITE_URL is not set.*deploy\.md/);
  for (const wrong of ["example.org", "http://example.org", "https://localhost:3000", "https://example.org/home", "https://example.org/?a=1"]) {
    assert.throws(build(wrong), /must be the site's public https address/, wrong);
  }
  assert.equal(build("https://example.org/")(), "https://example.org");
});

test("local, CI and Vercel preview builds work without a site address", () => {
  for (const env of [{}, { CI: "true" }, { VERCEL_ENV: "preview" }, { NEXT_PUBLIC_SITE_URL: "" }]) assert.equal(siteAddress(env), "http://localhost:3000");
  assert.equal(siteAddress({ NEXT_PUBLIC_SITE_URL: "https://example.org/" }), "https://example.org");
});
