import assert from "node:assert/strict";
import { test } from "node:test";
import { waitForCoreSmoke } from "./core-smoke.mjs";

const commit = "a".repeat(40);
const url = "https://github.com/KnowBoss/nosedive-core/actions/runs/123";
const run = { head_sha: commit, head_branch: "main", event: "push", html_url: url };
const quiet = () => {};

function steps(...runs) {
	let elapsed = 0;
	return {
		read(path) {
			assert.equal(path, `repos/KnowBoss/nosedive-core/actions/workflows/smoke.yml/runs?branch=main&event=push&head_sha=${commit}&per_page=1`);
			const current = runs.shift();
			return { workflow_runs: current ? [current] : [] };
		},
		pause: async (ms) => { elapsed += ms; },
		now: () => elapsed,
		waitMs: 15_000,
	};
}

test("waits for the exact main push to appear and finish", async () => {
	const messages = [];
	const result = await waitForCoreSmoke(commit, (text) => messages.push(text), steps(undefined,
		{ ...run, status: "queued" }, { ...run, status: "in_progress" }, { ...run, status: "completed", conclusion: "success" }));
	assert.equal(result, url);
	assert.equal(messages.length, 3);
	assert.match(messages[0], /waiting.*smoke.yml$/);
	assert.match(messages[1], /waiting.*runs\/123$/);
	assert.match(messages[2], /passed.*runs\/123$/);
});

test("rejects a failed or cancelled run and links to its result", async () => {
	for (const conclusion of ["failure", "cancelled", "skipped"]) {
		await assert.rejects(waitForCoreSmoke(commit, quiet, steps({ ...run, status: "completed", conclusion })),
			new RegExp(`ended ${conclusion}.*runs/123`));
	}
});

test("rejects a green run on a different SHA, branch or event", async () => {
	for (const other of [{ head_sha: "b".repeat(40) }, { head_branch: "fix" }, { event: "pull_request" }]) {
		await assert.rejects(waitForCoreSmoke(commit, quiet, steps({ ...run, ...other, status: "completed", conclusion: "success" })), /unexpected Core smoke run/);
	}
});

test("times out for a run that never appears or never finishes", async () => {
	await assert.rejects(waitForCoreSmoke(commit, quiet, steps()), /did not start.*smoke.yml/);
	const pending = { ...run, status: "in_progress" };
	await assert.rejects(waitForCoreSmoke(commit, quiet, steps(pending, pending, pending, pending)), /did not finish.*runs\/123/);
});
