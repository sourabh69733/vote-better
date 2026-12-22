# Site review, 22 December 2026

Production build of `main` (ec3e05e), run locally. A crawler opened 16,091 pages without a server error before it was
stopped at 75 seconds; about 24,000 more links, mostly compare pages, were not opened. The main pages were looked at by
eye at phone width, and three at laptop width.

## Broken
1. **Story controls are covered on phones on the Ballot seat pages** (Goa, Manipur, Punjab, Uttarakhand). The site header
   hides Close, Pause and the progress bar. `clip-path` on `.ballot` in `web/components/ballot/ballot.css` traps the story
   under the header. Swiping down is written to close it (not tested), but nothing says so. Came in with PR #8.
2. **"Closest fights in this state" is a dead link** on Lok Sabha 2024 share pages in 14 states and territories with
   fewer than three seats with a margin, Goa and Manipur included. `web/app/share/[...deck]/page.tsx:27`.
3. **The first quest can't be done.** It says to use a PIN code, and PIN search is off in production.

## Says something untrue
4. Home says dates come from Election Commission press notes, and `/elections` says every date does. The 2027 term dates
   come from Wikipedia and a newspaper.
5. About says assembly results outside Rajasthan are not covered. Five more states are. `/seats` has the same old text.
6. Home promises "what they did in Parliament", which exists only for the two Jaipur MPs in production.
7. Home shows ECI's code "AAAP" for the Aam Aadmi Party.

## Before going live
8. These show in a production build, though their reuse or legal review is still open: Sansad work, MPLADS works and
   MyNeta figures on the Jaipur profiles, and the rights pages ("Qualified legal review: pending").
9. No contact, corrections or privacy page, and no licence file although the footer says open source and the README says MIT.
10. No error monitoring or visitor counts found in the code.
11. `robots.txt` blocks `/share/`, so apps that obey it can't build a preview for a shared link.
12. No page has a canonical address. Compare and story links repeat the same page under many addresses. About, rights,
    people, area and fact pages lack their own description or preview image.
13. `NEXT_PUBLIC_SITE_URL` must be set, or the sitemap and previews point at localhost.

## Should improve
14. Search does not find Bengaluru, Panjim, Kochi, "modi varanasi" or Hindi text. "jaipr" returns one unrelated seat.
15. No Hindi. The plan wants Hindi and English before the Jaipur launch.
16. Two designs side by side: Ballot on four states' pages, the older look everywhere else.
17. JavaScript is 179 to 186 KB per page compressed, counting every script the page names (limit 100 KB; earlier figures
    of 145 to 149 KB counted differently). The Lok Sabha 2024 page has 6,490 elements and 114 KB of compressed HTML.
18. Grey small text is 3.6 to 3.9 to 1 against its background; WCAG AA asks for 4.5. Text of 10 and 11 px on several pages.
19. `/elections` is 18 phone screens long. `/rights` is 17 and is not in the menu.
20. The Constitution question box gives a wrong match for some questions ("can i record police" answers about protests).
21. Three outside links are dead: two ECI results pages on `/elections` and the Sansad debates page on `/about`.

## Fine
No sideways scroll at 360 px on the 14 pages measured. Every page crawled has a title and one main heading. No unnamed
buttons or skipped heading levels on those 14. The not-found page has a search box.

## Not checked
Real phones, Safari, Firefox, screen readers, JavaScript off, slow networks, load, the actual share to Instagram or reel
export. Thirteen Rajasthan election office links could not be opened by the checking script because of the site's old
security setup, so they are unknown.
