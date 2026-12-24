---
name: awesome-readme
description: Write, rewrite or "make awesome" a project README in six checked stages (research, demo images, draft, GitHub-style render check, fact-check against the code, pull request). Use when asked to write or improve a README, or to add a demo GIF, screenshots, badges, Mermaid diagrams or a project layout tree to one, even when the user only says the README is weak or the repo should look better. Also use to audit or fact-check an existing README against the code without changing it (--check), and to refresh a README after the code changed (--update), for example when the user asks if the README is still accurate or says the docs are stale.
license: MIT
compatibility: Needs file access and a shell for every stage. The image stage also needs Node.js 22.2 or later, Chrome or Chromium, and the npm packages puppeteer-core, gifenc, pngjs and omggif installed in a scratch folder. The render check needs Node.js (tested on 22; its scripts use top-level await), Chrome or Chromium and puppeteer-core, plus either the GitHub CLI (gh) logged in with network access, or, with --offline, the npm packages marked, github-markdown-css and mermaid and no network.
metadata:
  argument-hint: "[repo-path] [--no-images] [--check | --update] [--offline]"
---

# Awesome README

Goal: a README where a stranger learns what the project is in ten seconds, sees it working before installing, gets a first success in three commands, and can trust every sentence. Trust is the hard part. A first draft written from memory overstates, so the work is built around checking each sentence against the code.

The input is the repository path and any flags the user gave, either in the invocation or in the request.

- A path: the repo to work on. Default: the current repo.
- `--no-images`: skip stage 2. In `--update` it means: do not retake images.
- `--check`: audit only, changes nothing.
- `--update`: refresh a README after the code changed.
- `--offline`: use no network in stages 4 and 5: render the preview locally and skip the URL fetches. See `references/privacy.md`.

`--check` and `--update` do not combine. If the user asks for both, run `--check` and offer the update at the end. `--offline` and `--no-images` go with any mode. A request in words counts as a flag: "is my README still accurate?" is `--check`, and "the code changed, bring the README up to date" is `--update`. Words about keeping things local, such as "nothing may leave my machine" or "no network", mean `--offline`. Then stage 4 renders locally, stage 5 skips every URL fetch (link and badge GETs too, although they carry no README text) and lists those URLs as unchecked, and the research is not refreshed.

Below, `<skill>` is the absolute path of the folder that holds this file. Substitute it before running anything, because commands run from other folders and a relative path would not find the scripts.

## Three ways to run it

| Way | Use it when | What it touches | Follow |
|---|---|---|---|
| Full run (no mode flag) | There is no README, or its shape is wrong (no clear first screen, no quick start, no demo), or the user asks for a rewrite | The README, the images, a branch and, when the user agrees, a pull request | `references/full-run.md` |
| `--check` | The user has a README and wants to know what in it is wrong | Nothing in the repo. The result is a report | The look prints it (`references/check.md`) |
| `--update` | The README was right once and the code has moved on | The stale sections, the images whose screen changed, a branch and, when the user agrees, a pull request | The look prints it (`references/update.md`) |

Choose a full run over `--update` when the changes touch most sections, or when the shape is the problem. A patch on a wrong shape stays wrong. With no README, `--check` and `--update` have nothing to work on: say so and do a full run.

## First: the look

```sh
node <skill>/scripts/look.mjs [--check | --update] [--readme FILE] <repo>
```

Make it your first action, before you list or read any file. One call prints the instructions for `--check` or `--update` with the parts of the fact-check checklist this README needs, the README with line numbers, the tracked files, what a script can already tell is wrong, what changed since the README was last touched, the code, a scratch copy to run commands in, and an offline render. It sends nothing anywhere and leaves the repo as it is. Run it without a mode before a full run when a README exists. The output is long on purpose: don't open those files again. In a large project the longest parts go to files, and it says which to read.

The render needs four npm packages, once, in `~/.cache/awesome-readme` (or `$README_TOOLS`). If they are missing the look prints the install command. It downloads from the npm registry and sends nothing of the project. When the user said nothing may leave the machine, ask before you run it, or report the layout as not checked.

## Hard rules

- `--check` changes nothing in the repo: no edit, commit, branch or pull request.
- **Network.** Allowed: a plain GET or HEAD, without credentials, of a URL the README itself links or embeds (a documentation link, a badge image), because a reader's browser fetches it anyway. A URL that appears only inside a code block is not fetched. Forbidden: calling a service the project integrates with in order to show or verify a feature, and sending project data anywhere that `references/privacy.md` does not list. Screenshots come from the demo instance only. A `--offline` run makes none of the allowed requests: it skips them and lists those URLs as unchecked.
- Never put real personal data in an image or in the README.
- Helper npm packages live in the scratch folder or `~/.cache/awesome-readme`, never in the repo. Do not change code, config or tests in the repo. The one exception is the capture config: a full run may add it when the user agrees (stage 2, step 7), and `--update` may change it (step 4 of that mode).
- A GIF stays under 4 MB. Roughly: a 9 second, 1200 px wide GIF from `gifenc` came out near 700 KB.
- The Mermaid build on cdnjs was blocked by the browser (ORB) in the local preview. The preview scripts use the jsdelivr build.
- Callouts (`> [!NOTE]`, `> [!WARNING]`, `> [!TIP]`) render. Use two to four.
- Tall screenshots go inside `<details>` with a `width` attribute. Tall means more than 900 px high at the width shown.
- Do not count things that change. Say "about" with a pointer to the command that prints the real number, or leave the number out. A fixed count that comes from a fixture ("eight sample notes") is fine when the checker can recount it from the code.

## Bundled files

| File | Read or run it when |
|---|---|
| `scripts/look.mjs` | First, in every mode with a README |
| `references/full-run.md`, `check.md`, `update.md` | The mode you are in |
| `references/render-check.md` | Stage 4 with GitHub's own renderer, or when the render lists a problem |
| `references/privacy.md` | The user asks what a run sends, and to whom |
| `references/readme-patterns.md` | Stage 1, and when choosing how to present a section. Section E is for a skill or plugin |
| `references/readme-skeleton.md` | Stage 3: shape, working markup, and notes for small projects, sub-folders and projects with no screen |
| `references/fact-check-checklist.md` | Stage 5, `--check`, and stage 3 for the writer's self-check |
| `scripts/capture.mjs`, `capture.example.json`, `verify-gif.mjs`, `lib.mjs` | Stage 2 |
| `scripts/preview/render.sh`, `build.mjs`, `shoot.mjs`, `offline.mjs` | Stage 4, and again after stage 5 |


## Final report to the user

`--check` and `--update`: the report their files describe. Full run: list the README path, the images produced or retaken (or why none, and which were not retaken), the stage 4 result and the render mode used with the run's "NOT checked" line about remote images, the stage 5 totals (checked, corrected, removed, confirmed, and of the confirmed how many by running and how many by reading only), the URLs fetched or, with `--offline`, left unchecked, code problems found, claims still unconfirmed, and the PR link with a note that it is waiting for approval, or the branch name and the push commands when nothing was pushed.
