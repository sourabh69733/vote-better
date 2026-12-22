// The public address of the site. Set NEXT_PUBLIC_SITE_URL in production; without it, links in the
// sitemap and robots file point at the local server.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

// What every seat on the site really has. Parliament records exist for a few MPs only, so they are not promised here.
export const DESCRIPTION = "Who won your seat, by how many votes, and everyone who stood. Every fact links to its source.";
