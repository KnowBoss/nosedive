---
name: moot
description: Put a nosedive question before the hero's council of sages, one sage at a time, and record their counsel on it. Use when the pilot says "moot", "get counsel", "to the council", "to the sages", "debate this" or the like; the doc is the one named in your last message.
---

# Moot

The council exists to give the pilot independent opinions. So sages run **one after another**, and each sees only the options earlier sages **added**, never how they voted or why (decision moot-serial-visibility, nosedive-dev kb/01a223d9-b7c5-7c85-8757-b288790f0578.md).

This skill needs no moot cape. Sages are kb docs of `kind: sage`, and counsel is written into the question doc itself.

## Before

1. Check the 5-hour usage with `get_usage`; start no moot past 55%.
2. Work from a hero checkout on its trunk, fetched and fast-forwarded.
3. The council: `grep -l '^kind: sage' kb/*.md`. Each sage's `name` is its name and its body is its lens. A sage with `meta.email` is a real person: ask the pilot whether to contact them, and leave them out of the round.

## The brief

Write one brief per sage, in a scratchpad file:

```
You are <name>, a sage on a council that counsels a pilot before they decide. The doc before the council is "<gist>" (<doc name>, <id>).

Your lens, the only thing you judge by:

<the sage's body>

Read the doc from <hero dir> with `nosedive crud --read <id>`. Read any code or doc it cites if your lens needs it. Change nothing.

The options before the council:
  - <label>: <means>
  ...

Judge the doc through your lens alone. Recommend exactly one option by its label. Only when you prefer every current option less than one that is missing, add one option of your own, its means phrased as the decision it records, and recommend that one.

Reply with only this YAML, nothing else:

recommends: <label>
own: {label: <label>, means: <means>}   # only with an option of your own
why: |
  One line saying why, then your reasoning.
```

Options are the question's `meta.options` plus any added earlier in this round, marked "(added by <sage>)". Never put earlier recommendations or reasons in a brief.

## Run the round

For each sage, **in council order, waiting for each to finish before starting the next**:

1. Write its brief, with every option added so far.
2. Hand it to the sage. Alternate the two kinds, starting with Claude:
   - **Claude**: an `opus` subagent, told to read its brief file and follow it.
   - **Codex**: `codex exec -s read-only ... -o <scratchpad>/verdict-<name>.yaml - < <brief>` (invocation as in the memory note codex-for-reviews-fixes-sages).
3. Save the reply as `<scratchpad>/verdict-<name>.yaml` and check it:
   - it has `recommends` and `why`;
   - `recommends` names an option;
   - an `own` option is new, and is the one recommended.

   If it fails, send the sage back once with the reason.

## Record

When the round is done, in one go:

1. If sages added options, add them to the question: write its full `meta.options` list, old and new, to a file and run `nosedive crud <id> --meta <file>`.
2. Write the counsel as a section of the question, `nosedive crud <id> --section "Counsel, round <n>" <file>`, one bullet per sage:
   - `- **<name>** (<lens in a few words>) recommends <label>: <why, one or two sentences>`
   - then any cautions that hold whatever is chosen.
3. Fetch, rebase onto trunk, push.

## Report

1. Tell the pilot in a few lines:
   - each sage's recommendation, in a small table with its reason in one line;
   - the cautions;
   - how the counsel changes your own recommendation.
2. If sages added options, ask whether to run another round. In a new round every sage sees every option added so far.
3. The pilot decides. Answer the question (`nosedive pass --answer`) only when they do, or when they have said to decide while they are away. Then go by the counsel's majority, and say which way it went.
