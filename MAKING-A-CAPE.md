# Making a cape

A cape is a git repo that adds actions to nosedive. This guide makes one with a single action, `hello [<name>]`, and
wears it from a hero. CI and every publish run its steps ([`scripts/cape-guide.mjs`](scripts/cape-guide.mjs) does them
with the bundled core), so the guide keeps up with nosedive.

You need nosedive (`npm install --global nosedive`), Node.js 24 or later, and git.

## 1. Seed a cape repo

```sh
mkdir hello-cape && cd hello-cape
git init -b main
git commit --allow-empty -m "Start hello-cape"
nosedive seed --root-kind cape
```

Seed writes `.nosedive/config.yaml` and the cape's root doc in `kb/`, the doc that lists everything the cape adds, and
commits them. The root's id is the `id:` in the config:

```sh
ROOT=$(sed -n 's/^id: //p' .nosedive/config.yaml)
```

## 2. Describe the action

An action is a kb doc of kind `core:action`. Its usages are its contracts: each one becomes a function you write.

```sh
printf 'usages:\n  - hello [<name>]\n' | nosedive crud core:action "Says hello to someone" --name hello --meta -
ACTION=$(basename "$(grep -l '^name: hello$' kb/*.md)" .md)
printf "kb/$ACTION.md:\n  rel: actions.feat\n" | nosedive crud "$ROOT" --links -
```

The link with rel `actions.feat` is what makes it one of the cape's actions. `crud` commits each edit.

## 3. Scaffold the code

```sh
nosedive seed
```

In a cape, seed writes what every action needs and commits it: an entrypoint, `src/i<action id>.ts`, that routes each
usage to its impl, and for each usage an impl and a test, `src/i<usage hash>.ts` and `.test.ts`. The action's doc gets a
Code section linking them. The impl throws "not written yet" and the test is marked todo.

## 4. Write the impl and its test

Fill in the impl seed made for `hello [<name>]` (the one that throws "not written yet"):

```ts
export async function i…(args: Args, ctx: Ctx): Promise<void> {
	ctx.out(`hello, ${typeof args.name === "string" ? args.name : "world"}`);
}
```

and its test:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ctx } from "nosedive-core";
import { i… as hello } from "./i….ts";

test("hello [<name>]", async () => {
	const out: string[] = [];
	const ctx = { out: (text: string) => void out.push(text) } as Ctx;
	await hello({}, ctx);
	await hello({ name: "Dan" }, ctx);
	assert.deepEqual(out, ["hello, world", "hello, Dan"]);
});
```

`nosedive-core` resolves to the core that builds the cape, so a cape needs no dependencies of its own. Add a
`package.json` with `typescript` and `@types/node` if you want `tsc` to check it.

Run its tests, then commit:

```sh
nosedive pass --test "$ROOT"
git add -A && git commit -m "hello says hello"
```

## 5. Wear it from a hero

Push the cape somewhere the hero can clone it from. In the hero (any repo seeded with `nosedive seed`):

```sh
nosedive crud core:repo "Says hello" --name hello-cape --meta:remotes.origin <the cape's git url>
nosedive pass --attach-cape hello-cape --ref main
nosedive hello Dan
```

`pass --attach-cape` clones the cape, checks that every action's code is there, builds it at that ref and pins the commit
in the hero's root. Run it again after you push a change to the cape. `nosedive help` now lists `hello` under the cape's
name.

## Next

- A usage's arguments follow its text: `<name>` is a positional, `[...]` optional, `--flag <value>` an option.
  `nosedive <action> --help --more` shows each usage's hash, which names its impl.
- An impl can use any of core's exported functions; the [example](https://github.com/KnowBoss/nosedive-core) is core
  itself, whose actions are written the same way.
- A cape can also declare kinds (`core:kind` docs linked `kinds.feat`) and gates. Read core's kb, starting at its root, for
  what each kind of doc means.
