# Civic data worker

This package stores evidence, review history, and publication revisions. The Jaipur exporter writes reviewed facts to a generated website file; the site reads that file at build time.

## Local setup

Use Node.js 20.9 or newer and Docker. From the repository root:

```sh
npm --prefix data ci
docker compose -f data/compose.yaml up -d --wait
npm --prefix data run db:migrate
npm --prefix data test
npm --prefix data run typecheck
```

To fetch the audited Jaipur Form 21E and save draft observations:

```sh
npm --prefix data run import:jaipur
```

To collect the current 18th Lok Sabha member list from Digital Sansad and save profile drafts:

```sh
npm --prefix data run import:sansad-members
```

This importer pages through the Parliament JSON feed and records each page URL, hash, capture time and collection attempt. It checks page counts and unique Parliament member IDs before saving any draft claims. Drafts include the current member name, party, constituency, state, membership status, reported education level and profession when present. They do not establish complete education or work history. Dates absent from the source remain absent. Person matching, review and publication remain separate. A live run on 2026-10-06 saved 5,311 unreviewed claims for 540 members across six pages. Parliament's reuse policy needs review before publishing content from this feed; this command stores factual claims privately and does not copy contact details or publish profiles.

To collect one parliamentary question session privately, run from `data/`:

```sh
npm run import:sansad-questions -- 7
```

To refresh the profile question history for every configured MP across complete sessions:

```sh
npm run import:sansad-question-archive -- 1 2 3 4 5 6 7 8
```

The explicit person-to-Parliament ID map is `config/sansad-question-targets.json`. Add a person only after checking their internal profile, official member ID and exact official roster name. The importer checks that identity on each run. It keeps page bytes and per-session publications under ignored `data/raw/sansad-questions/`, then replaces the public archive only after every requested session validates. If a run times out, repeat it with `--resume`; cached sessions are rebuilt from saved page bytes and checked against their publication before reuse. The public profile shows counts by session, the capture date for each session, and links to official question PDFs. It does not infer a question's author, an outcome, or lifetime work outside the imported sessions.

The one-session command writes only under ignored `data/raw/sansad-questions/`; it does not update the website. The archive command above is the publication path. On 2026-10-08, Session 8 had 4,500 feed questions, of which 19 listed Manju and 16 listed Rao. Across Sessions 1 to 8, the archive lists 137 for Manju and 111 for Rao. These counts include jointly listed questions and do not establish sole authorship, impact, or work outside these sessions. The site links to the official question and answer PDF rather than copying its contents. Check Digital Sansad's reuse terms before a public deployment.

To refresh official debate and matters records for the same reviewed MP IDs:

```sh
npm run import:sansad-debates
```

This reads each MP's complete member-filtered Digital Sansad debate result, checks the member ID and name on every row, validates pagination and source-page hashes, and atomically writes `web/records/imported/lok-sabha-18-debates.json`. The 2026-10-08 import found 48 records listing Manju and 22 listing Rao. The profile links to the official debate view. These are feed records, not a speech count: some matters were laid rather than spoken, and no outcomes are inferred. Raw pages stay under ignored `data/raw/sansad-debates/`.

To collect one member's individual official biography and positions held:

```sh
npm --prefix data run import:sansad-biography -- 5619
```

The member ID comes from the Sansad roster. This fetches two official JSON endpoints, retains private source snapshots under ignored `data/raw/sansad-biography/`, and creates review drafts for name, birth date, stated education, profession, official photo and valid social links, plus a positions-held set with each source-stated period and date precision. It does not normalize or publish family details, personal addresses or phone numbers. The source snapshot still contains the original response and must remain private. A repeat check records new collection attempts without duplicating unchanged observations. This command does not link, approve, or publish them. [The profile collection framework](../docs/architecture/profile-collection-framework.md) describes how later adapters and scheduled checks fit together.

For a paced batch of roster IDs, use `npm --prefix data run import:sansad-biographies -- --limit 50 --missing-only`. This skips profiles already collected. The result includes `lastMemberId` and `remaining`; continue with `--after <lastMemberId>` for the next batch. Add `--all-missing` to continue through all batches and print progress after each one. Failed member IDs are reported once and can be retried with the one-member command. These commands store drafts only. They do not perform identity review or make those profiles public.

To show every collected biography field before review in the local research site, regenerate the ignored draft exports after each collection batch:

```sh
npm --prefix data run profile:source-check
npm --prefix data run profile:source-check -- --save
npm --prefix data run profile:drafts
```

The first command is a dry run. It compares the saved biography and positions observations with a fresh normalization of their private source bytes, checks their SHA-256 hashes, and checks the saved roster member ID and name against the biography. Exceptions stay visible in its JSON output. The `--save` command writes an ignored local check report. It records an automated source check, not an independent truth check or human approval. If a collector or normalizer changes the profile, the saved report token no longer matches and the check label disappears on the next draft export. On 2026-10-07, the first run checked 58 of 64 profiles; six older positions observations needed a fresh import with the current normalizer. After those imports, all 64 passed the source replay check.

The draft exporter checks the latest official roster and biography member ID and name, then exports available birth date, education statement, profession, official photo link, social links and positions with source URL, locator, hash and capture time. It reports identity conflicts separately, excludes those IDs from the draft index, and removes any stale draft file for them. A position without a source date keeps its title but no inferred date; blank position rows and unusable birth dates stay out. It does not invent missing career or party history, confirm identity with an internal person, approve facts or publish them. Rejected or needs-changes observations are omitted on the next export. The development-only `/research/people/<member-id>` page labels fields "Source checked" only when the saved report matches the current source and observations. "Reviewed" still requires a separate approved review event. The draft files stay under ignored `data/raw/profile-drafts/`.

To export source checked factual fields into the private local MP preview, run `npm --prefix data run export:local-mps` after the source check. This writes the ignored `data/raw/public-profiles/sansad-mps.json`. The development-only `/mps` pages list the source's party, constituency and membership status with the roster capture date, then show biography fields with a human-readable Digital Sansad link. The export refuses a stale check token and omits contact details and family information. Digital Sansad restricts reproduction without permission; these profiles are not included in production or the public repository while their reuse rights are unresolved.

Run `npm --prefix data run report:mp-crosswalk` after the Sansad import and PIN boundary draft exist locally. It writes ignored `data/raw/maps/mp_crosswalk_draft.json` with source hashes, all roster members, exact state-and-constituency matches, naming suggestions, ambiguous matches, and unmatched records. It refuses incomplete page sets or mixed snapshots. The local report has 373 exact proposals, 145 suggestions for reservation suffixes or known state label differences, 25 unmatched areas, and 22 unmatched members among 543 boundary areas and 540 imported members. Every connection remains unreviewed. This report does not publish verified profiles or assign an MP to a PIN.

To prepare and review these matches in bulk:

```sh
npm --prefix data run report:mp-crosswalk
npm --prefix data run review:mp-links -- prepare
# inspect data/raw/maps/mp_link_review_queue.json
# copy data/raw/maps/mp_link_decisions_template.json to data/config/mp-link-decisions.json
# change only checked rows from "pending" to "approve" or "reject"
npm --prefix data run review:mp-links -- promote
npm --prefix data run review:mp-links -- promote --write
```

The queue includes official member names, both constituency labels, match type and a token bound to the boundary source, Sansad roster page and question member directory. The fetched directory bytes are saved privately with their hash. The template supplies stable `mp-<member ID>` person IDs for new members; existing reviewed IDs are retained. For each approval or rejection, add a UTC `reviewedAt` instant, `reviewer` and a specific `reason`. Exact matches are still pending until reviewed. Promotion checks every decision against the saved crosswalk and a fresh question member directory, then rejects stale tokens, duplicate identities and changes to existing links. Refresh the crosswalk before preparing a new review batch. `--directory <file>` lets either command use cached directory bytes offline, but does not check for source changes since that file was saved. The dry run prints counts; `--write` atomically updates the shared importer target list. Run the question archive and debate imports separately after promotion. This does not create a public person profile or verify a PIN-to-constituency assignment. The boundary draft uses a research mirror whose geometry and reuse terms still need independent review.

The import refuses a changed PDF until its page-linked transcription in `extractions/jaipur-form21e-2024.json` is checked and updated. The transcription is explicitly unreviewed. The command never publishes to the website. It saves source URL, PDF hash and check attempts, but does not retain PDF bytes. A private blob storage adapter exists for sources whose reuse policy permits retaining a copy.

The Rajasthan source currently needs legacy TLS renegotiation. Only this exact URL uses a source-specific adapter; normal certificate verification stays enabled. Other source adapters should use the standard fetch path.

The default local database URL is `postgres://vote_better:local_dev_only@127.0.0.1:55432/vote_better`. Set `DATABASE_URL` to use a different database. The Compose password is only for local development. Stop the container with `docker compose -f data/compose.yaml down`; omitting `-v` retains the database volume.

Tests use a separate `vote_better_test` database, created automatically on the same local server. `DATABASE_URL` does not redirect tests. Set `TEST_DATABASE_URL` only to a database whose name ends in `_test`. Existing test rows written to the application database before this isolation change remain there; use the exact source URL filter in the review command to see the Jaipur queue.

Migrations are numbered SQL files in `migrations/`. The runner applies each once, records its SHA-256 hash, and rejects edits to a migration that has already run. Add a new migration for schema changes.

`LocalBlobStore` can keep source copies under a private directory such as `data/raw/`. It verifies SHA-256 on read and returns an opaque reference. Do not serve that directory publicly. The Rajasthan PDF's redistribution permission has not been established; the first collector should link to the official source and save a private copy only when the team's reuse policy allows it.

The database assigns `recorded_at` when a row is inserted. Source dates and real-world validity dates are separate fields with their original precision. Snapshots, observations, review decisions and publication revisions are append-only. A new fetch does not change published facts.

## PIN to constituency research map

`src/geo/build_pin_lookup.py` intersects postal PIN polygons with parliamentary constituency polygons. It returns every constituency touched by a PIN, including ambiguous matches. It never claims that a PIN identifies a voter's exact constituency. It rejects missing provenance, changed input hashes and unusable geometries. Self-intersections repaired by Shapely are listed for review. Output is always marked `unreviewed` and must not be served by the website as a verified match.

The Department of Posts [published PIN boundary GeoJSON](https://www.data.gov.in/catalog/all-india-pincode-boundary-geo-json). The public Bharat Maps [parliamentary layer](https://mapservice.gov.in/gismapservice/rest/services/BharatMapService/AC_PC/MapServer/1) currently requires a token. A public research mirror was used for a local draft run. Its constituency geometry and reuse terms need independent review before publication. The raw files, source manifest and draft output are kept in ignored `data/raw/maps/`; they are not committed.

To rebuild from locally obtained GeoJSON or GeoJSONL inputs:

```sh
python3 -m venv data/.venv
data/.venv/bin/pip install -r data/requirements-geo.txt
data/.venv/bin/python data/src/geo/build_pin_lookup.py \
  --pins data/raw/maps/Datagov_Pincode_Boundaries.geojsonl \
  --areas data/raw/maps/LGD_Parliament_Constituencies.geojsonl \
  --sources data/raw/maps/sources.json \
  --output data/raw/maps/pin_candidates_draft.json \
  --pin-field Pincode --area-field pc_id \
  --area-label-field pc_name --area-state-field st_name
```

The source manifest needs `pins` and `areas` objects with HTTPS `url`, ISO `checkedAt`, and optional `inputSha256` for the extracted local file. The local research run on 2026-10-06 mapped 19,312 PINs against 543 parliamentary polygons: 8,994 had one possible constituency, 10,314 crossed more than one, and four had no overlap. Three constituency geometries needed repair. These are mapping drafts, not verified voter assignments. The source `pc_id` values also need a reviewed crosswalk to Vote Better area IDs before the website can use them. Browser location needs a separate point-in-boundary lookup using reviewed polygons.

### Rajasthan PIN to assembly seat (phase C)

The same builder, with `--with-shares`, maps Rajasthan's 1,007 PIN areas to its 200 assembly seats using the mirror's `LGD_Assembly_Constituencies` layer (dated December 2023, from Bharat Maps layer 2). Each match records the share of the PIN's land inside each seat, so a page can list the likeliest seat first. On 2026-11-01, 102 PINs fell in one seat and 905 crossed more than one; none had no overlap.

```sh
grep '"st_name": "RAJASTHAN"' data/raw/maps/LGD_Assembly_Constituencies.geojsonl > rj_ac.geojsonl
grep -E '"Pincode": "3[0-4][0-9]{4}"' data/raw/maps/Datagov_Pincode_Boundaries.geojsonl > rj_pins.geojsonl
data/.venv/bin/python data/src/geo/build_pin_lookup.py --pins rj_pins.geojsonl --areas rj_ac.geojsonl \
  --sources sources.json --output data/raw/maps/pin_assembly_rajasthan_draft.json \
  --pin-field Pincode --area-field AC_ID --area-label-field ac_name --area-state-field st_name --with-shares
```

The site's `/my-area` page reads this file from `data/raw/maps` (or `PIN_LOOKUP_FILE`). It shows a seat only when the layer's seat name agrees with ECI's results for that seat number. Without the file, PIN search is switched off. The file is not committed or deployed until the boundary licence is confirmed.

The layer's own Lok Sabha labels are wrong for four Alwar district seats (Alwar Rural, Alwar Urban, Ramgarh, Rajgarh-Laxmangarh), which it places in Bharatpur. The site does not use those labels: each assembly seat's Lok Sabha seat comes from ECI report 15, which gives every Rajasthan Lok Sabha seat exactly eight assembly seats.

The development-only PIN preview has provisional links for source area IDs 806 (Jaipur Rural) and 807 (Jaipur). It checks the draft area name and state against the published area record before showing that area's MP profile. This does not verify the PIN boundary or identify a voter's MP.

The same local preview reads the national crosswalk draft for other areas and links to source-labeled draft MP profiles. The draft directory includes all imported members, including those without an area match. The unreviewed PIN-to-area connections stay hidden in production. Source checked biographies are published separately in `/mps` without claiming a PIN-to-MP mapping.

## Local review

For an individual Sansad profile, use the source-specific review flow:

```sh
npm --prefix data run profile:review -- report 5619
npm --prefix data run profile:review -- link 5619 manju-sharma <report-token> <reviewer-id> "Official ID and name checked"
npm --prefix data run profile:review -- approve 5619 <new-report-token> person.name,person.birthDate,person.educationStatement,person.profession,office.positionsHeld <reviewer-id> "Checked against official response"
npm --prefix data run profile:preview -- 5619
```

The report gives source URLs, hashes, capture times, exact field locators, roster and biography identity evidence, and a token tied to the current snapshots. Inspect it before linking. `link` requires an existing person key and checks official member ID and name; create a new internal person only after checking identity with `npm --prefix data run review -- person <stable-key> <display-name>`. `approve` selects specific fields and rejects stale tokens, missing links and publication conflicts. Run `report` again after linking to get the current token. The preview writes an ignored, local-only file under `data/raw/profile-previews/`; the development website can show it at `/research/people/<member-id>`. Approval and preview do not publish to the public website. Official content reuse permission must be resolved before public redistribution.

Run `npm --prefix data run review -- queue` to see unreviewed observations with source URL, locator, hash, captured time and any earlier published value. Pass a limit and exact source URL to filter a source. `show <observation-id>` includes decision history. Candidate facts need a confirmed person link before approval. The PDF contains names, not unique person IDs, so the reviewer must check the identity against independent evidence before using `person <stable-key> <display-name>` and `link <observation-id> <person-id> <reviewer-id> <reason>`. Creating a person is only an internal identity record, not a public claim. Use `approve`, `reject`, or `needs-changes` with an observation ID, reviewer ID and reason. A changed published value requires an explicit conflict resolution before approval. The review command never publishes data.

## Local publication

`npm --prefix data run export:jaipur` rebuilds `web/records/generated/jaipur.json` from the existing database revision. Passing observation IDs publishes only those already approved and linked to a person, then rebuilds the file. The command rejects unapproved values, repeated publication and unresolved changes to a previously published value. To correct a published value, check the new source, run `npm --prefix data run review -- resolve <observation-id> <previous-fact-id> <reviewer-id> <reason>`, then approve and export the new observation. Every old fact remains accessible by its fact URL and timestamps. The website reads the generated file at build time; it does not query the database for each page view.

The first local revision included only Manju Sharma's result row. The next revision contains all 13 candidate names, parties and vote totals from Jaipur Form 21E, each linked to its source row and review decision. The 2026-10-06 source recheck matched the existing PDF hash. Contest totals remain unpublished, and these result records do not create full person profiles. The current office term and parliamentary activities still come from the separately curated website records.

The exporter also derives candidate-result coverage from the latest snapshot, collection attempts, review decisions and published facts. It reports the number of complete candidate rows published from this return, not the coverage of all election data. A successful check of unchanged bytes updates the last check time without changing the original snapshot capture time.

## Sources and syncing

Every collected source is listed in `src/registry.ts` with its owner, link, refresh interval, reuse status, the fields it may supply and how it is reviewed. A source that is not in the registry is not collected; a source marked `restricted` fails validation.

```sh
npm --prefix data run sync -- --list            # every source, last run, whether it is due
npm --prefix data run sync -- --due             # run everything that is due, dependencies first
npm --prefix data run sync -- eci-ge2024-results # run named sources
npm --prefix data run sync -- --due --dry-run   # show what would run
```

Each run, including a failed one, is written to the `sync_run` table and cannot be edited. A source is due when it has never completed (succeeded or partial) or its refresh interval has passed since the last completed run; fixed archives are checked only until they first complete. After a failed run the source waits one hour, then two, four and so on up to a week, before it is due again, so a broken source is not refetched on every tick. The `--list` table shows the failure streak. Unchanged files keep their original snapshot. Reuse status `under-review` means outputs stay local.

Raw files (the hashed snapshots) live under `data/raw/`. When `BLOB_BUCKET` and `BLOB_ENDPOINT` are set, with `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, each one is also stored in that S3-compatible bucket (Cloudflare R2 in production) under the same path, and a run on a machine without the file downloads it and checks its hash. `data/raw/` then acts only as a cache, so the scheduled sync can run on a fresh machine.

After a sync, `npm --prefix data run export:all` rebuilds every website file that comes from the database: the Jaipur publication, the Lok Sabha 2024, 2019 and 2014 results, the assembly results and any reviewed bye-elections. Sources that write their own website file while syncing (MPLADS works, Sansad archives) are not repeated. A file whose content has not changed is left as it is, so a scheduled run with nothing new produces no diff.

Each source runs under a database advisory lock, so two overlapping syncs skip rather than repeat a source. A run that passes its deadline (`timeoutMinutes` in the registry, 90 by default) is logged as failed and the runner moves to the next source; the process exits once the loop ends even if that run is still finishing. A run whose log row cannot be written still reports its result, with the write error appended.

## National Lok Sabha 2024 results

The source is ECI's 2024 statistical report 33, "Constituency Wise Detailed Result" (XLS). It covers 542 seats; Surat was decided unopposed and is reported separately. ECI notes that the statutory forms kept by Returning Officers are final, and the site shows that note.

```sh
npm --prefix data run import:eci-2024
npm --prefix data run review:batch -- --reviewer=automated-batch-check "--reason=<checks and approval>"
npm --prefix data run export:lok-sabha-2024
```

The import saves a hashed snapshot and stores one `candidate.result` observation per candidate row. It refuses the file unless the title, header and disclaimer match, there are 542 seats, general plus postal votes equal the total in every row, candidate votes equal valid votes in every seat, each seat has one NOTA row and no seat has a tie for first place.

Batch review is allowed only for sources listed in `src/review-batch.ts`. It creates one person record per candidacy, keyed by election, state, seat and name (party is added for namesakes in the same seat), and records one approval for the snapshot. It stops if any result differs from an already published fact. These person records are not yet linked to Sansad members or other elections.

The export publishes approved facts and writes `web/records/generated/lok-sabha-2024.json`, grouped by seat. Each candidate keeps its fact ID and worksheet row.

## Rajasthan assembly 2023

ECI publishes the final report, including Karanpur's adjourned January 2024 poll, as five spreadsheets: report 10 (detailed results), report 2 (successful candidates), report 12 (seat-wise voters information), report 5 (party performance) and report 3 (list of parties).

```sh
npm --prefix data run sync -- eci-rajasthan-assembly-2023-results
npm --prefix data run review:batch -- <report 10 URL> --reviewer=automated-batch-check "--reason=<checks and approval>"
npm --prefix data run export:elections
```

The import refuses the report unless every row adds up, every seat has one NOTA row and no tie, every winner, runner-up and margin matches report 2, electors, NOTA and valid votes match report 12, every party's seat count matches report 5, and every party is in report 3. It stores 1,875 candidate results for 200 seats. `export:elections` writes `web/records/generated/rajasthan-assembly-2023.json`. Each party's full name and type come from that election's report 3, so a party shows the status it had then. Where ECI's 2024 or 2019 list gives the same name, its capitalisation is used.

Assembly seats are keyed by number and name, as ECI writes them ("42-Shahpura"), because Rajasthan has two Shahpuras. Each is placed in its Lok Sabha seat from ECI's GE 2024 report 15, collected with the 2024 references. Report 15 has no seat numbers, so rows are matched by name; five spellings that differ are listed in `SEGMENT_ALIASES`, and the two Shahpuras are settled by electors. The match is stored as `area.parent_id`.

## Assembly elections of 2022 (the states that vote in 2027)

Goa, Manipur, Punjab and Uttarakhand vote in early 2027 and Uttar Pradesh in May 2027. Their last results come from ECI's archive, one page per state that lists every report:

```sh
npm --prefix data run sync -- eci-goa-assembly-2022-results
npm --prefix data run review:batch -- <report 10 address> --reviewer=automated-batch-check "--reason=<checks and approval>"
npm --prefix data run export:elections
```

The same source ids exist for `manipur`, `punjab`, `uttarakhand` and `uttar-pradesh`. Each report's address is the archive page with `#detailed`, `#winners`, `#voters`, `#parties` or `#partyList`; the fetcher picks the file by name from the page's list. These pages show no terms to accept; if ECI adds any, the fetcher stops until they are approved in `src/sources/old-eci.ts`.

The 2022 winners list names each seat and winner only, with no seat number, votes, runner-up or margin. Winners are therefore matched by seat name, which must be unique in the state, and checked by party; seats, votes, NOTA and party totals are checked as for 2023.

## Questions for every MP

`npm --prefix data run import:sansad-questions-all` rebuilds every sitting MP's questions from the saved Sansad session pages in `raw/sansad-questions/`, with no new downloads. Members are matched by Sansad member number and the exact name Sansad lists on each question; a name shared by two members is left out and reported. The archive is written to `raw/sansad-questions/archive-all-members.json` and stays local while Digital Sansad reuse is under review; the local MP profiles read it. On 2026-11-01 it held 56,667 member-question listings for 544 members across 8 sessions. Members with none are mostly ministers and the Speaker, who answer questions rather than ask them.

## Debates for every MP

`npm --prefix data run import:sansad-debates-all` saves each sitting MP's pages from Digital Sansad's debate search, paced and resumable, and builds `raw/sansad-debates/archive-all-members.json`. Each record must carry the member's roster number and name (ignoring extra spaces); a member whose records do not is left out and reported. On 2026-11-07 it held 12,868 member-debate records for all 544 members. It stays local while Digital Sansad reuse is under review; local MP pages read it. The two hand-checked Jaipur profiles still read their committed import, `npm --prefix data run import:sansad-debates`.

## Attendance for every MP

`npm --prefix data run import:sansad-attendance` saves each sitting MP's Lok Sabha attendance record for every session that has begun, one Digital Sansad request per member per session, paced and resumable: a saved record is not fetched again. An empty record, for a member not yet elected, is not saved, so it is asked for again on the next run. To collect chosen sessions instead, pass them as a list (`-- 1,2,3`), and add `--refresh=9` to fetch a session's records again. Each record lists the session's sitting days by how the member marked the register: signed (in the register, by mobile or both), present but did not sign, not signed, or not required. Ministers, the Speaker and the Leader of the Opposition are not required to sign, so those days are left out of their share.

The archive, `raw/sansad-attendance/archive.json`, gives each session's sitting days (the count most records list), each member's counts, and the median share of days signed among members who had to sign every day. Records that list a different number of days, mostly members who joined or left mid-session, are named in `differentDays`. Like the questions, it stays local while Digital Sansad reuse is under review; local MP pages read it. Signing the register shows an MP came to Parliament, not that they spoke or voted, and pages say so.

## Keeping every MP's record current

The three all-member sources above are in the sync registry as `sansad-ls-questions-all`, `sansad-ls-attendance` and `sansad-ls-debates-all`, refreshed weekly. They read which sessions have begun from Digital Sansad's session dates and the member list from its question directory, so a new session or a new member is picked up without editing a list. A session that is sitting, or ended within 30 days, is fetched again, since its answers and attendance are still being filled in. Debates check each member's first page and fetch the member again in full when their total has changed.

Their files live in ignored `data/raw`, which the hosted scheduled sync does not keep, so these sources are marked local only and are skipped there. Run `npm --prefix data run sync -- --due` on the machine that holds the archives, at least weekly, to keep the local MP and candidate pages current.

## MP fund works (MPLADS)

`npm --prefix data run import:mplads-works` collects the MP Local Area Development Scheme works of the MPs in `config/mplads-targets.json` (the two Jaipur MPs) from MoSPI's public eSAKSHI dashboard. It reads the same lists the dashboard opens from its tiles: allocation, works recommended, sanctioned and completed, and payments. Each list ends with a total row; the import refuses a list whose rows do not add up to it, whose count or amount differs from its tile, or which names another MP or seat. It joins the lists into one record per work and writes `web/records/imported/mplads-works.json`. Raw responses stay under ignored `data/raw/mplads/<date>/`.

Each work gets the furthest step it reached: recommended (the MP asked for it), sanctioned (the district approved it) or completed (the implementing agency marked it done). No one has checked a work on the ground, so the site shows no such step. eSAKSHI began on 1 April 2023, so works before that are not in it. The feed is sent as Latin-1, so Hindi work descriptions arrive as question marks; those are dropped and the activity name is shown instead. On 2026-11-01 it held 70 works for Manju Sharma (17 completed) and 107 for Rao Rajendra Singh (10 completed). The sync source is `mospi-mplads-works`, refreshed weekly. MoSPI's reuse terms still need checking (decision 10).

`npm --prefix data run import:mplads-works-all` does the same for every Lok Sabha seat. It takes the states and constituencies from eSAKSHI's own lists, so no seat is matched by hand, and the MP from eSAKSHI's member list for each seat. Some seats list one MP under two accounts ("NITYANAND RAI" and "Nityanand Rai"); the MP is then the one name every report row carries. A seat with no MP, or whose reports name two people (after a bye-election), is left out and reported. Each seat's responses are saved under `raw/mplads/<date>/<constituency ID>/`, so a run interrupted the same day resumes. The archive, `raw/mplads/archive-all-members.json`, is too large to ship and stays local until decision 10; the local candidate and MP pages read it and show a seat's works only when eSAKSHI names the same MP. Seats eSAKSHI spells differently, and winners whose names it spells differently, are matched by a reviewed list in `web/records/esakshi-links.ts`, keyed by eSAKSHI's constituency ID. On 2026-11-14 it held 117,549 works for 541 of 543 seats; Nanded (two MPs after its bye-election) and Khadoor Sahib (no MP account) were left out. The sync source is `mospi-mplads-works-all`, local only and refreshed weekly.

## Candidates during a poll

The `eci-nominations-<election>` sources read ECI's candidate affidavit portal (affidavit.eci.gov.in) for one election in the site calendar. For each seat they read every nomination paper with its status (filed, accepted, rejected, withdrawn) and the portal's final contesting list, which gives the ballot order. Papers with the same name and party are one candidate. When two seats in a state have one name, as Rajasthan's two Shahpuras do, each is addressed by its official number and name (`42-shahpura`); an address already published never changes. Each seat's file goes to `web/records/imported/nominations/<election>.json`; raw pages go to the blob store under `eci-nominations/`, bundled as described below. Only names, parties and status are published; affidavit contents wait on decision 6.

How a run treats a seat:

- **Nobody has filed yet:** every counter is zero, and the seat is published with an empty list.
- **The list could not be read:** its card count differs from the portal's own counter, it changed while it was being read, or the request failed. The seat is read again after the others, up to three times in all. If it still fails, it keeps its last list and gets `unreadSince`, the day that began, which the site shows on the seat and election pages. A seat never read before gets `papers: null`, not zeros. A seat whose list suddenly empties, or that leaves the portal's list of seats, is treated the same way. The next good read clears the mark.
- The run is then `partial`, and its detail names each such seat and the reason. After five failures in a row a pass stops asking. The run fails, and the file stays as it was, only when no seat could be read or a state's list of seats could not be read.

The last list is the one in the checked-out file. In the hosted sync that is the last one merged to `main`, so merge the data pull request often during a poll.

The portal gives phases ids of its own (in 2022 Punjab's only phase was 3 and Manipur's were 8 and 9), so the source reads them from the portal. A seat in a state with several phases carries `phase`, counted from 1, and the site matches it to the poll day whose `covers` starts with "Phase <number>".

### Switching on a newly announced election

1. In `web/records/elections.ts`, fill in the election's record from ECI's press note: `announcedOn`, every poll day (with `covers: "Phase 1, 58 seats"` and so on when there are several), `countingOn`, and the press note as a source. The poll days also set when sharing a seat's candidates pauses (the 48 hours before voting ends), so correct them the same day if ECI moves a poll.
2. Wait until the portal's first drop-down lists the election. Adding it earlier only makes runs fail and back off.
3. Read the codes from the drop-downs' option values: the first is `electionType`, the second (the "GENERAL" option for a state election) is `election`. The state codes are Goa S05, Manipur S14, Punjab S19, Uttar Pradesh S24 and Uttarakhand S28. Add one entry per calendar election to `NOMINATION_TARGETS` in `src/eci-nominations.ts`, even when several states share the same codes:

   ```ts
   { electionId: "punjab-assembly-2027", title: "Punjab assembly, 2027", electionType: "<first>", contests: [{ election: "<second>", states: ["S19"] }] },
   ```

4. Run it once by name, `npm --prefix data run sync -- eci-nominations-punjab-assembly-2027`, and check that the seat count it prints is the state's (Goa 40, Manipur 60, Punjab 117, Uttarakhand 70, Uttar Pradesh 403; a phased state may list later phases only once they are notified).
5. Run both test suites and merge. From the announcement to the last poll day, the scheduled `Data sync` workflow then reads it again once three hours have passed since the last good read. Three hours is the shortest gap, not the usual one: the workflow asks for a run every hour, but GitHub started the ten runs of 17 to 19 December 2026 between 3.4 and 6.9 hours apart, about 5 on average. Review and merge the data pull request it opens.
6. On a deadline day, such as the last day to file or to withdraw, do not wait for the schedule. Starting the workflow by hand (as in the results steps below) helps only if three hours have passed since the last good read; sooner than that, or while a failed read is waiting to be retried, it skips the source and still ends green. The command in step 4 always reads, because a source named on the command line ignores the gap. Run it, commit the election's file and merge.

### Rehearsal, 16 December 2026

Past elections the portal still lists were read in full, into a scratch folder:

| Election | Seats | Requests | Time | Result |
| --- | --- | --- | --- | --- |
| Puducherry 2026 | 30 | 109 | 4 minutes | 294 contesting. 12 requests stalled for about 16 seconds each |
| Punjab 2022 | 117 | 451 | 4.8 minutes (2.5 s a seat) | 1,304 contesting; every seat's count matches ECI's 2022 result |
| Manipur 2022, two phases | 60 | 140 | 1.4 minutes | 265 contesting; every seat's count matches ECI's 2022 result |

The stalls are on the portal's side. At Punjab's speed Uttar Pradesh takes about 17 minutes; at the slow Puducherry run's speed (8.5 s a seat) Punjab takes about 17 minutes and Uttar Pradesh about 57. Both are well inside the source's 180 minute limit and 3 hour interval. Saving pages to the hosted bucket adds time that was not measured.

Every portal page carries a fresh token and freshly encrypted links, so no two copies are the same and none can be skipped as a repeat. A run therefore keeps every page byte for byte, but stores them together, 50 to a part. Reading all of Goa 2022 (126 pages) kept 0.5 MB instead of 6.6 MB, 13 times less. At that rate a run is about 2 MB for Punjab and an estimated 7 MB for Uttar Pradesh, down from 27 MB and 95 MB.

Each part is a Brotli-compressed tar file holding `index.json` (each page's address, time fetched and sha256) and the pages, named by sha256. The run log's detail starts with the reference of the last part, and each index names the part before it in `previous`. To open one:

```sh
brotli -dc data/raw/eci-nominations/<election>/sha256/<hash> | tar -xf - -C <empty folder>
```

The list is rewritten only after its pages are stored. A failed run keeps its pages too; one that is killed loses at most the last 49 and publishes nothing.

## Declared results on counting day

The `eci-results-<election>` sources read ECI's results site (results.eci.gov.in), which returning officers fill in during the count. ECI takes its pages down some months later (the May 2026 ones were gone by December), and its statistical report comes out long after the count, so these figures stand in until then. Each election's file is `web/records/imported/results/<election>.json`; raw pages go to the blob store under `eci-results/`, bundled like the nomination pages, and the file is rewritten only after they are stored.

A seat's result is published only once ECI marks it declared. Until then the file holds one of three states and never who leads: `counting`, `checking` (declared, but it could not be read or failed a check) and `no-count` (ECI shows nothing for it, as before counting starts, or when its poll was put off; in May 2026 Falta in West Bengal stayed like this when the other 293 seats were declared). Each declared seat must pass these checks:

- its number, name and state match the seat in the election's candidate list, which is why that list has to be collected first;
- every candidate's EVM and postal votes add up to their total, and the columns add up to the page's own totals, NOTA included;
- all rounds are counted, one candidate has the most votes, and the winner and margin agree with ECI's list of seats;
- in a general election, the seats its winner's party has in that list equal ECI's own count of seats won by the party. A bye-election has no such count, and no margin in its list.

ECI's pages are refreshed at different moments, so a seat that fails is read again with fresh lists, up to three times in all. If it still fails it is held back, the run is `partial`, and the detail names the seat and the reason. A result already published stays through a failed read. When ECI corrects one, the new figures replace it and the detail gives both. If ECI stops marking it declared, it stays with `undeclaredSince`, which the site shows. Candidates are linked to the candidate list (`ballot`) only when name and party match one person on each side; the rest are named in the detail.

The source is due from 8 am on counting day, when counting starts, to the end of the second day after, for late seats and corrections. It then runs only when named. Inside that window any run of the `Data sync` workflow reads it, whether scheduled or started by hand, if half an hour has passed since its last read ended. A failure does not lengthen the wait. Do not count on the schedule for counting day: at the gaps GitHub has really left (about 5 hours, see the nomination steps) it could give two or three runs between 8 am and the evening. Start the runs by hand; the scheduled ones are a backup.

### Switching on results

Before counting day: the election's record in `web/records/elections.ts` has its `countingOn`, its candidate list is on `main` with every seat, and the workflow's secrets are set ([deploy.md](../docs/operations/deploy.md)). Without the secrets a run ends green and reads nothing, and on 19 December 2026 they were not set yet; step 3 is then the only way to read results.

1. Open https://results.eci.gov.in/ once ECI puts the election up. Pick the state and take the folder from the address: `ResultAcGenMay2026` in `results.eci.gov.in/ResultAcGenMay2026/...`. The naming varies, so copy it and do not guess.
2. Add the election to `RESULT_TARGETS` in `src/eci-results.ts`. The state codes are the nomination ones (Goa S05):

   ```ts
   { electionId: "goa-assembly-2027", title: "Goa assembly, 2027", contests: [{ folder: "<folder>", kind: "assembly", states: ["S05"] }] },
   ```

   A bye-election round takes no `states`, and has one entry for its assembly folder and one for its Lok Sabha folder.
3. Run `npm --prefix data run sync -- eci-results-goa-assembly-2027`. The detail must count all the state's seats (Goa 40) and say nothing about seats "not in our list". Early in the count, 0 declared is right.
4. Run both test suites and merge, with the new file if any seat is declared.
5. Each time you want fresh results, start a run by hand: on GitHub, **Actions → Data sync → Run workflow** on `main`, or

   ```sh
   gh workflow run "Data sync" --ref main
   ```

   Then review and merge the data pull request it opens. Merge before starting the next run, because each run starts from `main` and rebuilds that pull request.
   - A run started while another is going waits for it. Only one can wait: starting a third cancels the one waiting.
   - A run that starts within half an hour of the last read skips the results.
   - A run does everything else that is due too, and opens the pull request only at the end. Start one before 8 am to clear the rest.
   - To read results at once, whatever else is due, repeat step 3, then commit the file and merge.
6. Read the detail of each run for seats held back, corrections and unmatched candidates. Do not edit a held seat into the file; open its page on ECI's site and wait for the next run.
7. On the last day, check that every seat is declared or known to have no result. For a recount or a repoll after that, run step 3 again while the pages are still up.

When ECI's statistical report is imported as a finished election (`RESULT_ELECTIONS` in `web/lib/results.ts`), the site shows it in place of this file.

### Results rehearsal, 20 December 2026

Both ran into a scratch folder. The October round was then read again, with the same figures, and published in `web/records/imported/results/`; the Puducherry copy was not.

| Election | Seats | Requests | Failures | Time | Result |
| --- | --- | --- | --- | --- | --- |
| Puducherry, May 2026, from saved copies | 30 of 30 | 33 | 0 | 10 seconds, all of it our own pause | 294 candidates, all matched to the candidate list; 8,66,139 votes; seats by party equal ECI's table in all 9 rows, independents included |
| Bye-elections, October 2026, live | 6 of 6 | 8 | 0 | 4 and 19 seconds in two runs | every candidate matched; ECI gives no party totals to compare |

No full election was still up, so Puducherry was read from the Internet Archive's copies of ECI's pages, taken on 5 May 2026 after the count. Its time therefore leaves out ECI's own response time. A second run of each changed nothing. The site's behaviour under counting-day load has not been seen. A run asks for about 43 pages for Goa and 425 for Uttar Pradesh once every seat is declared.

## ADR figures for 2024 candidates (local only)

`npm --prefix data run export:adr-winners` writes two ignored files in `data/raw/public-profiles/`: `adr-winners-2024.json`, which the local MP pages read for declared cases, assets and liabilities, and `adr-candidates-2024.json`, every 2024 general-election candidate, which the local candidate pages read. Winners in the second file carry the same joined figures; for other candidates the public dataset is the only readable copy, so their figures are marked as from it alone. On 2026-11-08 it held 7,680 candidates, 5,900 with assets. Without the files, pages show none of these figures.

It needs three ignored files in `data/raw/myneta-dashboard/`: `candidates.csv` from [myneta-dashboard](https://github.com/AandK1412/myneta-dashboard), `source.json` naming that commit, and `winners-page.html`, one saved copy of MyNeta's 2024 winners page. Each copy leaves different rows blank. MyNeta replaces every ninth row of the page with a script; do not decode it. A blank stays blank and a disagreement between the copies drops the figure.

Do not commit or deploy this data until ADR has answered; see `docs/data-sources/rights-audit.md`.

## Candidate affidavits

`npm --prefix data run sync -- eci-affidavits-jaipur-2024` collects the Form 26 affidavits of every candidate in the seats listed in `AFFIDAVIT_SEATS` in `src/eci-affidavits.ts`. It runs only when named, never on the schedule. For each candidate it:

- keeps the scan in the private blob store under `eci-affidavits/`;
- saves the age typed on the portal as a `filing.age` draft for review;
- finds the page where the abstract (Part B) starts, and lists it in a worklist under ignored `data/raw/affidavits/`.

It needs `pdfinfo` and `pdftoppm` (`brew install poppler`), `tesseract`, and Tesseract's Hindi model, because most Rajasthan filings are in Hindi:

```sh
mkdir -p data/tessdata
for language in hin eng; do curl -L -o "data/tessdata/$language.traineddata" "https://github.com/tesseract-ocr/tessdata_fast/raw/main/$language.traineddata"; done
```

OCR only finds the page. It reads no figure as a value. In a test on the 13 Jaipur 2024 filings, on 2 November 2026, assets read by Tesseract from the abstract's table matched the hand-checked totals in none of 10 cases, and it proposed false zeros and false criminal case counts. Hand-checked assets equal movable plus immovable current value across self, spouse and dependents, and liabilities equal the undisputed rows.

On 28 filings from Jaipur and Jaipur Rural, OCR found the abstract in 25; a person looks through the other 3. A filing whose heading is unreadable is found by its asset table and starts one page early. Portal age matched the hand-checked age in 11 of 12 Jaipur filings; Shashank Singh Arya is 34 on the portal, but his affidavit says 36, as the hand-checked record does (checked 2026-11-07). The portal's typed age can be wrong, so the affidavit decides. Pradeep Verma's affidavit gives his full name, Pradeep Kumar Duchaniya; party and age match ECI's results, and the Viratnagar it names is where he is enrolled as a voter, not his seat.

Scans average about 6 MB. Nothing here reaches the site until decision 6.

## Rajasthan bye-elections since 2023

Nine seats have voted again since 2023: Bagidora (April 2024), seven seats (November 2024) and Anta (November 2025). CEO Rajasthan publishes their returns (Form 21E) and Bagidora's result gazette only as scanned images, so they are transcribed by hand in `extractions/rajasthan-bye-elections-2024-2025.json`. Each entry records the PDF's SHA-256, page, every candidate row and the totals.

Before anyone reviews them, the import checks that candidate votes add up to the return's valid votes, that the declared winner is the named row and has the most votes, and that the downloaded PDF is the one that was transcribed. Namesakes in one seat, such as the two Anil Kumar Kataras in Chorasi, become separate people. Bagidora's gazette gives the winner only.

```sh
npm --prefix data run sync -- ceo-rajasthan-bye-election-returns
npm --prefix data run review:batch -- <PDF URL> --transcription --compared-with-document --reviewer=<your name> "--reason=<what you compared>"
```

A transcription is approved one document at a time by a named person who compared it with the document; the automated checker cannot approve one. After approval, `export:elections` writes each round to `web/records/generated/<election id>.json` on the 2023 seat numbering; until then it reports the round as waiting for review and the site flags those seats. The CEO host needs legacy TLS renegotiation, so its fetcher accepts only the listed official URLs and keeps certificate checks on.

## Elections, seats and contests

Results attach to an entity graph: election, contest (one per seat in one election), area (the seat) and candidacy (one person in one contest). The curated calendar in `web/records/elections.ts` is the list of elections; every election with published results must have a calendar record.

```sh
npm --prefix data run sync -- eci-ge2019-results eci-ge2014-results
npm --prefix data run review:batch -- <report 33 URL> --reviewer=automated-batch-check "--reason=<checks and approval>"
npm --prefix data run export:elections
```

`export:elections` publishes approved 2019 and 2014 results, writes `web/records/generated/lok-sabha-2019.json` and `lok-sabha-2014.json` in the same shape as 2024, and links all three elections in the database. Running it again adds nothing new.

Seats are matched across elections by state and seat name, after dropping the "(SC)" or "(ST)" older files add to the name. Nothing else is guessed. The export lists every older seat with no 2024 match: Assam's seats redrawn in 2023, Telangana seats listed under Andhra Pradesh in 2014, Ladakh and Dadra and Nagar Haveli changing status, and spelling variants such as Secundrabad and Gauhati. These stay separate until a reviewed alias list exists.

The older reports have no seat numbers and no vote-share column; vote share and valid votes are calculated and marked as derived. ECI's 2014 detailed file leaves out 32 seats in Chhattisgarh and Odisha; those appear with the winner and margin from ECI's list of successful candidates and no candidate rows.
