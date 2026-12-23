import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import type { Metadata } from "next";

import sitemap from "../app/sitemap";
import { jaipurPublication } from "./publication";
import { rightsPaths } from "./protest-guide";
import { candidateHref, requireResults } from "./results";
import { SITE_URL } from "./site";
import { listPersonSlugs } from "./verified-profile";

// The profile page uses local Sansad files when they exist. Hide them, so these tests check the public page.
process.env.VOTE_BETTER_MP_EXPORT = "/nonexistent/hidden.json";

type Page = { metadata?: Metadata; generateMetadata?: (props: { params: Promise<Record<string, string>> }) => Promise<Metadata> };
const load = async (route: string, params: Record<string, string> = {}): Promise<Metadata> => {
  const page = await import(`../app/${route}page`) as Page;
  return page.metadata ?? await page.generateMetadata!({ params: Promise.resolve(params) });
};
const seat = { state: "goa", seat: "north-goa" };

// One page of every type a search engine may keep, with the address it should be kept under.
const PAGES: [address: string, route: string, params?: Record<string, string>][] = [
  ["/", ""],
  ...["about", "constitution", "contact", "elections", "how-it-works", "privacy", "quests", "rights", "seats"].map((name): [string, string] => [`/${name}`, `${name}/`]),
  ...rightsPaths.map(({ id }): [string, string, Record<string, string>] => [`/rights/${id}`, "rights/[situation]/", { situation: id }]),
  ["/areas/jaipur-lok-sabha", "areas/[areaId]/", { areaId: "jaipur-lok-sabha" }],
  ["/areas/jaipur-lok-sabha/relationships", "areas/[areaId]/relationships/", { areaId: "jaipur-lok-sabha" }],
  [`/facts/${jaipurPublication.facts[0].id}`, "facts/[factId]/", { factId: jaipurPublication.facts[0].id }],
  ["/people/manju-sharma", "people/[slug]/", { slug: "manju-sharma" }],
  ["/seats/goa/north-goa", "seats/[state]/[seat]/", seat],
  ["/seats/goa/north-goa/compare", "seats/[state]/[seat]/compare/", seat],
  ["/elections/lok-sabha-2024", "elections/[id]/", { id: "lok-sabha-2024" }],
  ["/elections/lok-sabha-2019/goa/north-goa", "elections/[id]/[state]/[seat]/", { id: "lok-sabha-2019", ...seat }],
  ["/elections/bye-elections-october-2026/puducherry/thattanchavady", "elections/[id]/[state]/[seat]/", { id: "bye-elections-october-2026", state: "puducherry", seat: "thattanchavady" }],
];

test("every type of page gives its own main address, title and description", async () => {
  const titles = new Set<unknown>();
  for (const [address, route, params] of PAGES) {
    const { alternates, title, description, openGraph } = await load(route, params);
    assert.equal(alternates?.canonical, `${SITE_URL}${address}`, address);
    assert.match(String(title), /Vote Better/, address);
    assert.ok(description && description.length > 40, `${address} needs a description`);
    // Setting openGraph on a page drops the shared preview image and site name.
    assert.equal(openGraph, undefined, address);
    titles.add(title);
  }
  assert.equal(titles.size, PAGES.length);
});

test("no indexable page is left without a main address, and the layout never sets one for all", () => {
  const hidden = /^app\/(research|mockups|share|my-area|mps)\//;
  for (const file of readdirSync("app", { recursive: true }).map((name) => `app/${name}`).filter((name) => name.endsWith("/page.tsx") && !hidden.test(name))) {
    assert.match(readFileSync(file, "utf8"), /mainAddress\(/, `${file} needs alternates: mainAddress(...)`);
  }
  assert.doesNotMatch(readFileSync("app/layout.tsx", "utf8"), /mainAddress|canonical/);
});

test("a candidate with a hand-checked profile has it as the main address, and everyone else keeps their own", async () => {
  const route = "seats/[state]/[seat]/[candidate]/";
  const jaipur = requireResults("lok-sabha-2024").seats.find((item) => item.stateSlug === "rajasthan" && item.slug === "jaipur")!;
  const of = async (candidate: string) => (await load(route, { state: "rajasthan", seat: "jaipur", candidate })).alternates?.canonical;
  assert.equal(await of(jaipur.candidates[0].slug), `${SITE_URL}/people/manju-sharma`);

  const goa = requireResults("lok-sabha-2024").seats.find((item) => item.stateSlug === "goa")!;
  const { alternates } = await load(route, { state: "goa", seat: goa.slug, candidate: goa.candidates[0].slug });
  assert.equal(alternates?.canonical, `${SITE_URL}${candidateHref(goa, goa.candidates[0])}`);

  // Every address pointed to is a page that exists.
  for (const candidate of jaipur.candidates) {
    const slug = (await of(candidate.slug))!.toString().match(/\/people\/(.+)$/)?.[1];
    if (slug) assert.ok(listPersonSlugs().includes(slug), slug);
  }
});

test("the sitemap lists main addresses only", async () => {
  const listed = new Set(sitemap().map((entry) => entry.url));
  for (const url of listed) assert.doesNotMatch(url, /[?#]/);
  for (const address of ["/", "/about", "/seats", "/people/manju-sharma", "/seats/goa/north-goa"]) assert.ok(listed.has(`${SITE_URL}${address}`), address);
});
