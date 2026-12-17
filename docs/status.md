# Status

Updated: 2026-12-17

Only the manager edits this file. One line per item. Longer detail goes in
its own doc, linked from the item.

## Now
- 2027 rehearsal: done 2026-12-16, reviewed and merged into `phase0` (b35d43a). Gate passes after the merge.
- One profile per MP: done 2026-12-16 on `phase0` (b583823 to d5ef703), reviewed, gate passes. Plan: [one-mp-profile.md](architecture/one-mp-profile.md).
- `phase0` merged into `main` 2026-12-17 (7729c91, [PR #1](https://github.com/sourabh69733/vote-better/pull/1)). CI passed on the same code before the merge. No site is live yet.
- Data sync: scheduled hourly from `main`. Every run fails, and reports it in a public GitHub issue, until the Neon and R2 secrets are set.

## Next
- When ECI announces the 2027 schedule (Goa, Manipur, Punjab, Uttarakhand; likely January 2027; not announced as of 2026-12-16): follow the switch-on steps in `data/README.md`.
- Phase B go-live once hosting exists. Steps in [deploy.md](operations/deploy.md). Before the site goes live, remove the ADR figures for 12 Jaipur candidates in `web/records/jaipur-disclosures.ts`, or have ADR's written yes. The user chose on 2026-12-17 to keep them in the repo until then.
- Phase D: read affidavit figures for 2024 winners by hand and review them (OCR is not trusted).

## Blocked
- Public release of Sansad work, MPLADS works, PIN search and ADR figures: waits on the reuse decisions below. They work locally only.

## Need you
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
- local_2cd5c43c: Rehearse the 2027 polls on a full state, done and merged; branch and worktree kept for now.
- local_1c5a60e8: Give each MP one profile page, done.
- local_ee739cef: Data pipeline automation reliability, the main build session behind PR #1, idle since 2026-11-21.
- local_797feb56: Side chat, idle since 2026-11-01, stale.
- local_9369b308: New session, idle since 2026-10-25, stale.
