# Delivery

How mimimi gets from main to the cluster, and what gitops holds for it. The pipeline is the fleet's standard one: CI on
every push and pull request, then a release workflow that versions, builds the images, and writes their tags into the
umbrella chart, which Argo CD deploys.

## The pipeline

- **CI** (`.github/workflows/ci.yml`) runs on every push and pull request:
  - checks: lint, formatting, the charts (`helm lint --strict`), types, unit tests and the production builds;
  - the database: the API's tests with production's roles (`db/local/init.sh`), then the check that `db/schema.sql` and
    the Kysely types are what the migrations make;
  - the speech tests with the real voices, and the end-to-end tests in headless Chromium.

  Pull requests run on GitHub's runners; main runs on the self-hosted one. Every pull request needs a changeset
  (`pnpm release:note`, or `pnpm release:empty` for docs or CI), and every changed deployable must be in it
  (`scripts/check-deployables-released.sh`; a change to the web app or the domain package changes the server).

- **Release** (`.github/workflows/release.yml`) runs after CI passes on main:
  1. `changeset version` and a commit;
  2. an image for each deployable whose version is ahead of its tag in `helm-charts/mimimi/values.yaml`
     (`scripts/release-plan.sh`), pushed as `harbor.danilupion.com/mimimi/<component>:<version>.<short sha>`;
  3. the tags written into the chart, and git tags `mimimi-<component>-v<tag>`.
- **Deployables**: the migrations (`db`) and the server (`apps/server`, with the built web app and the enabled voices
  inside). Each has its `Dockerfile` (build context: the repository root) and its subchart in `<package>/helm-chart`.

## In the cluster

One namespace, `mimimi`, synced by Argo CD in waves:

1. **-2**: the SealedSecrets (the two connection strings, the registry pull secret).
2. **-1**: the migration Job (a Sync hook), as `mimimi_owner`. A failed migration rolls back and stops the sync; the
   running pod keeps serving.
3. **0**: the server, as `mimimi_app` (it refuses to start as the owner), and its audio volume.

- **The MP3s** are on the `mimimi-server-audio` volume (`local-path`), which neither Helm nor Argo CD deletes. Nothing
  enforces its size, so the server stops making recordings at `audioMaxMb`.
- The pod runs as non-root on a read-only root filesystem.
- With each subchart's `networkPolicy.enabled`, only the public gateway's Envoy pods reach the server, nothing reaches
  the migration Job, and both reach only DNS and Postgres. With both on, any other pod in the namespace is cut off.
- PostgreSQL takes connections only from the namespaces its own policy lists, `mimimi` among them.
- `TRUST_PROXY` is on, so the rate limits count the address the gateway adds to `X-Forwarded-For`, in memory only.
- The host is `mimimi.danilupion.com`. The public gateway's wildcard certificate covers it, and external-dns makes its
  record from the route.

## What gitops holds

- `clusters/danilupion-com/values/data/postgresql.yaml`: the `mimimi` database, owned by `mimimi_owner`, with the
  extra role `mimimi_app`.
- `catalog/apps/mimimi/`: the ApplicationSet (the chart `helm-charts/mimimi` on main) and its values.
- `clusters/danilupion-com/values/apps/mimimi.yaml`: the images' repositories, the secrets' names, `publicOrigin`, the
  route on `gateway-public`, and the network policies.
- `clusters/danilupion-com/resources/apps/mimimi/`: the SealedSecrets and the default ServiceAccount, which pulls with
  `mimimi-harbor-pull`.
- `clusters/danilupion-com/projects/apps.yaml` and `kustomization.yaml`: the repository, the namespace and the
  ApplicationSet.
- `clusters/juggernaut/resources/dev/actions-runner-controller/runner-mimimi.yaml`: the CI runner.

### Outside git

- **GitHub**: Actions allowed to push to main (the release commits).
- **Harbor**: a `mimimi` project with its tag-retention rule (the 5 most recently pushed); a pull robot,
  `robot$mimimi-pull` (pull only on that project); and push rights on it for the robot behind the runners'
  `harbor-docker-config`.

### Secrets

Each script writes SealedSecrets into a gitops checkout, sealed for danilupion.com:

- `scripts/seal-gitops-secrets.sh <gitops>`: both roles' passwords and connection strings. First setup only: it
  refuses to overwrite.
- `scripts/seal-registry-pull-secret.sh <gitops>`: the pull robot's, after checking it with Harbor.

## Day two

- **Rollback**: set older tags (Harbor keeps the last 5) in `helm-charts/mimimi/values.yaml` and push. Migrations are
  forward-only: a rollback past one needs a new migration that undoes it.
- **Changing the voices**: `apps/server/voices.json` and a changeset for `@mimimi/server` (see the README).
- **Rotating a database password**: delete its files and seal again by hand; the provisioning hook applies the new
  password on the database's next sync.
- **No room for new recordings** ("No room" in the logs, and a 503 for whoever makes one): what exists keeps working.
  Raise `audioMaxMb`, or delete creations and their files (see the README) and restart the server, which counts them
  when it starts.
- **Logs**: `kubectl logs -n mimimi deploy/mimimi-server`.
- **Backups**: PostgreSQL's nightly dumps include `mimimi`, and the node's nightly restic backup covers the audio
  volume. Losing the volume loses nothing for good: each recording is made again when its link is opened.
