---
name: braindump
description: Write down everything the next agent needs to carry this work on, in any harness (Claude Code, Codex, OpenCode, Gemini). Use when the pilot says "braindump", "brain dump", "hand off", "write it all down" or the like, before a context runs out, and at the end of a long line of work.
---

# Braindump

The next agent knows nothing you know. Leave it two things, split by how long they matter:

- **Lasting knowledge goes in the hero's kb**, with `nosedive crud`: a decision and why, a spec, a gotcha anyone working the hero will hit again. Update the doc that already covers it before minting a new one.
- **Working state goes in the brain**: `.nosedive/local/brain/` in the hero's primary checkout, which git ignores. It is the memory of one line of work, read by whoever picks it up next.

## The brain

Keep it to a few short files; update them, never append a diary.

1. `README.md`: what this line of work is, when it was last written, and the files to read, in order.
2. `pilot.md`: who the pilot is, how they work, their standing rules (quote them).
3. `state.md`: every checkout (path, repo, branch), every PR and how they stack, what is built, what is **tested and what is not**, what is in flight (quote the pilot's ask, list the steps left in order, name files and commits), the open questions to the pilot, and what is running (servers, sandboxes, agents).
4. One file per subject worth its own page: the vision, a protocol, how to test, gotchas hit and their fixes.

## Rules

- Write facts you checked, with paths, ids and commands someone can run. Mark guesses as guesses.
- Say what is not done or not tested as plainly as what is.
- Quote the pilot's words for what they asked; never paraphrase a requirement into something narrower.
- No secrets: no tokens, passwords or keys. Name where one is found instead.
- Commit and push any work in progress first (a WIP commit on its branch), so the brain points at something that exists.
- End by telling the pilot where the brain is and which file to open first.
