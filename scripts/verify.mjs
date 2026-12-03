#!/usr/bin/env node
// Checks the committed bundle agrees with bundle.json: core's build is the one recorded, no cape is shipped, every recorded test
// passed, every cape was tested against this core and passed (capes-gate-publish), and the CLI starts.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const record = JSON.parse(readFileSync(join(repo, "bundle.json"), "utf8"));
const core = await import(pathToFileURL(join(repo, "dist", "core.js")).href);
if (core.id !== record.core.id || core.commit !== record.core.commit || core.version !== record.core.version) {
	problems.push(`dist/core.js is ${core.version} (${core.commit.slice(0, 7)}), bundle.json says ${record.core.version} (${record.core.commit.slice(0, 7)})`);
}
// No cape ships: a hero attaches one from its repo.
if (record.capes !== undefined) problems.push("bundle.json lists capes, but the bundle ships none");
if (existsSync(join(repo, "dist", "capes"))) problems.push("dist/capes exists, but the bundle ships no capes");
// A bundle made with --accept-test-failures can be kept, but never published (green-bundles-only).
for (const [name, result] of Object.entries(record.tests)) if (result !== "passed") problems.push(`${name}'s tests ${result} when bundled`);
// A bundle no cape was tested against may break any of them: it is never published (capes-gate-publish).
if (!Array.isArray(record.capeTests) || record.capeTests.length === 0) problems.push("bundle.json records no cape tests: publish it with `nosedive publish` from nosedive-dev");
else {
	const seen = new Set();
	for (const cape of record.capeTests) {
		const name = typeof cape?.name === "string" ? cape.name : JSON.stringify(cape?.name);
		if (seen.has(name)) problems.push(`bundle.json records cape ${name} twice`);
		seen.add(name);
		if (!/^[0-9a-f]{40}$/.test(String(cape?.commit))) problems.push(`cape ${name} has no tested commit`);
		if (cape?.result !== "passed") problems.push(`cape ${name}: ${cape?.result ?? "no result"} against this core`);
	}
}
// repos/ ships exactly the public capes that passed, each pinned at the commit that passed (packaged-capes).
const reposDir = join(repo, "repos");
const shipped = existsSync(reposDir) ? readdirSync(reposDir).filter((file) => file.endsWith(".md")).map((file) => readFileSync(join(reposDir, file), "utf8")) : [];
const field = (text, key) => new RegExp(`^\\s*${key}:\\s*(\\S+)\\s*$`, "m").exec(text)?.[1];
const wanted = new Map((Array.isArray(record.capeTests) ? record.capeTests : []).filter((cape) => !cape.private && cape.result === "passed").map((cape) => [cape.name, cape.commit]));
for (const text of shipped) {
	const name = field(text, "name");
	if (!wanted.has(name)) problems.push(`repos/ ships ${name}, which bundle.json records as no public cape that passed`);
	else if (field(text, "commit") !== wanted.get(name)) problems.push(`repos/ pins ${name} at ${field(text, "commit")}, but it passed at ${wanted.get(name)}`);
	wanted.delete(name);
}
for (const name of wanted.keys()) problems.push(`repos/ does not ship ${name}, a public cape that passed`);
// Run from no repo at all, as a fresh install would be.
const help = spawnSync(process.execPath, [join(repo, "dist", "cli.js"), "help"], { cwd: tmpdir(), encoding: "utf8" });
if (help.status !== 0 || !help.stdout.startsWith("Usage: nosedive [--at <target>] <action>")) problems.push(`the CLI does not start: ${help.stderr || help.stdout}`);
if (problems.length > 0) {
	console.error(`verify: the bundle does not agree with bundle.json:\n  ${problems.join("\n  ")}`);
	process.exit(1);
}
console.log(`verify: core ${record.core.version} (${record.core.commit.slice(0, 7)})`);
