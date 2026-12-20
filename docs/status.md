# Status

Updated: 2026-12-21

Only the manager edits this file. One line per item. Longer detail goes in
its own doc, linked from the item.

## Now
- 2027 rehearsal: done 2026-12-16, reviewed and merged into `phase0` (b35d43a). Gate passes after the merge.
- One profile per MP: done 2026-12-16 on `phase0` (b583823 to d5ef703), reviewed, gate passes. Plan: [one-mp-profile.md](architecture/one-mp-profile.md).
- `phase0` merged into `main` 2026-12-17 (7729c91, [PR #1](https://github.com/sourabh69733/vote-better/pull/1)). CI passes on `main`. No site is live yet.
- Data sync: skips and ends green until the Neon and R2 secrets are set. Merged into `main` 2026-12-18 (4b8eb57, [PR #3](https://github.com/sourabh69733/vote-better/pull/3)) and every run on GitHub since then is green. [Issue 2](https://github.com/sourabh69733/vote-better/issues/2), from the earlier failures, is still open.
- 2027 rehearsal gaps: merged into `main` 2026-12-18 (4c31d84, [PR #4](https://github.com/sourabh69733/vote-better/pull/4)), CI passed on the PR. Same-name seats, uncontested seats, DMK and AIADMK colours, link previews. Not tried on a full state run.
- Raw ECI pages stored together, compressed: merged into `main` 2026-12-19 (2e52ab7, [PR #5](https://github.com/sourabh69733/vote-better/pull/5)), CI passed on the PR. Worker measured 13 times less storage on Goa 2022. Not tried on the hosted bucket or a state as large as Uttar Pradesh.
- Party colours: merged into `main` 2026-12-20 (2963744, [PR #6](https://github.com/sourabh69733/vote-better/pull/6)), CI passed on the PR. Only a party's code or full name gets its colour, so splinter parties are grey. RLD and seven others are now coloured by full name too.
- Results for the 2027 round: merged into `main` 2026-12-20 (370e978, [PR #7](https://github.com/sourabh69733/vote-better/pull/7)), CI passed on the PR. Declared results are read from ECI's results site seat by seat, with no live leads. Includes the October 2026 bye-election results; two of the six were checked against ECI's live pages. Rehearsed on Puducherry 2026 (30 of 30 seats, from archived pages). Not tried under counting-day load or on the hosted sync. Counting-day steps are in `data/README.md`.
- Design refresh: the user picked the Board (every seat is a tile) on 2026-12-20. Round one is done and reviewed 2026-12-21 on local branch `claude/design-refresh-c3bec4` (1a36890), not pushed or merged: election and seat pages for Goa, Manipur, Punjab and Uttarakhand, with a picture of how many people didn't vote next to the winning margin. Website lint, tests and build pass. Not tried on a real phone, Safari, Firefox or a screen reader.

## Next
- GitHub runs the hourly sync only every 3.4 to 6.9 hours (10 scheduled runs, 17 to 20 December 2026). On counting day and nomination deadline days, start runs by hand. `docs/operations/deploy.md` still says hourly and needs correcting.
- Kerala's May 2026 `resultsUrl` in `web/records/elections.ts` is reported dead, because ECI took the page down.
- CPI(M)'s old codes, `CPM` (2014) and `CPIM` (2019), still show grey. `CPIM` can't simply be added: in 2014 and Punjab 2022 it means CPI(ML) Red Star.
- Trinamool: both factions are grey while ECI decides who keeps the name. The Supreme Court has given it four months (exact start date not checked). Revisit the colour after the ruling.
- Later Board rounds (2027 candidates, counting-day tiles, home page, share card for a seat, Uttar Pradesh, Hindi) are steps 6 to 12 of `docs/architecture/design-refresh.md` on the design branch. The worker measured 145 to 149 KB of JavaScript on these pages, over the 100 KB limit, as it was before the Board.
- When ECI announces the 2027 schedule (Goa, Manipur, Punjab, Uttarakhand; likely January 2027; not announced as of 2026-12-20; Goa's chief electoral officer expects the model code in January): follow the switch-on steps in `data/README.md`.
- Phase B go-live once hosting exists. Steps in [deploy.md](operations/deploy.md). Before the site goes live, remove the ADR figures for 12 Jaipur candidates in `web/records/jaipur-disclosures.ts`, or have ADR's written yes. The user chose on 2026-12-17 to keep them in the repo until then, after being told the repo is public.
- Phase D: read affidavit figures for 2024 winners by hand and review them (OCR is not trusted).

## Blocked
- Public release of Sansad work, MPLADS works, PIN search and ADR figures: waits on the reuse decisions below. They work locally only.

## Need you
- Merge Board round one into `main`?
- Remove the "Guess the margin" quiz from the share section? It asks people to guess a vote count, the idea the user turned down for the Board.
- Close public [issue 2](https://github.com/sourabh69733/vote-better/issues/2)? Its cause is fixed.
- Create the Neon, Cloudflare R2 and Vercel accounts and add the GitHub secrets from [deploy.md](operations/deploy.md) (decision 4).
- Decide Digital Sansad reuse (decision 5).
- Has ADR replied about using MyNeta figures? Until then they stay local, apart from the 12 Jaipur records noted under Next.
- Confirm reuse terms for MoSPI eSAKSHI MPLADS data (decision 10) and the boundary maps (decision 8).
- Get a lawyer to review `/rights` and `/constitution`, affidavit republication (decision 6), and how far the 48 hour pause before polls must go (ballot decks pause now, past-result decks do not).
- Set up the Instagram account, a short web address and advice on posting during polls (decision 7).
- Review the nine transcribed Rajasthan bye-election returns (decision 9).
- Archive three sessions: local_1c5a60e8 (finished), local_797feb56 (Side chat, stale) and local_9369b308 (New session, stale)?

## Sessions
- local_60e1bdf9: vote-better manager (this note), working.
- local_f3e6cfa2: Plan a more creative website design, Board round one done, idle.
- local_2cd5c43c: Rehearse the 2027 polls on a full state, merged. Sync skip, 2027 gaps and page storage merged; party colours merged; 2027 results merged, idle.
- local_1c5a60e8: Give each MP one profile page, done.
- local_ee739cef: Data pipeline automation reliability, the main build session behind PR #1, idle since 2026-11-21.
- local_797feb56: Side chat, idle since 2026-11-01, stale.
- local_9369b308: New session, idle since 2026-10-25, stale.
