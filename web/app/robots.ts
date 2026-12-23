import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Research and mockup pages answer only in development, and /my-area only where the PIN file exists.
const NEVER = ["/research/", "/mockups/", "/my-area"];

// The bots that read a link to show its preview when someone posts it: Facebook (Instagram and Messenger use
// the same one), WhatsApp, X, LinkedIn, Telegram, Slack's page and image bots, and Discord.
const PREVIEW_BOTS = ["facebookexternalhit", "WhatsApp", "Twitterbot", "LinkedInBot", "TelegramBot", "Slackbot-LinkExpanding", "Slack-ImgProxy", "Discordbot"];

// Share pages and their images are drawn on every request and are for posting, not search, so only the preview
// bots may read them. A bot named in a group follows that group alone and ignores "*", so the other blocks are
// repeated in it.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: PREVIEW_BOTS, allow: "/", disallow: NEVER },
      { userAgent: "*", allow: "/", disallow: ["/share/", ...NEVER] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
