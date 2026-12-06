import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const coreRepo = "KnowBoss/nosedive-core";
export const CORE_ORIGIN = `https://github.com/${coreRepo}.git`;
const workflow = "smoke.yml";
const workflowUrl = `https://github.com/${coreRepo}/actions/workflows/${workflow}`;

const readRuns = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", timeout: 30_000, stdio: ["ignore", "pipe", "pipe"] }));

// Use the resolved build SHA, including when the caller supplied a moving branch.
export async function waitForCoreSmoke(commit, say, { read = readRuns, pause = sleep, now = () => performance.now(), waitMs = 10 * 60_000 } = {}) {
	const path = `repos/${coreRepo}/actions/workflows/${workflow}/runs?branch=main&event=push&head_sha=${commit}&per_page=1`;
	const end = now() + waitMs;
	let reported;
	for (;;) {
		let run;
		try {
			[run] = read(path).workflow_runs;
		} catch (error) {
			throw new Error(`could not read Core smoke CI: ${error.stderr?.trim() || error.message}\n${workflowUrl}`);
		}
		if (run && (run.head_sha !== commit || run.head_branch !== "main" || run.event !== "push")) throw new Error(`unexpected Core smoke run for ${commit}: ${run.html_url}`);
		if (run?.status === "completed") {
			if (run.conclusion !== "success") throw new Error(`Core smoke for ${commit.slice(0, 7)} ended ${run.conclusion}: ${run.html_url}`);
			say(`Core smoke passed: ${run.html_url}`);
			return run.html_url;
		}
		const url = run?.html_url ?? workflowUrl;
		if (reported !== url) {
			say(`waiting for Core smoke on ${commit.slice(0, 7)}: ${url}`);
			reported = url;
		}
		if (now() >= end) throw new Error(`Core smoke for ${commit.slice(0, 7)} ${run ? "did not finish" : "did not start"}: ${url}`);
		await pause(Math.min(5000, end - now()));
	}
}
