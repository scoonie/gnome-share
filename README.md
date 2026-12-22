# Gnome Share

Gnome Share is a small self-hosted file sharing application for personal use. It
lets you upload files, create expiring share links, protect shares with passwords
or view limits, and optionally notify recipients by email.

This project is a fork of
[Pingvin Share](https://github.com/stonith404/pingvin-share) by
[stonith404](https://github.com/stonith404). It has been simplified for one
English-language deployment and intentionally does not include LDAP, S3 storage,
or permanent shares.

## Features

- Local-disk file storage for a single VM/container.
- Expiring share links with optional password and maximum-view protection.
- Reverse shares for collecting files from other people.
- Admin UI for users, shares, and configuration.
- Optional SMTP notifications.
- Optional OAuth/OIDC login and TOTP two-factor authentication.
- Optional ClamAV scanning when configured.

## Quick start with Docker

```sh
docker compose up -d
```

The default compose file exposes the application on <http://localhost:3000> and
stores data in `./data`.

If you run Gnome Share behind a reverse proxy, set:

```yaml
environment:
  - TRUST_PROXY=true
```

If the reverse proxy terminates HTTPS, also enable secure cookies in the admin
configuration or `config.yaml`:

```yaml
general:
  secureCookies: "true"
```

## Configuration

Most settings can be changed in the admin UI. You can also mount a `config.yaml`
file into `/opt/app/config.yaml`; see `config.example.yaml` for the supported
keys and defaults.

When a config file is present, UI editing is disabled for those settings.

## Development

Requirements:

- Node.js 20 or newer (CI uses Node.js 24)
- npm

Backend:

```sh
cd backend
npm ci
DATABASE_URL='file:./data/gnome-share.db?connection_limit=1' npx prisma generate
npm run build
npm run test:unit
```

Frontend:

```sh
cd frontend
npm ci
npm run build
```

Regenerate the example config after changing config defaults or descriptions:

```sh
cd scripts
npm ci
npm run generate-example-config
```

`backend/prisma/seed/config-variables.ts` is the single source of truth for
config metadata (keys, types, defaults, secret/locked flags). It **must** remain
importable by `scripts/generate-example-config.ts` without generating backend
artifacts or running `prisma generate`. Do not add imports from
`../../src/generated/prisma/client`, instantiate `PrismaClient`, read from the
database, or trigger any seed/backend startup side effects from that file.
All Prisma and database usage belongs in `config.seed.ts`.

## Testing and CI

CI builds the backend and frontend, runs the unit and system tests, checks that a
pull request doesn't bring in packages with known high-severity vulnerabilities,
and verifies that `config.example.yaml` matches the generated config defaults.

Backend unit tests are additive and live in `backend/test/*.spec.ts`. Existing
Newman system tests remain in `backend/test/newman-system-tests.json`.

## Quick start with Docker

```sh
docker compose up -d
```

The default compose file exposes the application on <http://localhost:3000> and
stores data in `./data`.

If you run Gnome Share behind a reverse proxy, set:

```yaml
environment:
  - TRUST_PROXY=true
```

If the reverse proxy terminates HTTPS, also enable secure cookies in the admin
configuration or `config.yaml`:

```yaml
general:
  secureCookies: "true"
```

## Configuration

Most settings can be changed in the admin UI. You can also mount a `config.yaml`
file into `/opt/app/config.yaml`; see `config.example.yaml` for the supported
keys and defaults.

When a config file is present, UI editing is disabled for those settings.

## Development

Requirements:

- Node.js 20 or newer (CI uses Node.js 24)
- npm

Backend:

```sh
cd backend
npm ci
DATABASE_URL='file:./data/gnome-share.db?connection_limit=1' npx prisma generate
npm run build
```

Frontend:

```sh
cd frontend
npm ci
npm run build
```

### Config example generation

`scripts/generate-example-config.ts` regenerates `config.example.yaml` from the
static config metadata in `backend/prisma/seed/config-variables.ts`.

Regenerate the example config after changing config defaults or descriptions:

```sh
cd scripts
npm ci
npm run generate-example-config
```

**Important:** The `scripts` CI job installs only the `scripts` package
dependencies — it does **not** run `backend npm ci`, build the backend, or run
`prisma generate`. This means `backend/src/generated/prisma/client` is not
present when the script runs.

To keep `scripts/generate-example-config.ts` importable from that environment,
`backend/prisma/seed/config-variables.ts` must stay safe to import without any
generated backend artifacts. Specifically it must only contain:

- Static config metadata (`configVariables` export)
- Local structural type definitions
- Standard-library imports (e.g. `crypto`)

Do **not** add any of the following to `config-variables.ts`:

- `import … from "../../src/generated/prisma/client"` (generated, requires
  `prisma generate`)
- Instantiate `PrismaClient` or read from the database
- Run seed or backend startup side effects

Executable seed logic (database writes, migrations) belongs in
`backend/prisma/seed/config.seed.ts`, which is not imported by the scripts job.

## Testing and CI

CI builds the backend and frontend, runs the unit and system tests, checks that a
pull request doesn't bring in packages with known high-severity vulnerabilities,
and verifies that `config.example.yaml` matches the generated config defaults.

## Dependency updates

Dependabot checks for updates weekly. Minor and patch updates merge themselves
once the required checks pass. Major updates wait for someone to review and merge
them. NestJS is held on version 11 for now; `.github/dependabot.yml` explains why.

`backend/package.json` has an `overrides` block. Each entry replaces an outdated
package that sits inside one of our dependencies and has a known vulnerability:

| Inside           | Replaced                                                              | Used by                           |
| ---------------- | --------------------------------------------------------------------- | --------------------------------- |
| `@prisma/config` | `effect`                                                              | the app                           |
| `prisma`         | `mysql2`                                                              | the app (installed, but not used) |
| `archiver`       | `readdir-glob`                                                        | the app (zip downloads)           |
| `newman`         | `flatted`, `handlebars`, `lodash`, `node-forge`, `qs`, `underscore`   | system tests only, never shipped  |

The replacements are also listed as normal dependencies, and the overrides point
at those with `$name`. That is what lets Dependabot update them. Avoid overrides
with a fixed version number, because they go stale and block later fixes.

To see whether an override is still needed, delete it along with its matching
dependency, then run `npm install` and `npm audit`. If the audit is no worse,
leave it out.

## Migrating from Pingvin Share

If you are upgrading from a Pingvin Share installation, the database file
`pingvin-share.db` will be automatically renamed to `gnome-share.db` on first
startup as long as `DATABASE_URL` is not explicitly set.

If the automatic rename did not work for any reason, manually rename the file
before starting the application:

```sh
mv data/pingvin-share.db data/gnome-share.db
# Also rename auxiliary database files if they exist:
mv data/pingvin-share.db-wal data/gnome-share.db-wal 2>/dev/null || true
mv data/pingvin-share.db-shm data/gnome-share.db-shm 2>/dev/null || true
mv data/pingvin-share.db-journal data/gnome-share.db-journal 2>/dev/null || true
```

## License

See `LICENSE`.
