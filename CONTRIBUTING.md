# Contributing to nosedive

This repo publishes nosedive's npm package: bundles of [nosedive-core](https://github.com/KnowBoss/nosedive-core) that
`nosedive publish` builds, tests and commits, plus the agent skills in [`skills/`](skills). Changes to nosedive itself
belong in the repo that holds their source: core for the CLI and its free commands, and a cape's own repo for the
commands it adds. Open an issue or a pull request there.

Pull requests here are welcome for the skills, the README and the [nosedive.dev](https://nosedive.dev) pages in `docs/`.
CI runs `npm run verify` and `npm pack --dry-run` on every pull request.

## nosedive's public repos

<!-- BEGIN repos: written by scripts/repos.mjs -->
- [nosedive-core](https://github.com/KnowBoss/nosedive-core): nosedive's core: the library and the free commands
- [nosedive-demo-backend](https://github.com/KnowBoss/nosedive-demo-backend)
- [nosedive-demo-frontend](https://github.com/KnowBoss/nosedive-demo-frontend)
- [nosedive-demo-hero](https://github.com/KnowBoss/nosedive-demo-hero): An example nosedive ship: uses the example cape and the work cape, and works the example base
- [nosedive-example-cape](https://github.com/KnowBoss/nosedive-example-cape): An example nosedive cape: the smallest repo that extends nosedive with an action of its own
- [nosedive-katy](https://github.com/KnowBoss/nosedive-katy): nosedive's katy cape: an OpenCode web UI in which a local model answers from a hero's kbs and runs approved nosedive actions
- [nosedive-legacy](https://github.com/KnowBoss/nosedive-legacy): Legacy nosedive's test, hydrate-repo.workspace, dehydrate-repo.workspace and record.gate as a cape, for heroes migrated to core
- [nosedive-sandbox](https://github.com/KnowBoss/nosedive-sandbox)
- [nosedive-spec](https://github.com/KnowBoss/nosedive-spec): nosedive's spec cape: question and decision kinds, and the gates that ask, answer, decide and supersede
- [nosedive-work](https://github.com/KnowBoss/nosedive-work): nosedive's work loop as a cape: feats, dives, jump, pack, bail, land, merge
<!-- END repos -->

The list is rewritten weekly by [`.github/workflows/repos.yml`](.github/workflows/repos.yml) from KnowBoss's public
`nosedive-*` repos; archived ones are left out.

## Releases

See [Making a release](README.md#making-a-release) in the README. Merging to `main` publishes a dev build, unless the push
touches only `docs/` or this file; `nosedive promote` in nosedive-dev moves `latest`.
