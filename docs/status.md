# Status

Updated: 2026-12-16

Only the manager edits this file. One line per item. Longer detail goes in
its own doc, linked from the item.

## Now
- Phase E rehearsal for the 2027 round, on a full past state election: worker local_2cd5c43c running, in its own worktree.
- One profile per MP: planned in [one-mp-profile.md](architecture/one-mp-profile.md), worker local_1c5a60e8 running, on `phase0`.
- All work sits on branch `phase0`, draft [PR #1](https://github.com/sourabh69733/vote-better/pull/1): CI green on the pushed commits. New commits are local only.

## Next
- When ECI announces the 2027 schedule (Goa, Manipur, Punjab, Uttarakhand; likely January 2027): add the dates and portal codes, then start the candidate sync. See [platform-plan.md](architecture/platform-plan.md).
- Phase B go-live once hosting exists: merge `phase0` to `main` so the hourly sync starts. Steps in [deploy.md](operations/deploy.md).
- Phase D: read affidavit figures for 2024 winners by hand and review them (OCR is not trusted).

## Blocked
- Public release of Sansad work, MPLADS works, PIN search and ADR figures: waits on the reuse decisions below. They work locally only.

## Need you
- Create the Neon, Cloudflare R2 and Vercel accounts and add the GitHub secrets from [deploy.md](operations/deploy.md) (decision 4).
- Say when `phase0` (draft PR #1) can merge to `main`.
- Decide Digital Sansad reuse (decision 5).
- Has ADR replied about using MyNeta figures? Until then they stay local.
- Confirm reuse terms for MoSPI eSAKSHI MPLADS data (decision 10) and the boundary maps (decision 8).
- Get a lawyer to review `/rights` and `/constitution`, and affidavit republication (decision 6).
- Set up the Instagram account, a short web address and advice on posting during polls (decision 7).
- Review the nine transcribed Rajasthan bye-election returns (decision 9).
- Archive two stale sessions: local_797feb56 (Side chat, 2026-11-01) and local_9369b308 (New session, 2026-10-25)?

## Sessions
- local_60e1bdf9: vote-better manager (this note), working.
- local_2cd5c43c: Rehearse the 2027 polls on a full state, working.
- local_1c5a60e8: Give each MP one profile page, working.
- local_ee739cef: Data pipeline automation reliability, the main build session behind PR #1, idle since 2026-11-21.
- local_797feb56: Side chat, idle since 2026-11-01, stale.
- local_9369b308: New session, idle since 2026-10-25, stale.
