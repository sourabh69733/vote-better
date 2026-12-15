# Plan: one profile per MP

Written 2026-12-15. Part of phase D in [platform-plan.md](platform-plan.md).

## Problem

An MP can have two profile pages that link to each other:

- `/people/[slug]`: hand-checked records, public. Covers the two Jaipur MPs and the 2024 Jaipur candidates.
- `/mps/[memberId]`: Digital Sansad records, local only. Covers 540 MPs.

Both already draw with `ProfileModel` and `ProfileView`. What differs is the code that fills the model: each page builds it alone, so Manju Sharma shows different facts on each. The Sansad page finds the hand-checked person by comparing names, which can break.

## Decisions

1. **One address.** `/people/[slug]` is the only profile page. `/mps` stays as the searchable list.
2. **Slugs.** A hand-checked person keeps their current slug (`/people/manju-sharma`). Any other MP gets `<name>-<memberId>`. The trailing Sansad member ID finds the person; a wrong name part redirects to the right address.
3. **Old links work.** `/mps/[memberId]` redirects to the MP's `/people` address. An unknown member stays a 404.
4. **Match by ID, not name.** The two hand-checked MPs get their Sansad member ID in their record (Manju Sharma 5619, Rao Rajendra Singh 5632, both from source links already in the records).
5. **Nothing new goes public.** Without the local Sansad export, every page shows exactly what it shows today, and an MP who is not hand-checked is a 404. Sansad reuse (decision 5), MPLADS terms (decision 10) and ADR permission are still open.
6. **Candidate pages stay.** `/seats/[state]/[seat]/[candidate]` records one candidacy, not a person. It links to the one profile.

## Which source wins

| Section | Order |
| --- | --- |
| Name, party, office | Hand-checked, then Sansad |
| Declared money and cases | Hand-checked affidavit, then ADR. Never mix the two in one card, because the card names one source |
| Questions, debates | Local all-member archive when present (newer), then the published Jaipur file. Decide per record type |
| Attendance | Local archive only |
| Fund works | Published Jaipur file, then the local archive, as today |
| Timeline | Hand-checked, then Sansad milestones. Do not merge them: the same event would appear twice |
| Committees and positions | Sansad |
| Sources | Every source used on the page, once each |

## Commits

Each one passes the web gate (`npm run lint`, `npm test`, `npm run build` in `web/`).

1. Add the Sansad member ID to the hand-checked MPs and match by it instead of by name.
2. Move each page's model building into `web/lib`, with tests. No visible change.
3. Join the two builders into one, following the table above.
4. Serve every MP at `/people/[slug]`, redirect `/mps/[memberId]`, and update the links in the MP list and candidate page.
5. Update the README route table and the phase D line in the platform plan.

## Done when

- Each MP has one page, and no page links to a second profile of the same person.
- Tests cover: a hand-checked MP with and without the local export, a Sansad-only MP, a wrong name part, an old `/mps` link, an unknown ID, and a losing candidate.
- With the export files hidden through their environment variables, the public pages match today's.
- The two Jaipur MPs, one by-election MP and one minister are checked in the browser at phone width.

## Not in this plan

The "what this office is for" panel and the affidavit figures for 2024 winners. Each is its own task.
