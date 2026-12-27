import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import SiteNav from "../components/SiteNav";
import { MARK_CHECK } from "./site";

const links = [{ href: "/seats", label: "Seats" }, { href: "/elections", label: "Elections" }];
const nav = (path: string) => renderToStaticMarkup(createElement(PathnameContext.Provider, { value: path }, createElement(SiteNav, { links })));

test("the menu is a details element with every link in it, so it opens without JavaScript", () => {
  const menu = nav("/").match(/<details>.*<\/details>/)?.[0] ?? "";
  assert.match(menu, /<summary>.*Menu<\/summary>/);
  for (const { href, label } of links) assert.ok(menu.includes(`href="${href}">${label}</a>`), label);
});

test("the current section is marked on its own page and the pages under it, once in the row and once in the menu", () => {
  const marked = (path: string) => [...nav(path).matchAll(/<a[^>]*aria-current="page"[^>]*>([^<]*)/g)].map((match) => match[1]);
  assert.deepEqual(marked("/elections/goa-assembly-2022"), ["Elections", "Elections"]);
  assert.deepEqual(marked("/seats"), ["Seats", "Seats"]);
  assert.deepEqual(marked("/seats-and-more"), []);
  assert.deepEqual(marked("/"), []);
});

test("the tab icon has the same mark as the header and the share images", () => {
  assert.ok(readFileSync("app/icon.svg", "utf8").includes(`d="${MARK_CHECK}"`));
});

test("the parts Next.js loads with every page keep the Ballot title face off the older pages", () => {
  for (const file of ["layout", "not-found", "error"]) assert.doesNotMatch(readFileSync(`app/${file}.tsx`, "utf8"), /components\/(ballot|reading)\//, file);
});
