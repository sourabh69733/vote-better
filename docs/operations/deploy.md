# Deploying Vote Better

| Part | Runs on | What it does |
| --- | --- | --- |
| Website | Vercel | Builds `web/` from `main`. Pages read JSON files committed under `web/records/`; no page view touches the database. |
| Database | Neon (Postgres) | Holds sources, snapshots, observations, review decisions, published facts and the sync run log. |
| Raw files | Cloudflare R2 | Holds the source files a sync on a fresh machine needs to read again. Private. |
| Sync | GitHub Actions | `.github/workflows/sync.yml` runs `sync --due`, then, if anything ran, `export:all` and one pull request with the changes. |

Nothing reaches the site until a person merges the data pull request. The website and the sync do not depend on each other, so either can go first.

## Checklist: what only you can do

Run every command from the repository root on the machine that holds `data/raw`. Steps 1 to 5 set up the sync, 6 and 7 the website.

### 0. Settle what may be public

The site goes public with whatever is in `main`. Clear or remove the parts listed under "Blocked" and "Next" in [status.md](../status.md) first: the ADR figures for 12 Jaipur candidates, the Sansad and MPLADS figures on the Jaipur profiles, and the legal review of the rights pages.

### 1. Database (Neon)

1. Sign in at [console.neon.tech](https://console.neon.tech) and click **New Project**. Choose region **AWS Asia Pacific (Singapore)**, the nearest to India; it cannot be changed later. Under **Services**, open **Postgres database** and choose version **16**. Click **Create project**.
2. Click **Connect** and turn **Connection pooling** off. It is on by default. The sync holds a lock that a pooled connection breaks.
3. Copy the connection string into the settings file in step 3 below. It is a password: keep it out of chats, issues and commits.

Worked if: the copied host has no `-pooler` in it.

### 2. Raw files (Cloudflare R2)

1. In the [Cloudflare dashboard](https://dash.cloudflare.com) open **R2 object storage**. The first time, complete the checkout. Use inside the free amount costs nothing; use past it is billed.
2. Click **Create bucket**, name it `vote-better-raw`, set **Location** to **Asia-Pacific**, and create it. Leave public access off.
3. Back on the R2 **Overview** page, under **Account Details**, click **Manage** next to **API Tokens**, then **Create Account API token**. Choose **Object Read & Write**, limit it to `vote-better-raw`, and create it.
4. Copy the **Access Key ID** and the **Secret Access Key** now. The secret is shown once.

Worked if: step 3's check says the bucket can write, read and delete.

### 3. Fill both, then check them

1. Create `data/.env.deploy`. Git ignores it. Keep the single quotes, because the database address contains `&`.

   ```sh
   DATABASE_URL='postgresql://...'
   BLOB_BUCKET='vote-better-raw'
   BLOB_ENDPOINT='https://<account ID>.r2.cloudflarestorage.com'
   BLOB_ACCESS_KEY_ID='...'
   BLOB_SECRET_ACCESS_KEY='...'
   NEXT_PUBLIC_SITE_URL='https://...'
   ```

   The endpoint stops at `.com`: leave off the bucket name if Cloudflare shows it. The site address is your domain, or the `https://<project>.vercel.app` address you will use at first.
2. Bring the local database up to date and copy it. This carries over every review decision.

   ```sh
   docker compose -f data/compose.yaml up -d --wait
   npm --prefix data run db:migrate
   pg_dump --format=custom --no-owner --no-acl --file "$HOME/vote-better-first.dump" "postgres://vote_better:local_dev_only@127.0.0.1:55432/vote_better"
   (set -a; . data/.env.deploy; pg_restore --no-owner --no-acl --dbname "$DATABASE_URL" "$HOME/vote-better-first.dump")
   ```

   The brackets matter: they stop the hosted address staying in the terminal, where later commands would use it. Restore only into an empty project. Keep the dump in your home folder as the first backup.
3. Upload the raw files. It can be run again if it stops.

   ```sh
   npm --prefix data run deploy:upload
   ```

   It sends 125 files, 27 MB: only the ECI and Rajasthan files the hosted sync uses. The rest of `data/raw` stays on your machine: affidavit scans hold personal data, and the MyNeta, Sansad, MPLADS and map files wait on reuse decisions.
4. Check everything.

   ```sh
   npm --prefix data run deploy:check
   ```

Worked if: it ends with `All 13 checks passed`. Each `FAIL` line says what to fix, and no line shows a secret. A Node warning about SSL modes is harmless.

### 4. GitHub

1. Send the five sync settings to GitHub as repository secrets. The site address is not one of them.

   ```sh
   grep -v NEXT_PUBLIC data/.env.deploy | gh secret set -f -
   ```

   Or add each by hand under **Settings → Secrets and variables → Actions → New repository secret**, without the quotes.
2. Under **Settings → Actions → General → Workflow permissions**, tick **Allow GitHub Actions to create and approve pull requests** and save. It is off now, and without it the sync cannot open its pull request.
3. Recommended: under **Settings → Rules → Rulesets**, add a branch ruleset for `main` that requires the status checks **Data worker**, **Website** and **PIN lookup**. `main` is not protected today, so a pull request with failing checks can still be merged.

Worked if: `gh secret list` shows `DATABASE_URL`, `BLOB_BUCKET`, `BLOB_ENDPOINT`, `BLOB_ACCESS_KEY_ID` and `BLOB_SECRET_ACCESS_KEY`. With none set, a run ends green and does nothing. With only some, it fails and names the missing ones.

### 5. First hosted sync

1. Know that `mospi-mplads-works` runs here, as decided on 25 December 2026, though its reuse terms are still unconfirmed (decision 10). The first run collects the tracked MPs' works from MoSPI and puts them in the pull request, then again each week. To stop it, mark the source `under-review` in `data/src/registry.ts`.
2. Open **Actions → Data sync → Run workflow** on `main`.
3. Open the run's **Sync due sources** step. Expect `Skipped, reuse not decided yet:` with four Sansad sources, then `eci-ge2024-results` and `mospi-mplads-works` ending in `succeeded`.
4. Open the pull request "Data update from the scheduled sync". Expect changes to `sync-status.json` and `mplads-works.json` and to no result file. The checks on it wait for you: click the button to approve and run them. Merge once they pass.

Worked if: the run is green, and a second run says `Nothing is due`.

If a source fails with a network error or HTTP 403, that site may refuse GitHub's servers, which are outside India. This could not be tested beforehand. Do not work around it: run that source from your own machine (see "Running a source yourself").

### 6. Website (Vercel)

1. In [Vercel](https://vercel.com/new), import the GitHub repository. Next to **Root Directory** click **Edit** and choose `web`. The framework is detected as Next.js.
2. Before the first deploy, add the environment variable `NEXT_PUBLIC_SITE_URL` with the same address as in step 3. Link previews, share images and the sitemap use it. A production build without it stops with a message.
3. Optional: add `NEXT_PUBLIC_CONTACT_EMAIL` with an address readers can write to. It appears on the contact page, so use one that can be public. Without it the page offers GitHub issues only.
4. Deploy. Then under **Settings → Functions → Function Regions** choose **Mumbai (bom1)**; the default is Washington. Redeploy for it to take effect.
5. Check **Settings → Environments → Production** says the branch is `main`.

Worked if: `/seats/rajasthan/jaipur` opens, `/seats/rajasthan/jaipur/opengraph-image` shows a picture, `/share/mp-role` shows its frames, and `/sitemap.xml` starts with your address, not `localhost`.

### 7. Domain

Add it under the project's **Settings → Domains** and set the DNS records Vercel shows. Then change `NEXT_PUBLIC_SITE_URL` to it and redeploy, because pages keep the old address until then.

Worked if: the padlock shows, and a link pasted into WhatsApp shows a preview picture.

These stay off in production because their files are not in the repository: PIN search (`PIN_LOOKUP_FILE`, decision 8), and the Sansad MP directory (`VOTE_BETTER_MP_EXPORT`, decision 5). Research and mockup pages answer only in development.

## Do the free plans fit?

Limits read from the providers' pages on 25 December 2026. Our sizes were measured the same day.

| Service | Free limit | We need | Verdict |
| --- | --- | --- | --- |
| [Neon](https://neon.com/docs/introduction/plans) | 1 GB storage, 5 GB sent a month, 100 compute hours | 120 MB stored. A full export sends 43 MB, and a run with no new result sends under 0.1 MB. | Fits. At a limit Neon stops the database until the next month. |
| [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) | 10 GB, 1 million writes, 10 million reads a month | 27 MB. All of `data/raw` is 1.0 GB. | Fits easily. |
| [GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | Free for public repositories, 6 hours a job | Minutes for most runs | Fits while the repository is public. |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 1 million requests, 100 GB, 4 CPU hours, 200,000 page-cache writes a month | See below | A quiet launch only. **Too small to rely on for counting day.** |

Vercel Hobby in detail:

- A first visit makes 12 to 15 requests and downloads about 0.3 MB, so 1 million requests is about 70,000 first visits a month.
- The 8,359 candidate pages are drawn when first opened and stored at about 11 write units each, so one crawl of all of them takes about 92,000 of the 200,000 units. Every deploy starts with an empty page cache, so two crawls after two deploys use nearly all of it.
- Past a limit you wait until 30 days have passed. You cannot buy more. [Pro](https://vercel.com/docs/plans/pro-plan) costs $20 a month. Move to it before counting day, or before any campaign that could bring a crowd.
- Vercel's [terms](https://vercel.com/legal/terms) allow Hobby only for personal or non-commercial use, and do not say where donations or adverts stand. A free site with neither looks fine, but that is a reading, not Vercel's answer. Ask Vercel before taking money of any kind.

## Day to day

- **When the sync runs.** The workflow asks for a run every hour, but GitHub really starts one every 3 to 7 hours (17 to 19 December 2026). On a nomination deadline or counting day, start runs by hand: **Actions → Data sync → Run workflow**. GitHub also switches a scheduled workflow off after 60 days without activity in a public repository; turn it on again on its page under **Actions**.
- **Data pull request.** The workflow keeps one open pull request on the `data-sync` branch and rebuilds it from `main` on each run that finds something due. Its description lists the sources that ran and what the export wrote. Merge it before starting another run; Vercel then deploys `main`. The website tests check every result file's seats and totals.
- **Checks on that pull request.** GitHub holds them until you approve them on the pull request. To have them start by themselves, create a fine-grained token (**Settings → Developer settings → Personal access tokens**) for this repository only, with Contents and Pull requests set to read and write, and save it as the secret `DATA_PR_TOKEN`.
- **Undecided sources.** The hosted sync skips every source marked `under-review` in `data/src/registry.ts` and names them in its log. After a decision, change the mark there.
- **Failures.** A failed source opens an issue labelled `sync-failure`, or adds a comment to the open one, with a link to the run. It is retried after 1, 2, 4 hours and so on, up to a week. The issue closes after the next sync that ran something with no failures.
- **Freshness.** The About page lists every source with the day it was last checked, and marks it overdue once twice its refresh interval has passed.
- **After a change to the export code**, run a full `export:all` yourself. The hosted run rebuilds results only when a published result changes.

### Running a source yourself

From now on the hosted database is the record. Reviews and imports made against the local one do not reach the site. To run a command against the hosted database and bucket:

```sh
(set -a; . data/.env.deploy; AWS_ACCESS_KEY_ID=$BLOB_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$BLOB_SECRET_ACCESS_KEY; npm --prefix data run sync -- <source-id>)
```

Always name the source. `--due` on your machine also collects the undecided ones. Then run `export:all` the same way, and commit the changed files under `web/records`.

## Backup

- **What the site shows** is in git, with its history.
- **Database.** Neon's free plan can go back 6 hours only. Copy it once a week, and before any large import or review:

  ```sh
  (set -a; . data/.env.deploy; pg_dump --format=custom --no-owner --no-acl --file "$HOME/vote-better-$(date +%F).dump" "$DATABASE_URL")
  ```

  To restore, create a new Neon project, repeat the `pg_restore` line in step 3 with the new address, run `deploy:check`, and update the `DATABASE_URL` secret. Your dump holds everything up to the day it was made.
- **Raw files.** R2 keeps no old versions. Most of `data/raw` (1.0 GB) exists only on your machine, so include it in that machine's own backup, on a second disk.

## Undo a bad deploy

1. **Put the last version back.** In Vercel open the project, and on the **Production Deployment** tile choose **Instant Rollback**, then confirm. Hobby can go back one deploy only. This takes effect without a build.
2. **Fix `main`.** Open the merged pull request on GitHub, click **Revert**, and merge the new pull request once its checks pass.
3. **Turn deploys back on.** After a rollback Vercel stops putting new deploys on your domain. On the same tile click **Manage**, choose the fixed deployment and confirm. Until you do, later merges do not go live.

For wrong data, do the same: reverting the data pull request restores the old files. If the database is wrong too, the next export would bring the mistake back, so correct it there (a review decision, or a restore) before starting another sync. To stop the sync meanwhile, open **Actions → Data sync**, and in the **⋯** menu choose **Disable workflow**.
