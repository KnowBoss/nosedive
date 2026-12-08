# Contributing to nosedive

This repo publishes nosedive's npm package: bundles of [nosedive-core](https://github.com/KnowBoss/nosedive-core) that
`nosedive publish` builds, tests and commits. Changes to nosedive itself
belong in the repo that holds their source, and are all driven via [dev](https://github.com/KnowBoss/nosedive-dev).

Pull requests here are welcome the README and the [nosedive.dev](https://nosedive.dev) pages in `docs/`.

## nosedive's public repos

<!-- BEGIN repos: written by scripts/repos.mjs -->
- [nosedive-core](https://github.com/KnowBoss/nosedive-core): nosedive's core: the library and the free commands
- [nosedive-demo-backend](https://github.com/KnowBoss/nosedive-demo-backend)
- [nosedive-demo-frontend](https://github.com/KnowBoss/nosedive-demo-frontend)
- [nosedive-demo-hero](https://github.com/KnowBoss/nosedive-demo-hero): An example nosedive hero, used when promoting builds
- [nosedive-legacy](https://github.com/KnowBoss/nosedive-legacy): The first nosedive cape, created with the core + capes repo split. Contains the original work loop, plus test, hydrate-repo.workspace, dehydrate-repo.workspace and record.gate
<!-- END repos -->

The list is rewritten weekly by [`.github/workflows/repos.yml`](.github/workflows/repos.yml) from KnowBoss's public
`nosedive-*` repos; archived ones are left out.

## Releases

See [Making a release](README.md#making-a-release) in the README. Merging to `main` publishes a dev build, unless the push
touches only `docs/` or this file; `nosedive promote` in nosedive-dev moves `latest`.
