# Status

Updated: 2027-01-02

Only the manager edits this file. One line per item. Longer detail goes in
its own doc, linked from the item.

## Now
- `main` is at e186808 as of 2027-01-02. New work happens on `phase1`, which has everything in `main`.
- Production readiness: merged into `main` 2026-12-25 (da4188f, [PR #12](https://github.com/sourabh69733/vote-better/pull/12)), CI passed on the PR. Next.js 16.5.3 and `npm audit` at 0, hosted sync skips the undecided Sansad sources, `deploy:check` and `deploy:upload` commands, full export down from 6 minutes to 6 seconds (worker's figure), result checks in the web tests, step by step deploy guide. All 2,570 sitemap pages load on the patched build. Rehearsed on local copies only: nothing has run on real Neon, R2, Vercel or GitHub.
- Phase 1, better ways to show the data: five prototypes done 2026-12-25, now on `main` under `/mockups`, which returns 404 in a production build. Comparison: [phase1-data-views.md](architecture/phase1-data-views.md). It recommends the scrolling story for seat pages, tiles for state pages, 100 people for home, and 3D nowhere. The user picked the story, then the tiles, on 2026-12-25. Both are merged, and so is 100 people for home; the rest is not started.
- Seat story and state tiles for Goa, Manipur, Punjab and Uttarakhand: merged into `main` 2026-12-25 (547cab2, [PR #13](https://github.com/sourabh69733/vote-better/pull/13)), CI passed on the PR. The numbers in all 287 seat stories match the raw result files, and all 2,570 sitemap pages load. Not tried on a real phone, Safari, Firefox or a screen reader. JavaScript per page is 150 to 153 KB (worker's figure), still over the 100 KB limit.
- Share cards in the Ballot look (share images, link previews, story player): merged into `main` 2026-12-26 (fe86a11, [PR #14](https://github.com/sourabh69733/vote-better/pull/14)), CI passed on the PR. The worker drew all 52,003 images and fixed the two that overflowed; the manager redrew 2,145 across all elections with no problem. Seat pages load 146.6 KB of JavaScript and state pages 150.2 KB, about 3 KB less than before. Not tried on a real phone, Safari, Firefox, a screen reader or a real Instagram upload. It also fixes an older bug: the "my area" card named the Rajasthan Assembly for 690 seats in the other five states.
- Home page in the Ballot look: merged into `main` 2026-12-26 (fa7b31c, [PR #15](https://github.com/sourabh69733/vote-better/pull/15)), CI passed on the PR. Pick a state and seat, then see that seat as 100 people; until then it shows the closest seat of the five states (Wabgai, 50 votes) as an example. All 690 seats match the raw result files and their 1,380 links open. The privacy page has one new sentence, because the pick goes in the address and a state's results are fetched from our own site. JavaScript on arrival is 155.7 KB, from 158.3 (worker's figures), over the 100 KB limit. Not tried on a real phone, Safari, Firefox or a screen reader.
- Header and footer in the Ballot look: merged into `main` 2026-12-27 (22956f6, [PR #16](https://github.com/sourabh69733/vote-better/pull/16)), CI passed on the PR. Reviewed: lint, 261 tests and the build pass, and the menu, keyboard, contact link and current section work in Chrome on a production build. 362 bytes less JavaScript per page (worker's figure). The phone menu now opens without JavaScript. Not tried on a real phone, Safari, Firefox or a screen reader.
- Older pages in the Ballot look: merged into `main` 2026-12-27 (8d51633, [PR #17](https://github.com/sourabh69733/vote-better/pull/17)), CI passed on the PR. Every public page now has the Ballot look. Lint, 262 tests and the build pass. The manager compared about 2,700 pages with the build on `main`: the only words lost are the initials beside names, and no figure or link is lost. Bricolage is gone, so most pages load 119 KB of fonts, from 197 (worker's figure). Also fixed: text at 200 percent running off the side, the "Profile sections" bar, and the jump on slow links. Cut: the strip of party colours above each Uttar Pradesh area, and links on the small margin lines, which repeat the list below them. Seen in Chrome only, not on a real phone, Safari, Firefox or a screen reader.
- Data check 2026-12-25: all nine published result files pass (seat counts, vote totals, turnout, rank order, no duplicate addresses). One name in New Delhi 2024 has a hidden character. Data tests: 202 pass, 1 skipped.
- 2027 rehearsal: done 2026-12-16, reviewed and merged into `phase0` (b35d43a). Gate passes after the merge.
- One profile per MP: done 2026-12-16 on `phase0` (b583823 to d5ef703), reviewed, gate passes. Plan: [one-mp-profile.md](architecture/one-mp-profile.md).
- `phase0` merged into `main` 2026-12-17 (7729c91, [PR #1](https://github.com/sourabh69733/vote-better/pull/1)). CI passes on `main`. No site is live yet.
- Data sync: skips and ends green until the Neon and R2 secrets are set. Merged into `main` 2026-12-18 (4b8eb57, [PR #3](https://github.com/sourabh69733/vote-better/pull/3)) and every run on GitHub since then is green. [Issue 2](https://github.com/sourabh69733/vote-better/issues/2), from the earlier failures, is still open.
- 2027 rehearsal gaps: merged into `main` 2026-12-18 (4c31d84, [PR #4](https://github.com/sourabh69733/vote-better/pull/4)), CI passed on the PR. Same-name seats, uncontested seats, DMK and AIADMK colours, link previews. Not tried on a full state run.
- Raw ECI pages stored together, compressed: merged into `main` 2026-12-19 (2e52ab7, [PR #5](https://github.com/sourabh69733/vote-better/pull/5)), CI passed on the PR. Worker measured 13 times less storage on Goa 2022. Not tried on the hosted bucket or a state as large as Uttar Pradesh.
- Party colours: merged into `main` 2026-12-20 (2963744, [PR #6](https://github.com/sourabh69733/vote-better/pull/6)), CI passed on the PR. Only a party's code or full name gets its colour, so splinter parties are grey. RLD and seven others are now coloured by full name too.
- Results for the 2027 round: merged into `main` 2026-12-20 (370e978, [PR #7](https://github.com/sourabh69733/vote-better/pull/7)), CI passed on the PR. Declared results are read from ECI's results site seat by seat, with no live leads. Includes the October 2026 bye-election results; two of the six were checked against ECI's live pages. Rehearsed on Puducherry 2026 (30 of 30 seats, from archived pages). Not tried under counting-day load or on the hosted sync. Counting-day steps are in `data/README.md`.
- Ballot design: merged into `main` 2026-12-22 (ec3e05e, [PR #8](https://github.com/sourabh69733/vote-better/pull/8)), CI passed on the PR. Assembly election and seat pages for Goa, Manipur, Punjab and Uttarakhand, with "who didn't vote" beside each margin; the Board is removed. The user picked Ballot on 2026-12-21. Not tried on a real phone, Safari, Firefox, a screen reader or with JavaScript off in a real browser. Older parts of these pages (last time, date sources, bye-election notices) are not restyled yet. The mockups at `/mockups/refresh` are on `main` but return 404 in a production build.
- Full site review: done 2026-12-22 on a production build of `main`. 21 findings: [site-review-2026-12-22.md](architecture/site-review-2026-12-22.md).
- Site review fixes, items 1 to 7: merged into `main` 2026-12-22 (21c3497, [PR #9](https://github.com/sourabh69733/vote-better/pull/9)), CI passed on the PR. Checked on a production build: story Close button on a phone-size screen, 320 share links, the first quest, and the new wording. Not tried on a real phone, Safari or Firefox.
- Launch basics (site review items 9 to 13, except monitoring): merged into `main` 2026-12-23 (fabe026, [PR #10](https://github.com/sourabh69733/vote-better/pull/10)), CI passed on the PR and on `main`. Contact and privacy pages, MIT licence, main addresses, link previews, preview bots allowed in `robots.txt`, and a Vercel production build stops without a site address. All 2,570 sitemap pages checked on a production build. No real app preview or Vercel deploy tried.
- 2027 candidates in ballot order (step 5 of the Ballot build): merged into `main` 2027-01-02 (e186808, [PR #18](https://github.com/sourabh69733/vote-better/pull/18)), CI passed on the PR. Rows follow ECI's ballot number once its final list is out, and A to Z with no number before that. A missing list is called missing, never empty. Lint, 274 tests and the build pass. The worker checked 26 pages in Chrome at 360 and 1280 px, and at 200 percent text. Not tried on a real phone, Safari, a screen reader or a real 2027 list.
- Counting day on the state pages (step 6 of the Ballot build): built and reviewed 2027-01-02 on `claude/ballot-counting-day` (44a72ee), local only, ready to merge. For Goa, Manipur, Punjab and Uttarakhand, every seat is a key that says it is still being counted until ECI declares it, then shows the winner, party and margin. The manager read the diff, ran lint, 286 tests and the build, all pass, and looked at the worker's pictures of a made-up Goa count. The worker checked Goa and Punjab in Chrome at 360 and 1280 px and at 200 percent text. Not tried with a real count, or on a real phone, Safari or a screen reader. The results file can't tell a postponed poll from a count that has not started, and the page says so.

## Next
- `next dev` rewrites `web/AGENTS.md` since Next.js 16.5.3, so every checkout shows it as changed. Commit the new text once.
- MPLADS works stay on in the hosted sync: the user chose this on 2026-12-25, with MoSPI's reuse terms still unconfirmed. The new figures go public only when the data pull request is merged. The deploy guide says so.
- Ten older components, such as `WealthChart` and `HeadToHead`, are not used by any page (worker's finding).
- The rights guide is not in the site menu, and "Data sources" in the footer opens the same page as "About".
- Punjab's state page is about 12 phone screens long, because the seat list is still below the tiles.
- Left over from the site review fixes: ECI codes such as AAAP still show on older seat pages, search results and share images. About says there is no candidate ranking "yet", which clashes with the no-scores rule. Items 8, 10 and 14 to 21 are not started. Two Shahpura seats in Rajasthan 2023 share one page title.
- GitHub runs the hourly sync only every 3 to 7 hours. On counting day and nomination deadline days, start runs by hand. Whether ECI's site accepts GitHub's servers is not known until the first hosted run.
- Jaipur Form 21E: the Rajasthan site now returns an error page instead of the PDF (worker's finding), so this source runs only when named.
- Kerala's May 2026 `resultsUrl` in `web/records/elections.ts` is reported dead, because ECI took the page down.
- CPI(M)'s old codes, `CPM` (2014) and `CPIM` (2019), still show grey. `CPIM` can't simply be added: in 2014 and Punjab 2022 it means CPI(ML) Red Star.
- Trinamool: both factions are grey while ECI decides who keeps the name. The Supreme Court has given it four months (exact start date not checked). Revisit the colour after the ruling.
- Ballot build steps still open after step 6: ink marks in place of quests (8), Uttar Pradesh and Hindi (10). Steps are in [design-refresh.md](architecture/design-refresh.md). Election and seat pages measured 145 to 149 KB of JavaScript (worker's figure), over the 100 KB limit, as they were before this work.
- When ECI announces the 2027 schedule (Goa, Manipur, Punjab, Uttarakhand; likely January 2027; press expects the first half of the month; no announcement found on 2027-01-02; Goa's chief electoral officer expects the model code in January): follow the switch-on steps in `data/README.md`.
- Phase B go-live once hosting exists. Steps in [deploy.md](operations/deploy.md). Before the site goes live, remove the ADR figures for 12 Jaipur candidates in `web/records/jaipur-disclosures.ts`, or have ADR's written yes. The user chose on 2026-12-17 to keep them in the repo until then, after being told the repo is public.
- Phase D: read affidavit figures for 2024 winners by hand and review them (OCR is not trusted).

## Blocked
- Public release of Sansad work, MPLADS works, PIN search and ADR figures: waits on the reuse decisions below. PIN search and the all-MP Sansad pages are off in production, but the Jaipur profiles show Sansad, MPLADS and MyNeta figures in a production build, and the rights pages show too. The user chose on 2026-12-24 not to hide them for now, so they go public if the site goes live before they are cleared.
- Hosting and go-live: the user said "Not now" on 2026-12-28. Nothing has run on the real services yet.

## Need you
- Merge the counting-day view into `main`? It shows seats won so far by party while other seats are still open, marked as not the final result. Until now the site held that tally back until the count ended, and bye-elections and the largest states still do.
- Go through the new pages on your own phone.
- Try the new share cards on your own phone, and post one as an Instagram story.
- Vercel plan: the free one allows about 70,000 first visits a month and can't be topped up. Pro is $20 a month. Decide before counting day.
- When setting up hosting: let GitHub Actions open pull requests, and protect `main` with the three checks. Both are off now.
- Give a public contact email. Without one, the only way to report a mistake is a public GitHub issue, which needs an account.
- Choose error monitoring and visitor counts, or neither. The privacy page has to change with it.
- Find a fluent Hindi reader to check the draft Hindi before any Hindi page ships.
- Remove the "Guess the margin" quiz from the share section? It asks people to guess a vote count, the idea the user turned down.
- Close public [issue 2](https://github.com/sourabh69733/vote-better/issues/2)? Its cause is fixed.
- Create the Neon, Cloudflare R2 and Vercel accounts and add the GitHub secrets from [deploy.md](operations/deploy.md) (decision 4).
- Decide Digital Sansad reuse (decision 5).
- Has ADR replied about using MyNeta figures? Until then they stay local, apart from the 12 Jaipur records noted under Next.
- Confirm reuse terms for MoSPI eSAKSHI MPLADS data (decision 10) and the boundary maps (decision 8).
- Get a lawyer to review `/rights`, `/constitution` and the new `/privacy` page, affidavit republication (decision 6), and how far the 48 hour pause before polls must go (ballot decks pause now, past-result decks do not).
- Set up the Instagram account, a short web address and advice on posting during polls (decision 7).
- Review the nine transcribed Rajasthan bye-election returns (decision 9).
- Archive three sessions: local_1c5a60e8 (finished), local_797feb56 (Side chat, stale) and local_9369b308 (New session, stale)?

## Sessions
- local_60e1bdf9: vote-better manager (this note), working.
- local_f3e6cfa2: Plan a more creative website design, Ballot steps 1 to 4 merged; site review fixes merged; launch basics merged; seat story and state tiles merged; share cards in the Ballot look merged; home page redesign merged; header and footer merged; older pages merged; 2027 candidates in ballot order merged; counting day on the state pages built and reviewed, idle.
- local_2cd5c43c: Rehearse the 2027 polls on a full state, merged. Sync skip, 2027 gaps and page storage merged; party colours merged; 2027 results merged; production readiness merged, idle.
- local_1c5a60e8: Give each MP one profile page, done.
- local_ee739cef: Data pipeline automation reliability, the main build session behind PR #1, idle since 2026-11-21.
- local_797feb56: Side chat, idle since 2026-11-01, stale.
- local_9369b308: New session, idle since 2026-10-25, stale.
