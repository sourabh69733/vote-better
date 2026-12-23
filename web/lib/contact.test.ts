import assert from "node:assert/strict";
import test from "node:test";

import sitemap from "../app/sitemap";
import { issueUrl, mailUrl, reportedPage } from "./contact";
import { SITE_URL } from "./site";

test("only a plain address on this site is carried into a report", () => {
  for (const page of ["/", "/seats/goa/north-goa", "/elections/lok-sabha-2019/goa/north-goa"]) assert.equal(reportedPage(page), page);
  for (const other of [null, "", "seats", "//evil.example", "https://evil.example", "/seats?q=my+name", "/a b", "/<b>", "/a\nb", `/${"a".repeat(300)}`]) assert.equal(reportedPage(other), null, String(other));
});

test("every address in the sitemap can be reported", () => {
  for (const { url } of sitemap()) assert.ok(reportedPage(new URL(url).pathname), url);
});

test("a report opens GitHub's public form with the page filled in and a warning about personal details", () => {
  const url = new URL(issueUrl("/seats/goa/north-goa"));
  assert.equal(url.origin + url.pathname, "https://github.com/sourabh69733/vote-better/issues/new");
  assert.equal(url.searchParams.get("title"), "Mistake on /seats/goa/north-goa");
  assert.ok(url.searchParams.get("body")!.startsWith(`Page: ${SITE_URL}/seats/goa/north-goa\n`));
  assert.match(url.searchParams.get("body")!, /This report is public/);
});

test("there is no email route unless an address is set", () => {
  assert.equal(mailUrl("/seats", null), null);
  assert.equal(mailUrl("/seats", "hello@example.org")!.split("&")[0], "mailto:hello@example.org?subject=Mistake%20on%20%2Fseats");
});
