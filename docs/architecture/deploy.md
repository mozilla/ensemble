# Deploy

This file describes where the built site is hosted, how requests reach it, who can change it, and
how it is deployed. It records what was verified on 2026-11-06, and the GitHub environment settings
and rulesets as of 2026-12-09; every claim names its source so it can be re-checked. Deploys run from
`.github/workflows/deploy.yml`; see "How deploys work" below.

For the data the site renders, see `data-pipeline.md`. For the code, see `frontend.md`.

## Terms

GCS = Google Cloud Storage, a static file server.
CDN = Google Cloud CDN, caching in front of a Google global HTTPS load balancer.
Tenant = a unit of infrastructure in `mozilla/webservices-infra`, with its own GCP projects,
Terraform, and owning team.
Workgroup = a managed group of people granted access to GCP resources.

## Where the site is served from

| | Prod | Stage |
|---|---|---|
| GCP project | `moz-fx-data-static-websit-8565` | `moz-fx-data-static-websit-f7e0` |
| Bucket | `moz-fx-data-static-websit-8565-ensemble` | `moz-fx-data-static-websit-f7e0-ensemble` |
| Hostname | `data.firefox.com` | `dfc-stage.data-static-websites.nonprod.webservices.mozgcp.net` |
| DNS | CNAME to `dfc-prod.data-static-websites.prod.webservices.mozgcp.net` | no vanity domain |
| Front-end content | the latest GitHub release, from 2.0.0 on | the latest push to `main`, or a branch deployed by hand for a demo |
| `datasets/` content | rewritten weekly by the transposer | snapshot from 2023-06-19, never updated |
| Deep links | work (see below) | work (see below) |

Both buckets belong to the `data-static-websites` tenant in
[`mozilla/webservices-infra`](https://github.com/mozilla/webservices-infra/tree/main/data-static-websites),
a shared tenant that also hosts telemetry.mozilla.org, performance.mozilla.org,
analysis-output.telemetry.mozilla.org, firefox-admin-docs.mozilla.org, and protosaur.dev. Its
Terraform is owned by `@mozilla/cloud-engineering-wg` (CODEOWNERS) and its GCP projects are
administered by the `dataplatform/admins` workgroup. The tenant's `risk_level` is `low`.

Ensemble is one entry, keyed `"ensemble"`, in the `cdn` map in `tf/prod/locals.tf` and
`tf/stage/locals.tf`, plus a `module "ensemble_bucket"` block in each environment's `cdn.tf`. Both
were added by Data Engineering in June 2023 (`d0975e2519` stage, `609c8b4fb8` prod) when the site
moved from AWS to GCP. Stage was uploaded to once, as part of that move, and not again until the
deploy workflow below.

## How requests are served

**Load balancer and CDN.** Each `cdn` entry gets a global HTTPS load balancer, a Google-managed
certificate, and a backend bucket with Cloud CDN enabled, via
`mozilla/terraform-modules//google_cdn-external` (tag `google_cdn-external-0.4.0`). The CDN policy
is `FORCE_CACHE_ALL`, `max_ttl = 0`, `serve_while_stale = 86400`. In practice the edge caches every
object, revalidates on the next request, and may serve a stale copy for up to a day while it does.
Live responses carry `age:` headers of several hours. Purging the cache needs
`compute.urlMaps.invalidateCache` on the tenant's project, which bucket-level access does not
include.

**Cache headers.** The CDN rewrites every outgoing `cache-control` to `public,max-age=0`. On the
objects themselves, the deploy workflow sets the headers listed under "How deploys work", including
`immutable` on content-hashed assets. Even so, long-lived caching of hashed assets is not in effect
at the edge and cannot be achieved by object metadata alone while `FORCE_CACHE_ALL` is set.

**Deep links.** The URL map has no rewrite rules. Deep links work because the bucket holds objects
named `dashboard/hardware` and `dashboard/user-activity`, each a copy of `index.html`. The deploy workflow re-uploads them on every deploy; any other deploy process has
to recreate these copies, one per route in `src/config.json`. The object `contact`, where there used
to be a page, holds `public/contact.html`, which sends visitors to the home page. The object
`dashboard/usage-behavior`, where there used to be a dashboard, holds `public/usage-behavior.html`,
which sends visitors to User Activity, where its Top Languages chart moved.

**404s.** Unknown paths and trailing-slash variants (`/dashboard/hardware/`) return GCS's XML 404
with HTTP status 404. The bucket's website configuration names `404.html`, but load-balancer backend
buckets ignore that setting and no `404.html` object exists anyway.

**CORS.** The bucket allows `GET` and `HEAD` from any origin, which is why any copy of the site on
any host can read prod's `datasets/`.

## Who can write to the buckets

`tf/modules/static_bucket/main.tf` grants `roles/storage.legacyBucketReader` and
`roles/storage.legacyBucketWriter` to the workgroups `dataplatform/airflow-gke`,
`dataplatform/airflow-dataproc`, `dataplatform/developers`, `data-science/developers`, and, since
2026-09-23, `marketing/admins` (webservices-infra PR #12598, requested in DENG-11646). Objects are
publicly readable through the bucket's default object ACL.

`marketing/admins` membership gives write access to the two buckets only, not to the projects
around them: no console access to the load balancer, CDN, logs, or monitoring. Data Engineering
said in DENG-11646 that they will make no further changes to the website side.

GitHub Actions deploys through a dedicated `ensemble-deploy` service account in each project,
defined in `data-static-websites/tf/{stage,prod}/ensemble_deploy.tf` (webservices-infra PR #13480,
merged 2026-11-06). It holds `roles/storage.objectUser` on the ensemble bucket only, and
`roles/iam.workloadIdentityUser` for the principal
`principal://iam.googleapis.com/projects/324168772199/locations/global/workloadIdentityPools/github-actions/subject/repo:mozilla/ensemble:environment:<stage|prod>`,
so only a job admitted to the matching GitHub environment can impersonate it. No keys exist anywhere.

The `stage` GitHub environment admits any branch or tag, so branches can be demoed there. The
`prod` environment admits only tags. A job runs the workflow file from the ref it runs on. So anyone
with write access to the repository can push a branch whose workflow uses stage's service account
however it likes, and anyone who can push a tag can do the same with prod's.

The `Tags` ruleset lets only repository admins and maintainers create, move, or delete tags. That
includes the tag `gh release create` makes, so only they can publish a release.

The prod deploy's check that its commit is merged (see "How deploys work") runs from the tag's own
workflow. So it only stops a release of the wrong commit if that commit's workflow includes the
check. A tag on an unmerged branch that hasn't merged `main` since the check was added runs the
older workflow, which deploys to prod with no check at all. The ruleset limits who can make that
mistake to admins and maintainers, but nothing stops them making it. Release only with `--target`
set to a SHA on `main`, as "Releasing to prod" says.

## How the data shares the bucket

The weekly Airflow DAG described in `data-pipeline.md` runs `ensemble-transposer` with
`GCS_BUCKET_NAME=moz-fx-data-static-websit-8565-ensemble`
([`dags/firefox_public_data_report.py`](https://github.com/mozilla/telemetry-airflow/blob/main/dags/firefox_public_data_report.py)).
The transposer writes each `datasets/<platform>/<dataset>/.../index.json` with an in-place save; it
never lists or deletes. It writes to prod only. Data Engineering confirmed in DENG-11646 that the
bucket name can be changed in Airflow on request.

The front-end files and `datasets/` share one bucket root. A sync that deletes destination objects
missing from the source (`gsutil rsync -d`, `gcloud storage rsync --delete-unmatched-destination-objects`)
run against the bucket root would delete the live data. Any deploy must exclude `datasets/` or sync
only its own prefixes.

## How deploys work

`.github/workflows/deploy.yml`. A push to `main` deploys to stage. Publishing a GitHub release (not
a pre-release) deploys to prod. A manual run deploys the ref it runs from to a chosen environment.
The `stage` GitHub environment accepts any branch. The `prod` environment only accepts tags, so a
prod re-run or rollback is "run the workflow from tag X". Deploys to one environment are serialised
and never cancelled midway. While one runs, GitHub keeps only the newest waiting deploy to the same
environment and cancels any older one.

Before a prod deploy gets credentials, the `target` job checks two things through the GitHub API:

1. The commit is on `main`.
2. The stage deploy that ran when the commit was pushed to this repository's `main` succeeded,
   smoke test included. Only that push run counts. A manual run doesn't, even from `main`, and
   neither does a pull-request run whose branch happens to be called `main`.

If either check fails, nothing is built or uploaded. Every release so far, 2.0.0 to 2.3.0, passes
both, so a rollback to any of them still works.

The `deploy` job builds with `npm run build` (Stylus, then Vite, then `version.json`; no source
maps), authenticates with Workload Identity Federation (no secrets in the repo), then uploads in this order:

1. `assets/`, with `cache-control: public, max-age=31536000, immutable`.
2. `img/`, `manifest.json`, `contribute.json` and the Search Console file, one hour.
3. `index.html` and `version.json`, `no-cache, max-age=0, must-revalidate`, last so a visitor never
   sees a new page before its assets exist.
4. A copy of `index.html` at `dashboard/<key>` for each dashboard in `src/config.json`, with an
   explicit `text/html` content type. These are the deep links. `contact.html` goes to `contact` the
   same way, and sends anyone who follows an old link to the Contact page home. `usage-behavior.html`
   goes to `dashboard/usage-behavior`, and sends old Usage Behavior links to User Activity.

The build gets `VITE_PLAUSIBLE_SCRIPT_URL` from the `PLAUSIBLE_SCRIPT_URL` variable of the GitHub environment it deploys to, which is how stage and prod report to different Plausible sites. The variable must be a per-site script on `pa.firefox.com` (`https://pa.firefox.com/js/pa-<id>.js`); the build step fails if it is unset or anything else, because the app would otherwise deploy with analytics silently off. After the upload, the site check confirms that script is served as JavaScript. Neither check confirms that page views are recorded; after changing the variable, visit stage and look for the visit in its Plausible site.

Nothing is deleted: no rsync, no delete flags. `datasets/` is never touched, and old hashed assets
stay in the bucket because the CDN can serve a stale `index.html` for a while after an upload.

The workflow then checks `version.json` straight from the bucket, waits (bounded at five minutes) for
the public URL to serve the new bundle at the root and every route and the redirects at `/contact` and `/dashboard/usage-behavior`,
checks an unknown path still 404s and the hardware dataset still answers.

A separate `smoke-test` job then checks the public URL serves this run's commit, waiting up to two
minutes for a stale CDN copy of `version.json`. It runs the live Playwright project against the
site, then checks the commit again. Re-running only a failed smoke test keeps the run's earlier
deploy, so if another deploy has replaced the site since, the smoke test fails instead of testing
that other build. Re-run the whole run instead. A failed smoke test does not undo the deploy; it
flags it.

## Demoing a branch on stage

Any branch pushed to `mozilla/ensemble` can be deployed to stage to show it to someone, at
<https://dfc-stage.data-static-websites.nonprod.webservices.mozgcp.net>. `.claude/settings.json`
denies Claude `gh workflow run`, so run these commands yourself.

1. Push the branch to `mozilla`.
2. Start the deploy, either with `gh workflow run deploy.yml --ref <branch> -f environment=stage`
   or on GitHub under Actions → Deploy → Run workflow, picking the branch.
3. Watch it. The run takes a few seconds to appear:

   ```sh
   gh run list --workflow=deploy.yml --branch <branch> --limit 1
   gh run watch <id> --exit-status
   ```

4. Check that `curl -s https://dfc-stage.data-static-websites.nonprod.webservices.mozgcp.net/version.json`
   reports the branch's commit. The version it reports is whatever the branch's `package.json` says,
   usually the last release's.
5. After the demo, put stage back on `main`: `gh workflow run deploy.yml --ref main -f environment=stage`.

The demo lasts until the next deploy to stage. A merge to `main` replaces it, and so does anyone
else's demo. The run uses the branch's own `deploy.yml`, so a branch that changes the workflow tries
that change out on stage. Demo runs never count towards a release, so a release can go out while
stage is showing a demo.

A demo's workflow runs with stage's service account, which can write or delete anything in the
stage bucket. Putting stage back on `main` overwrites `main`'s own files and nothing else. Anything
else a demo uploaded stays, such as a route `main` doesn't have, and no deploy restores stage's
`datasets/` snapshot. If a demo changes or removes that snapshot, later stage deploys fail their
dataset check until someone restores it by hand.

## Releasing to prod

Releases are tagged with the bare version, `2.1.0`, not `v2.1.0`. Run `/release` in Claude Code to
be walked through these steps. A human publishes every release: `/release` does the checks and the
bump PR, then gives you the commands for step 3, any re-run, and rollback to run yourself.
`.claude/settings.json` denies Claude `gh release create`, `gh release edit`, `gh workflow run`, and
the matching `gh api` calls. That rule only binds Claude. GitHub requires no approval (see step 4).

1. **Bump the version** in a PR that touches `package.json`, `package-lock.json`, and the version
   in `AGENTS.md`, as #513 did: `npm version 2.2.0 --no-git-tag-version`. The version isn't semver;
   see "Versioning" in the README. Merge it just before releasing.
2. **Check stage.** Every push to `main` deploys to stage. Pick the commit to release, usually the
   bump's merge commit, and wait for its stage deploy and smoke test to pass:
   `gh run list --workflow=deploy.yml --commit <sha>`. The prod deploy refuses the commit until
   they have. It doesn't matter if stage is showing a demo by then: the check reads the run, not
   the site. If that run failed or was cancelled, re-run the whole run (`gh run rerun <id>`), not
   only the failed job.
3. **Publish the release** from that exact commit. This creates the tag and starts the prod deploy:
   `gh release create 2.2.0 --target <sha> --title 2.2.0 --generate-notes`. Use the SHA, not
   `main`, which may have moved on to a commit stage hasn't checked. Don't mark it as a
   pre-release: pre-releases test the release mechanics and never reach prod.
4. **Watch the deploy.** The run takes a few seconds to appear, and its branch is the tag, so wait
   for that run rather than taking the latest one, which may be the previous release's:

   ```sh
   until id=$(gh run list --workflow=deploy.yml --event=release --branch 2.2.0 --json databaseId -q '.[0].databaseId') && [ -n "$id" ]; do sleep 5; done
   gh run watch "$id" --exit-status
   ```

   The `prod` environment needs no approval, only a tag. If the run fails at "Choose target"
   because the commit's stage deploy hadn't passed yet, wait for it to pass, then re-run the prod
   deploy: `gh run rerun "$id"`.
5. **Confirm what's live:** `curl -s https://data.firefox.com/version.json` should report the new
   version and the SHA you released.

To re-run a prod deploy or roll back, run the workflow from the tag:
`gh workflow run deploy.yml --ref 2.0.0 -f environment=prod`.

## How deploys have happened

- Until 2018-07 the site ran on Heroku with the create-react-app buildpack (`app.json`,
  `static.json`, removed in `ce1deb1`).
- 2018-07 to 2018-08 it ran as a Dockerflow container with an Express server (`production-server.js`,
  removed in `d3bb561`, whose message says DataOps would host it "as a static site behind a CDN").
- 2018-09 the transposer's output moved from its own Heroku app to the same domain (`d4b0820`).
- 2023-06 Data Engineering created the GCS buckets above and uploaded v1.2.0 to stage.
- 2025-05-12 someone uploaded v1.2.1 to prod by hand, then the four route copies. No record of the
  commands used exists.
- 2026-11-09 the GitHub Actions workflow above replaced hand uploads, with its first automated
  deploy to stage from commit `fdeafe0` (#480, WT-1916).
- The 2.0.0 GitHub release was the workflow's first deploy to prod, and the first Vite build there.
- 2026-12-09 the `stage` GitHub environment, which had accepted only `main`, was opened to every
  branch for demos. The `Tags` ruleset was added the same day, limiting tags to admins and
  maintainers.

## Open questions

- What else, if anything, is in the prod bucket besides the builds and `datasets/`. The v1.2.1
  create-react-app files are still there, since no deploy deletes. Needs a bucket listing with
  authenticated `gcloud`.
- The CDN policy still forces caching and rewrites every `cache-control` to `public,max-age=0`, so
  the headers set at upload are not yet honoured at the edge. Switching the ensemble entry to
  `CACHE_ALL_STATIC` with a long `max_ttl` is a pending follow-up in webservices-infra.

## Sources

- `webservices-infra/data-static-websites/{README.md,tf/prod/locals.tf,tf/prod/cdn.tf,tf/stage/locals.tf,tf/stage/cdn.tf,tf/modules/static_bucket/main.tf}`
  and `webservices-infra/CODEOWNERS`, at commit `0f9e89e9df` (2026-10-15).
- `mozilla/terraform-modules` `google_cdn-external/main.tf` at tag `google_cdn-external-0.4.0`.
- `mozilla/telemetry-airflow` `dags/firefox_public_data_report.py` and
  `mozilla/ensemble-transposer` `src/processData.js`, `main` on 2026-11-06.
- Live response headers from `data.firefox.com`, the stage hostname, and
  `storage.googleapis.com/<bucket>/<object>` for both buckets, 2026-11-06.
- Jira DENG-11646, webservices-infra PR #12598 and PR #13480.
- The `stage` and `prod` GitHub environment settings and the repository's rulesets, through the
  GitHub API, 2026-12-09.
