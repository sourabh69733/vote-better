import { CONTACT_EMAIL, SITE_URL } from "./site";

// Reports of mistakes. GitHub issues are public and need an account, and the contact page says so.
const NEW_ISSUE = "https://github.com/sourabh69733/vote-better/issues/new";

// The page a reader came from, taken from the address bar, where anyone can put anything. Only a plain path
// on this site is kept: no other site, no search words, nothing long.
export const reportedPage = (value: string | null | undefined) =>
  value && value.length <= 200 && /^\/(?!\/)[\w\-./]*$/.test(value) ? value : null;

const subject = (page: string | null) => (page ? `Mistake on ${page}` : "Mistake on the site");
const body = (page: string | null) => [`Page: ${page ? SITE_URL + page : ""}`, "What is wrong:", "What it should say:", "Official source (link):"].join("\n\n");

export function issueUrl(page: string | null) {
  return `${NEW_ISSUE}?${new URLSearchParams({ title: subject(page), body: `${body(page)}\n\nThis report is public. Please leave out phone numbers, voter ID numbers and other personal details.` })}`;
}

// Mail apps read "+" as a plus sign, so spaces have to be written as %20.
export function mailUrl(page: string | null, email = CONTACT_EMAIL) {
  return email && `mailto:${email}?subject=${encodeURIComponent(subject(page))}&body=${encodeURIComponent(body(page))}`;
}
