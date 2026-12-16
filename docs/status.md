# Status

Updated: 2026-12-16

Only the manager edits this file. One line per item. Longer detail goes in
its own doc, linked from the item.

## Now
- 2027 rehearsal: done 2026-12-16 on branch `claude/serene-engelbart-2e96cc` (17 commits, up to d4b42e5), reviewed. Gate passes on the branch and on a trial merge with `phase0`. Waiting to be merged.
- One profile per MP: done 2026-12-16 on `phase0` (b583823 to d5ef703), reviewed, gate passes. Plan: [one-mp-profile.md](architecture/one-mp-profile.md).
- All work sits on branch `phase0`, draft [PR #1](https://github.com/sourabh69733/vote-better/pull/1): CI green on the pushed commits. New commits are local only.

## Next
- When ECI announces the 2027 schedule (Goa, Manipur, Punjab, Uttarakhand; likely January 2027; not announced as of 2026-12-16): follow the switch-on steps in `data/README.md` on the rehearsal branch.
- Phase B go-live once hosting exists: merge `phase0` to `main` so the hourly sync starts. Steps in [deploy.md](operations/deploy.md).
- Phase D: read affidavit figures for 2024 winners by hand and review them (OCR is not trusted).

## Blocked
- Public release of Sansad work, MPLADS works, PIN search and ADR figures: waits on the reuse decisions below. They work locally only.

## Need you
- Create the Neon, Cloudflare R2 and Vercel accounts and add the GitHub secrets from [deploy.md](operations/deploy.md) (decision 4).
- Say yes in the manager session to merging the 2027 rehearsal branch into `phase0` (local merge; the one docs conflict is already worked out).
- Say when `phase0` (draft PR #1) can merge to `main`.
- Decide Digital Sansad reuse (decision 5).
- Has ADR replied about using MyNeta figures? Until then they stay local.
- Confirm reuse terms for MoSPI eSAKSHI MPLADS data (decision 10) and the boundary maps (decision 8).
- Get a lawyer to review `/rights` and `/constitution`, affidavit republication (decision 6), and how far the 48 hour pause before polls must go (ballot decks pause now, past-result decks do not).
- Set up the Instagram account, a short web address and advice on posting during polls (decision 7).
- Review the nine transcribed Rajasthan bye-election returns (decision 9).
- Archive three sessions: local_1c5a60e8 (finished), local_797feb56 (Side chat, stale) and local_9369b308 (New session, stale)?

## Sessions
- local_60e1bdf9: vote-better manager (this note), working.
- local_2cd5c43c: Rehearse the 2027 polls on a full state, done, kept until the merge.
- local_1c5a60e8: Give each MP one profile page, done.
- local_ee739cef: Data pipeline automation reliability, the main build session behind PR #1, idle since 2026-11-21.
- local_797feb56: Side chat, idle since 2026-11-01, stale.
- local_9369b308: New session, idle since 2026-10-25, stale.
