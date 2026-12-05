#!/usr/bin/env node
// Runs MAKING-A-CAPE.md's steps with the bundled core, in a scratch directory: seeds a cape, describes and scaffolds its
// hello action, writes the impl and test the guide shows, runs its tests, then wears it from a fresh hero and runs it.
// Fails when any step does, so the guide cannot fall behind core.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(repo, "dist", "cli.js");
const scratch = mkdtempSync(join(tmpdir(), "nosedive-cape-guide-"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Cape Guide", GIT_AUTHOR_EMAIL: "guide@example.com", GIT_COMMITTER_NAME: "Cape Guide", GIT_COMMITTER_EMAIL: "guide@example.com" };

function run(cwd, cmd, args, input) {
	const result = spawnSync(cmd, args, { cwd, env, input, encoding: "utf8" });
	if (result.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed in ${cwd}:\n${result.stdout}${result.stderr}`);
	return result.stdout.trim();
}
const nd = (cwd, args, input) => run(cwd, process.execPath, [cli, ...args], input);
const git = (cwd, ...args) => run(cwd, "git", args);

try {
	// 1. Seed a cape repo.
	const cape = join(scratch, "hello-cape");
	mkdirSync(cape);
	git(cape, "init", "-q", "-b", "main");
	git(cape, "commit", "-q", "--allow-empty", "-m", "Start hello-cape");
	nd(cape, ["seed", "--root-kind", "cape"]);
	const root = /^id: (\S+)$/m.exec(readFileSync(join(cape, ".nosedive", "config.yaml"), "utf8"))[1];

	// 2. Describe the action.
	nd(cape, ["crud", "core:action", "Says hello to someone", "--name", "hello", "--meta", "-"], "usages:\n  - hello [<name>]\n");
	const action = readdirSync(join(cape, "kb")).find((file) => /^name: hello$/m.test(readFileSync(join(cape, "kb", file), "utf8"))).replace(/\.md$/, "");
	nd(cape, ["crud", root, "--links", "-"], `kb/${action}.md:\n  rel: actions.feat\n`);

	// 3. Scaffold the code.
	nd(cape, ["seed"]);

	// 4. Write the impl and its test, as the guide shows them.
	const src = join(cape, "src");
	const impl = readdirSync(src).find((file) => file.endsWith(".ts") && !file.endsWith(".test.ts") && readFileSync(join(src, file), "utf8").includes("not written yet"));
	if (!impl) throw new Error("seed scaffolded no impl that throws \"not written yet\"");
	const fn = impl.replace(/\.ts$/, "");
	const implText = readFileSync(join(src, impl), "utf8").replace(/\tthrow new Error\("not written yet[^\n]*\n/, '\tctx.out(`hello, ${typeof args.name === "string" ? args.name : "world"}`);\n');
	if (!implText.includes("ctx.out(`hello")) throw new Error(`the scaffolded impl ${impl} is not shaped as the guide says`);
	writeFileSync(join(src, impl), implText);
	writeFileSync(
		join(src, `${fn}.test.ts`),
		[
			'import assert from "node:assert/strict";',
			'import { test } from "node:test";',
			'import type { Ctx } from "nosedive-core";',
			`import { ${fn} as hello } from "./${fn}.ts";`,
			"",
			'test("hello [<name>]", async () => {',
			"\tconst out: string[] = [];",
			"\tconst ctx = { out: (text: string) => void out.push(text) } as Ctx;",
			"\tawait hello({}, ctx);",
			'\tawait hello({ name: "Dan" }, ctx);',
			'\tassert.deepEqual(out, ["hello, world", "hello, Dan"]);',
			"});",
			"",
		].join("\n"),
	);
	nd(cape, ["pass", "--test", root]);
	git(cape, "add", "-A");
	git(cape, "commit", "-q", "-m", "hello says hello");

	// 5. Wear it from a hero.
	const hero = join(scratch, "hero");
	mkdirSync(hero);
	git(hero, "init", "-q", "-b", "main");
	git(hero, "commit", "-q", "--allow-empty", "-m", "Start the hero");
	nd(hero, ["seed", "--root-kind", "hero"]);
	nd(hero, ["crud", "core:repo", "Says hello", "--name", "hello-cape", "--meta:remotes.origin", cape]);
	nd(hero, ["pass", "--attach-cape", "hello-cape", "--ref", "main"]);
	const said = nd(hero, ["hello", "Dan"]);
	if (said !== "hello, Dan") throw new Error(`nosedive hello Dan printed ${JSON.stringify(said)}`);
	console.log("cape guide: every step of MAKING-A-CAPE.md passed");
} catch (error) {
	console.error(`cape guide: ${error.message}`);
	process.exitCode = 1;
} finally {
	rmSync(scratch, { recursive: true, force: true });
}
