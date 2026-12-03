#!/usr/bin/env node
// Bundles nosedive for npm: core built at a commit, typechecked and tested, into dist/, with bundle.json naming its source commit; then
// commits them. No cape is bundled: a hero attaches one from its repo. Every cape the release must keep working, listed in --capes, is
// typechecked and tested against the core being bundled, at its trunk's head, and bundle.json records each result (capes-gate-publish).
// Usage: node scripts/bundle.mjs [--core <git url or path>] [--commit <ref>] (--capes <json file> | --no-capes) [--accept-test-failures] [--no-commit]
// --capes names a JSON array of { name, origin, private }: the cape repo's name, a URL git can clone, and whether it is private. --no-capes tests none, for a look at core alone; verify refuses to publish such a bundle.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const coreUrl = option("--core", "https://github.com/KnowBoss/nosedive-core.git");
const ref = option("--commit", "main");
const accept = args.includes("--accept-test-failures");
const capesFile = option("--capes", undefined);
if (!capesFile && !args.includes("--no-capes")) {
	console.error("bundle: name the capes to test with --capes <json file>, or pass --no-capes to test none (verify refuses to publish that)");
	process.exit(1);
}

const run = (command, argv, cwd, env = {}) =>
	spawnSync(command, argv, { cwd, stdio: "inherit", shell: process.platform === "win32" && command === "npm", env: { ...process.env, ...env } }).status === 0;
const read = (command, argv, cwd) => spawnSync(command, argv, { cwd, encoding: "utf8" }).stdout.trim();
const fail = (what) => {
	console.error(`bundle: ${what}`);
	process.exit(1);
};
const step = (text) => console.log(`\nbundle: ${text}`);

const work = mkdtempSync(join(tmpdir(), "nosedive-bundle-"));
const user = join(work, "user");
// Capes find core beside them as nosedive-core (their tsconfig paths), so each is cloned next to it.
const coreDir = join(work, "nosedive-core");

step(`core from ${coreUrl} at ${ref}`);
if (!run("git", ["clone", "-q", coreUrl, coreDir], work)) fail("cloning core failed");
const commit = read("git", ["rev-parse", "--verify", "-q", `origin/${ref}^{commit}`], coreDir) || read("git", ["rev-parse", "--verify", "-q", `${ref}^{commit}`], coreDir);
if (!commit) fail(`core has no ref ${ref}`);
if (!run("git", ["checkout", "-q", "--detach", commit], coreDir)) fail("checking core out failed");
if (!run("npm", ["ci", "--no-audit", "--no-fund"], coreDir)) fail("installing core failed");
// core's suite passes with type errors, so this is what keeps them out of a bundle; --accept-test-failures does not cover it.
step("core's typecheck");
if (!run("npm", ["run", "typecheck"], coreDir)) fail("core's typecheck failed");

const tests = {};
step("core's tests");
tests["nosedive-core"] = run("npm", ["test"], coreDir, { NOSEDIVE_USER_DIR: user }) ? "passed" : "failed";
if (tests["nosedive-core"] === "failed" && !accept) fail("core's tests failed; rerun with --accept-test-failures to bundle anyway, which bundle.json records");
step("building core");
if (!run("npm", ["run", "build"], coreDir)) fail("building core failed");
const core = await import(pathToFileURL(join(coreDir, "dist", "core.js")).href);
if (core.version.endsWith("-dev")) fail(`core built as ${core.version}, from a checkout that is not clean`);

const capeTests = capesFile ? testCapes(JSON.parse(readFileSync(resolve(capesFile), "utf8"))) : undefined;
const capeFailures = (capeTests ?? []).filter((each) => each.result !== "passed");
if (capeFailures.length > 0 && !accept) {
	fail(`capes failed against this core: ${capeFailures.map((each) => `${each.name} (${each.result})`).join(", ")}; nothing was committed`);
}

step("copying the bundle in");
const dist = join(repo, "dist");
rmSync(dist, { recursive: true, force: true });
cpSync(join(coreDir, "dist"), dist, { recursive: true });

// Each public cape that passed ships as a repo doc pinned where it passed, so a user wears it by name with nothing registered and gets
// what was tested with this core (packaged-capes, packaged-cape-pin). Private capes are tested, never shipped.
const reposDir = join(repo, "repos");
rmSync(reposDir, { recursive: true, force: true });
const packaged = (capeTests ?? []).filter((each) => !each.private && each.result === "passed");
if (packaged.length > 0) mkdirSync(reposDir);
for (const cape of packaged) writeFileSync(join(reposDir, `${repoDocId(cape.name)}.md`), repoDoc(cape));

// Core loads esbuild at run time to build every cape, as none ships, so the package needs the version core built with.
const lock = JSON.parse(readFileSync(join(coreDir, "package-lock.json"), "utf8"));
const esbuild = lock.packages["node_modules/esbuild"]?.version;
if (!esbuild) fail("core's lock file names no esbuild");
const pkgPath = join(repo, "package.json");
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
pkg.dependencies = { ...pkg.dependencies, esbuild };
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, "\t")}\n`);
if (!run("npm", ["install", "--package-lock-only", "--no-audit", "--no-fund"], repo)) fail("updating the lock file failed");

// The packed package, installed as a user would, must wear every packaged cape by name in a fresh hero.
if (packaged.length > 0) smoke(packaged);

const record = {
	core: { origin: coreUrl, commit, id: core.id, version: core.version },
	tests,
	...(capeTests ? { capeTests } : {}),
	node: ">=24",
};
writeFileSync(join(repo, "bundle.json"), `${JSON.stringify(record, null, "\t")}\n`);
// Windows keeps the scratch core loaded while this script runs, so its directory may not go until later.
try {
	rmSync(work, { recursive: true, force: true });
} catch {
	console.warn(`bundle: could not remove ${work}; delete it by hand`);
}

const summary = `bundle: core ${commit.slice(0, 7)} (${core.version})`;
if (args.includes("--no-commit")) {
	console.log(`\n${summary}, not committed`);
	process.exit(0);
}
if (!run("git", ["add", "-A", "--", "dist", "repos", "bundle.json", "package.json", "package-lock.json"], repo)) fail("staging the bundle failed");
const failed = [
	...Object.entries(tests).filter(([, result]) => result === "failed").map(([name]) => name),
	...capeFailures.map((each) => each.name),
];
const message = `${summary}${failed.length ? `\n\nTests failed and were accepted: ${failed.join(", ")}` : ""}`;
if (!run("git", ["commit", "-q", "-m", message], repo)) fail("committing the bundle failed");
console.log(`\n${summary}, committed`);

/**
 * Clones each cape at its trunk's head beside core, then runs its install, its typecheck and its tests against the core just built,
 * as each cape's own CI does (`pass --test <id>` with core's CLI). A step that fails is the cape's result; later steps are skipped.
 */
function testCapes(capes) {
	if (!Array.isArray(capes) || capes.length === 0) fail("--capes names no capes");
	const names = new Set();
	const results = [];
	for (const cape of capes) {
		const { name, origin } = cape;
		if (typeof name !== "string" || !/^[\w.-]+$/.test(name) || name === "nosedive-core") fail(`--capes: ${JSON.stringify(name)} is no cape repo name`);
		if (names.has(name)) fail(`--capes names ${name} twice`);
		names.add(name);
		if (typeof origin !== "string" || !origin) fail(`--capes: ${name} has no origin`);
		step(`cape ${name} from ${origin}`);
		const dir = join(work, name);
		const result = (outcome, commit = "", id = "") => {
			results.push({ name, id, origin, private: cape.private === true, commit, result: outcome });
			console.log(`bundle: cape ${name}${commit ? ` ${commit.slice(0, 7)}` : ""}: ${outcome}`);
		};
		if (!run("git", ["clone", "-q", origin, dir], work)) {
			result("clone failed");
			continue;
		}
		const commit = read("git", ["rev-parse", "HEAD"], dir);
		const config = join(dir, ".nosedive", "config.yaml");
		const configId = existsSync(config) ? /^id:\s*["']?([0-9a-f-]{36})/m.exec(readFileSync(config, "utf8"))?.[1] : undefined;
		if (!configId) {
			result("not seeded", commit);
			continue;
		}
		const env = { NOSEDIVE_USER_DIR: join(work, `user-${name}`) };
		const manifest = join(dir, "package.json");
		const scripts = existsSync(manifest) ? (JSON.parse(readFileSync(manifest, "utf8")).scripts ?? {}) : {};
		if (existsSync(join(dir, "package-lock.json")) && !run("npm", ["ci", "--no-audit", "--no-fund"], dir)) result("install failed", commit, configId);
		else if (scripts.typecheck && !run("npm", ["run", "typecheck"], dir)) result("typecheck failed", commit, configId);
		else if (!run(process.execPath, [join(coreDir, "dist", "cli.js"), "pass", "--test", configId], dir, env)) result("tests failed", commit, configId);
		else result("passed", commit, configId);
	}
	return results;
}

/** A packaged cape's repo doc id: the same for the same repo name in every bundle, so a hero that registered it once keeps one doc. */
function repoDocId(name) {
	const hex = createHash("sha1").update(`nosedive packaged repo ${name}`).digest("hex");
	// A version 5 uuid, as RFC 9562 lays one out.
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${((Number.parseInt(hex[16], 16) & 3) | 8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** A core repo doc for a cape that passed: its name, origin and trunk, and meta.commit, the commit that passed with this core. */
function repoDoc(cape) {
	const id = repoDocId(cape.name);
	return `---\nkind: repo\nid: ${id}\nname: ${cape.name}\ngist: ${JSON.stringify(`The ${cape.name} cape, shipped with this core at the commit tested with it`)}\nmeta:\n  trunk: main\n  commit: ${cape.commit}\n  remotes:\n    origin: ${cape.origin}\n---\n\n# ${cape.name}\n`;
}

/** Packs the package, installs it in a scratch prefix, seeds a fresh hero with it and attaches each packaged cape there by name alone. */
function smoke(capes) {
	step("smoke: the packed package wears each packaged cape by name");
	const pack = spawnSync("npm", ["pack", "--json", "--pack-destination", work], { cwd: repo, encoding: "utf8", shell: process.platform === "win32" });
	if (pack.status !== 0) fail(`npm pack failed: ${pack.stderr}`);
	const [{ filename }] = JSON.parse(pack.stdout);
	const prefix = join(work, "installed");
	if (!run("npm", ["install", "--no-audit", "--no-fund", "--prefix", prefix, join(work, filename)], work)) fail("installing the packed package failed");
	const cli = join(prefix, "node_modules", "nosedive", "dist", "cli.js");
	const hero = join(work, "smoke-hero");
	mkdirSync(hero);
	const env = { NOSEDIVE_USER_DIR: join(work, "user-smoke"), GIT_AUTHOR_NAME: "bundle", GIT_AUTHOR_EMAIL: "bundle@example.invalid", GIT_COMMITTER_NAME: "bundle", GIT_COMMITTER_EMAIL: "bundle@example.invalid" };
	if (!run("git", ["init", "-q", "-b", "main"], hero)) fail("smoke: git init failed");
	if (!run(process.execPath, [cli, "seed"], hero, env)) fail("smoke: seeding a fresh hero with the packed package failed");
	for (const cape of capes) {
		if (!run(process.execPath, [cli, "pass", "--attach-cape", cape.name], hero, env)) fail(`smoke: the packed package cannot wear ${cape.name} by name; nothing was committed`);
	}
	if (readdirSync(join(hero, ".nosedive", "repos")).length !== capes.length) fail("smoke: the hero did not register each packaged cape once");
	console.log(`bundle: smoke wore ${capes.map((each) => each.name).join(", ")}`);
}
