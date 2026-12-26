type Env = Record<string, string | undefined>;

// The public address of the site, with no slash at the end. Vercel's production build must have one: without
// it the sitemap, main addresses and link previews would all point at a reader's own computer. Any other
// build, such as a local one, CI or a Vercel preview, falls back to the local server.
export function siteAddress(env: Env): string {
  const value = env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  if (env.VERCEL_ENV === "production") {
    const help = "Add it in the Vercel project's environment variables, for example https://example.org. See docs/operations/deploy.md.";
    if (!value) throw new Error(`NEXT_PUBLIC_SITE_URL is not set. ${help}`);
    const url = URL.canParse(value) ? new URL(value) : null;
    if (url?.protocol !== "https:" || url.hostname === "localhost" || url.href !== `${url.origin}/`) {
      throw new Error(`NEXT_PUBLIC_SITE_URL must be the site's public https address with nothing after the domain, not "${value}". ${help}`);
    }
  }
  return (value || "http://localhost:3000").replace(/\/+$/, "");
}

// next.config.ts runs the check above for the whole build. Here the name is written out because Next
// replaces it with its value when it builds the pages.
export const SITE_URL = siteAddress({ NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL });

// An address readers can write to. Optional: with none set, the contact page offers GitHub only.
const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "";
export const CONTACT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;

// A page's main address, for `alternates` in its metadata. The same page also answers with a search, a view or
// a story in its address (?q=, ?a=&b=, ?story=1); this tells search engines which one to keep. Each page gives
// its own: set in the layout, one address would be claimed by every page.
export const mainAddress = (path: string) => ({ canonical: `${SITE_URL}${path}` });

// What every seat on the site really has. Parliament records exist for a few MPs only, so they are not promised here.
export const DESCRIPTION = "Who won your seat, by how many votes, and everyone who stood. Every fact links to its source.";

// The check in the site's mark, on a 24 by 24 box. The header and the share images draw it from here, and app/icon.svg
// has the same line: light on a plain ink square.
export const MARK_CHECK = "M4 12.5l5.5 5.5L20 6.5";
