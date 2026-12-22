# Gnome Share

Gnome Share is a small self-hosted file sharing application for personal use. It
lets you upload files, create expiring share links, and protect shares with
passwords or view limits.

Anyone who has a share's link can open it, unless you set a password. The links are
random, so that they're hard to guess. The app doesn't send emails: you copy the link
and send it to people yourself.

This project is a fork of
[Pingvin Share](https://github.com/stonith404/pingvin-share) by
[stonith404](https://github.com/stonith404). It has been simplified for one
English-language deployment and intentionally does not include LDAP, S3 storage,
permanent shares, or emails.

## Features

- Local-disk file storage for a single VM/container.
- Expiring share links with optional password and maximum-view protection.
- Reverse shares for collecting files from other people.
- Admin UI for users, shares, and configuration.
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

Password attempts are limited to 20 per IP address every 5 minutes. Without this
setting, all visitors appear to come from the proxy and share one allowance.

The proxy has to replace any `X-Forwarded-For` header that visitors send, or they can
fake their address and get around the limit. Traefik does this unless
`forwardedHeaders.insecure` is on. Going straight to port 3000 also gets around it, so
open that port only to the proxy if you can.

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

- Node.js 24, as in CI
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

Settings are defined in `backend/prisma/seed/config-variables.ts` and described in
`frontend/src/i18n/translations/en-US.ts`. After changing either, regenerate
`config.example.yaml`:

```sh
cd backend
npm run generate-example-config
```

## Testing and CI

CI builds the backend and frontend, runs the unit and system tests, checks that a
pull request doesn't bring in packages with known high-severity vulnerabilities,
and verifies that `config.example.yaml` matches the generated config defaults. It
also builds the Docker image and checks that it starts.

Backend unit tests are additive and live in `backend/test/*.spec.ts`. Existing
Newman system tests remain in `backend/test/newman-system-tests.json`.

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
