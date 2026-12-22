# Gnome Share

Self-hosted file sharing, forked from Pingvin Share. The app is feature complete:
work here is dependency updates, security fixes and bug fixes. Don't add features
or refactor unless the owner asks.

People copy a share's link and send it themselves. Two things follow from that, and
both are intended:

- Without a password, anyone who has the link can download the files.
- The app doesn't send emails.

## Never change the system tests

The system tests come from the original author and cover the app's vital
functions. This rule includes how they are run:

- `backend/test/newman-system-tests.json`
- `backend/scripts/run-system-tests.cjs`
- `.github/workflows/backend-system-tests.yml`

Don't edit, skip, filter, rename or loosen them, even to get a check passing. If
a system test fails, fix the change being tested or leave the update out. If you
think a system test itself has to change, stop and ask the owner first.

- CodeQL flags that workflow for having no `permissions` block. Don't edit the
  file to clear the alert.
- Leave Dependabot updates that touch that workflow for the owner to merge.

## Required checks

`main` only accepts pull requests that pass three checks, matched by name:
`Build & Test Backend`, `Build & Test Frontend` and `system-tests`.

- Don't add `paths` filters or job-level `if:` conditions to `ci.yml` or
  `backend-system-tests.yml`. A filtered-out workflow leaves the pull request
  waiting forever, and a skipped job counts as a pass without testing anything.
- Don't rename those jobs.
- Before merging, confirm that `system-tests` ran and passed on the latest commit.
  A skipped or missing check is not a pass.
- CI doesn't run on `main` after Dependabot merges its own pull requests. After a
  batch of them, run the commands below on `main`.

## Commands

Use Node 24, as CI does.

```sh
cd backend
npm ci
npx prisma generate
npm run build
npm run test:unit
npm run test:system   # wipes backend/data/gnome-share.db, or DATABASE_URL if set
```

```sh
cd frontend           # no automated tests, so check affected pages by eye
npm ci
npm run build
```

After changing `backend/prisma/seed/config-variables.ts`, update
`config.example.yaml` by running `npm run generate-example-config` in `backend`.

## Dependencies

- Dependabot runs weekly. Minor and patch updates merge themselves once the
  required checks pass. Ask the owner before merging a major update.
- Change versions with npm, so that `package.json` and the lockfile stay in step.
  Never edit a lockfile by hand.
- `overrides` in `backend/package.json` is only for replacing a vulnerable package
  inside one of our dependencies. List the replacement as a normal dependency,
  point the override at it with `$name`, and add it to the `security-pins` group
  in `.github/dependabot.yml`. Don't use a fixed version number, because nothing
  keeps it up to date. The README explains the current ones.
- The backend lists TypeScript 7, but the Nest CLI and ts-node still need
  TypeScript 6. `backend/typescript-compat.cjs` redirects them to the
  `typescript-compat` package. The system test runner relies on it, so keep it.
- NestJS is held on version 11, because NestJS 12 doesn't build with TypeScript 7.
  On 22 December 2026, NestJS 12 passed the build, unit and system tests with the
  backend's `typescript` set to 6.0.3. To move, update every `@nestjs/*` package
  together and remove the `ignore` rule in `.github/dependabot.yml`.

## Pull requests and releases

- Work on a branch and open a pull request. Ask the owner before merging.
- Publishing a GitHub release builds the Docker image and pushes it to ghcr.io.
  Merged changes don't reach the image until then. Only publish when asked.
