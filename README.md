# nosedive

Turns a plain notes repo into a hero: one repo that holds the plan and the knowledge base, and the commands that work on them.

## Install

Needs Node.js 24 or later and git.

```sh
npm install --global nosedive
nosedive help
```

## What you get

The package is nosedive's core, and nothing else. In a git repo, `nosedive seed` makes it a bridge, and these commands work:

- `crud`: reads, mints and edits kb docs;
- `dock`: checks a repo out for work;
- `mint`: prints new ids;
- `next`: lists what is left to do;
- `pass`: passes a doc through the gates its kind links;
- `seed`: makes a repo a bridge, or brings its setup up to date.

Run `nosedive <command> --help` to learn one.

## One user, one hero clone

nosedive is a single-tenant tool for now. It keeps its data in your home directory, under `~/.nosedive` (or
`NOSEDIVE_USER_DIR` when that is set), and it expects you to work from one git clone of your hero repo on your machine.
Running two clones of different heroes side by side is not supported.

To work in another hero, dock it from the hero you already use instead of cloning it again: `nosedive dock` checks it
out under `~/.nosedive/docks/`.

## Adding commands with a cape

To write your own cape, follow [Making a cape](MAKING-A-CAPE.md): it builds a cape with one action and wears it from a hero, and every publish runs its steps.

Any other command comes from a cape: a repo of actions, docs and kinds that a bridge wears. A fresh bridge wears none. To attach one:

```sh
nosedive crud core:repo "What the cape does" --name my-cape --meta:remotes.origin <git url>
nosedive pass --attach-cape <repo id crud printed> --ref <commit or branch>
```

`pass --attach-cape` clones the cape from that origin and builds it at its ref, so its repo must be reachable the first time; seed later only rebuilds the capes a bridge wears. To wear the legacy CLI's `jump`, `pack`, `land` and `bail`, attach [nosedive-legacy](https://github.com/KnowBoss/nosedive-legacy) the same way:

```sh
nosedive crud core:repo "The legacy loop" --name nosedive-legacy --meta:remotes.origin https://github.com/KnowBoss/nosedive-legacy
nosedive pass --attach-cape <repo id crud printed> --ref <commit or branch>
```

A bridge that already wore it keeps it: seed attaches it at the commit its core names.

## Agent skills

`skills/` holds agent skills that drive nosedive. Tell a session "become katy" or "wear the helm" and
[orchestrate](skills/orchestrate/SKILL.md) installs the latest nosedive (unless the machine runs its own build), seeds the
repo it is in as a hero, attaches the helm cape and starts orchestrating. It works in a repo's main checkout, never a
worktree. Helm is private for now, so the machine's git needs read access to KnowBoss/nosedive-helm.

Install them into any agent (Claude Code, Codex, Cursor, Gemini CLI, Copilot and more):

```sh
npx skills add KnowBoss/nosedive
```

or in Claude Code as a plugin: `/plugin marketplace add KnowBoss/nosedive`, then `/plugin install nosedive@nosedive`.
The npm package ships `skills/` too.

More skills for working with nosedive, such as braindump (hand work on to the next agent, in any harness) and moot (put
a question to the hero's council), live in [KnowBoss/skills](https://github.com/KnowBoss/skills):

```sh
npx skills add KnowBoss/skills
```

`npx skills add` installs at user level: each skill once in `~/.agents/skills/<name>/`, linked into every agent's own
folder, so a skill works in any repo and any harness. Keep your own skills the same way, then link each into the agents
you use (a symlink, or a junction on Windows):

```sh
mkdir -p ~/.agents/skills/my-skill   # write its SKILL.md there
ln -s ~/.agents/skills/my-skill ~/.claude/skills/my-skill   # Claude Code
ln -s ~/.agents/skills/my-skill ~/.codex/skills/my-skill    # Codex
```

```powershell
New-Item -ItemType Junction -Path "$HOME\.claude\skills\my-skill" -Target "$HOME\.agents\skills\my-skill"
```

## What this repo is

It publishes bundles and holds no source of its own, apart from the agent skills in `skills/`. Each bundle is [nosedive-core](https://github.com/KnowBoss/nosedive-core), built at one commit and tested, with [bundle.json](bundle.json) naming that commit and how its tests went. No cape ships in it, but `nosedive publish` in nosedive-dev tests every KnowBoss cape against it before it can publish: `bundle.json` records each cape's commit and result under `capeTests`, and a bundle where any of them did not pass is never published. Each public cape that passed ships as a repo doc in `repos/`, pinned at the commit that passed, so `nosedive pass --attach-cape <name>` wears it with nothing registered, and by default at exactly that commit.

## Making a release

1. `nosedive publish`, run from nosedive-dev, runs `npm run bundle -- --commit <core commit or branch> --no-commit`, which typechecks core, then tests and builds it in a scratch directory and copies it into `dist/` with `bundle.json`. Publish then finds every KnowBoss cape repo, tests each against that core (install, typecheck, `pass --test`), writes each result into `bundle.json` under `capeTests` and a pinned repo doc for each public one into `repos/`, packs the package and wears every packaged cape by name in a fresh hero, and only then commits. Any failure commits nothing.
2. Pushing that commit to `main` verifies it, refusing any failed or missing cape result, and publishes it as `nosedive@dev`.
3. `nosedive promote [<dev version>]`, run from nosedive-dev, makes a published dev build `latest`, once an agent-run demo of core passes; it then pushes the new cast and release notes to `docs/`, which is what [nosedive.dev](https://nosedive.dev) shows. A push that touches only `docs/` publishes no dev build.

The legacy CLI's source is on the [`legacy`](https://github.com/KnowBoss/nosedive/tree/legacy) branch.
