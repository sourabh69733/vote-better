import assert from "node:assert/strict";
import test from "node:test";

import robots from "../app/robots";

// Reads the rules as a bot does: the group that names it, or else "*", then the longest matching path.
function mayRead(bot: string, path: string) {
  const rules = [robots().rules].flat();
  const names = (rule: (typeof rules)[number]) => [rule.userAgent ?? "*"].flat().map((name) => name.toLowerCase());
  const own = rules.filter((rule) => names(rule).includes(bot.toLowerCase()));
  const group = own.length ? own : rules.filter((rule) => names(rule).includes("*"));
  const longest = (key: "allow" | "disallow") => Math.max(-1, ...group.flatMap((rule) => [rule[key] ?? []].flat()).filter((start) => path.startsWith(start)).map((start) => start.length));
  return longest("allow") >= longest("disallow");
}

const BOTS = ["facebookexternalhit", "WhatsApp", "Twitterbot", "LinkedInBot", "TelegramBot", "Slackbot-LinkExpanding", "Slack-ImgProxy", "Discordbot"];
const SHARED = ["/share/seat/lok-sabha-2024/goa/north-goa", "/share/image/post/1/seat/lok-sabha-2024/goa/north-goa"];

test("link preview bots can read share pages and their images, and other bots cannot", () => {
  for (const path of SHARED) {
    for (const bot of BOTS) assert.ok(mayRead(bot, path), `${bot} ${path}`);
    for (const bot of ["Googlebot", "bingbot", "GPTBot", "meta-externalagent"]) assert.ok(!mayRead(bot, path), `${bot} ${path}`);
  }
});

test("every other block holds for the preview bots too, and public pages stay open to all", () => {
  for (const bot of [...BOTS, "Googlebot"]) {
    for (const path of ["/research/pin", "/mockups/graph", "/my-area?pin=1"]) assert.ok(!mayRead(bot, path), `${bot} ${path}`);
    for (const path of ["/", "/seats/goa/north-goa", "/seats/goa/north-goa/opengraph-image"]) assert.ok(mayRead(bot, path), `${bot} ${path}`);
  }
});
