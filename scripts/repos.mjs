#!/usr/bin/env node
// Rewrites the list of KnowBoss's public nosedive-* repos in CONTRIBUTING.md, between its repos markers, from GitHub's API.
// Archived repos and this one are left out. `--from <file>` reads a saved API response instead, for testing.
//
//   GITHUB_TOKEN=... node scripts/repos.mjs [--from <repos.json>]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ORG = "KnowBoss";
const SELF = "nosedive";
const BEGIN = "<!-- BEGIN repos: written by scripts/repos.mjs -->";
const END = "<!-- END repos -->";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const path = join(repo, "CONTRIBUTING.md");
const from = process.argv.includes("--from") ? process.argv[process.argv.indexOf("--from") + 1] : undefined;

async function publicRepos() {
	if (from) return JSON.parse(readFileSync(from, "utf8"));
	const headers = { accept: "application/vnd.github+json", "user-agent": "nosedive-repos-list" };
	if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	const all = [];
	for (let page = 1; ; page++) {
		const response = await fetch(`https://api.github.com/orgs/${ORG}/repos?type=public&per_page=100&page=${page}`, { headers });
		if (!response.ok) throw new Error(`GitHub answered ${response.status}: ${await response.text()}`);
		const batch = await response.json();
		all.push(...batch);
		if (batch.length < 100) return all;
	}
}

const repos = (await publicRepos())
	.filter((each) => /^nosedive-/.test(each.name) && each.name !== SELF && !each.archived && !each.private)
	.sort((a, b) => a.name.localeCompare(b.name));
const list = repos.map((each) => `- [${each.name}](${each.html_url})${each.description ? `: ${each.description.trim()}` : ""}`).join("\n");

const text = readFileSync(path, "utf8");
const start = text.indexOf(BEGIN);
const stop = text.indexOf(END);
if (start < 0 || stop < start) throw new Error(`CONTRIBUTING.md has no ${BEGIN} ... ${END} block`);
const next = `${text.slice(0, start + BEGIN.length)}\n${list}\n${text.slice(stop)}`;
if (next === text) console.log(`repos: ${repos.length} listed, unchanged`);
else {
	writeFileSync(path, next);
	console.log(`repos: ${repos.length} listed, CONTRIBUTING.md rewritten`);
}
