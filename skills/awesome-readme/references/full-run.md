# Full run: stages 1 to 6

Stage 4 is in `references/render-check.md`. "What leaves the machine" is in `references/privacy.md`. The hard rules are in `SKILL.md`.

## Before you start

1. Read the current README, the manifest (package file, build file), the scripts or task runner, `CONTRIBUTING`, and any repo instructions file. Note the project's voice and any branch rules (for example PR-only).
2. Find out whether an **offline demo instance** exists: a fixture or demo server, a script that runs on sample data, a seeded container, a storybook, a test harness that serves the UI. No demo instance, or a project with no screen (a CLI, a library, an agent skill): skip stage 2, say so in your report, and show real output of the project's own tools on a bundled example, captioned as that. See "A project with no screen" in `references/readme-skeleton.md`. Never mock up a screenshot or an output.
3. Check whether sub-agents are available. If yes, two are enough for most projects: one does stages 1 to 4, on the model the table below gives for the draft, and a different one does stage 5, because a fresh reader finds what the writer believes. Split stages 1 to 4 further only when the project is so large that one agent would fill its context. In `--check` there is no writer, so one agent, or you, can do stage 5 and then stage 4. In `--update`, whoever edits (you or one sub-agent) also runs stage 4, and a different agent does stage 5. If no, run the stages yourself, in order. Stage 5 must still be a separate pass: reopen the files, build the statement list by reading the stage 4 preview of the README top to bottom (not from your own diff or notes), and check each sentence fresh, as if someone else wrote the draft.
4. Make a scratch folder outside the repo (use your session's scratch folder if you have one, or a new temporary folder such as `mktemp -d` gives) for downloads, helper packages and preview output. Nothing from it goes into the repo except the final images and, if the user agrees, the capture config.
5. Write for the repo as it will be at merge time. If code is being restructured in parallel, get the target layout from whoever owns that work, write against it, and re-verify every path once the restructure lands.

## Stages and models

| # | Stage | Model | Why |
|---|---|---|---|
| 1 | Research | small, fast model | Mechanical: read the reference, list what to copy |
| 2 | Images | mid-tier model | Drives a browser and judges screenshots |
| 3 | Draft | mid, stronger if the code is large | Judgment: what to claim and how to say it |
| 4 | Render check | mid | Reads screenshots, fixes layout only |
| 5 | Fact-check | mid or stronger, never the writer | Judgment: finds what the writer got wrong |
| 6 | Deliver | you, the orchestrator | Commit, ask, PR, wait for approval |

Hand each sub-agent the paths it needs, the text of its stages (this file, and `references/render-check.md` for stage 4), and the exact output you expect back. Between stages:

- An agent that does several stages needs no hand-off between them. Stage 1 is a read by default.
- Stage 4 starts only after every image the README references exists, and after any page it links has been written. A missing image fails the run.
- Tell every agent that runs the stage 4 script (the writer and the stage 5 agent) whether the owner has agreed to send the draft to GitHub's Markdown API (the default mode). If you do not know, ask the user before you start the first of them, because a sub-agent cannot ask, or before you run stage 4 yourself.
- The stage 5 agent reruns the stage 4 script itself after its edits and may fix only the layout problems its own edits caused. You read the result.

## 1. Research

`references/readme-patterns.md` is the default research. Read it and stop there. Refresh it (section D in that file lists the READMEs) only if the user asks, or the project is a different kind of thing from the sample (library, CLI, web app, data set, agent skill or plugin). For a skill or plugin, read section E of that file too. Output: the project kind, the shape you will use and the techniques you will copy, each with the snippet. It goes to the stage 3 writer, or stays in your own notes when you write the draft yourself.

## 2. Images (skip if there is no demo instance)

A project with no screen has no demo instance. Replace this stage by running the project's own tools on its bundled example and keeping their real output for the README: text to paste, or images the tool saves itself. Open each image as in step 5, and keep the data fictional as in step 6. Otherwise:

1. Find how the repo starts its demo instance. It must be local and offline. Put that command in the config's `server`, and the tool starts a clean instance for every shot. Or start it yourself and leave `server` out.
2. In the scratch folder: `npm init -y && npm i puppeteer-core gifenc pngjs omggif`, then `export README_TOOLS=<that folder>`. Chrome must be installed (`CHROME` overrides the search).
3. Copy `<skill>/scripts/capture.example.json` to the scratch folder and edit it: base URL, the command that starts the demo, selectors, and the steps for each shot. The header of `<skill>/scripts/capture.mjs` lists every setting and step, so read it instead of guessing. Pick a hero shot, three to five feature shots, and one demo GIF of one short flow (6 to 10 seconds, at most about 1200 px wide, last frame held). Neither tool enforces that length or width. `verify-gif.mjs` prints both: quote its play time, because the capture tool's own figure differs slightly.
4. Run it: `node <skill>/scripts/capture.mjs --config <config> [name ...]`. It refuses a non-loopback base URL, aborts and reports any request to another origin, starts Chrome in a loopback-only run so that no host name but loopback resolves, and warns when the GIF is over 4 MB. Rules that are easy to get wrong:
   - **Where to run it.** Relative paths (`--config`, `outDir`, `--out`, `server.cwd`, `framesDir`) resolve against the folder you run the tool from. They do not resolve against the config file's folder or the repo root. Run it from the folder the config's paths were written for: the repo root for a config you wrote with repo-root paths, the sub-project folder for a config that lives in one. A config in the scratch folder needs an absolute `--config`.
   - **Where images go.** To `docs/images` under that folder, unless the config sets `outDir`. `--out <dir>` overrides it. While testing, pass `--out <scratch>/shots` so nothing lands in the repo early. When the shots are right, run once more without it.
   - **Colour scheme.** `"colorScheme": "light"` or `"dark"` at the top of the config, with an override per shot and for the GIF. The default is light, so the output does not depend on the machine's own mode. The app must follow `prefers-color-scheme`. Do not add a switch to the app only for captures. An app that follows it can give both schemes from one shot list. An app with one theme ships only that theme. Do not fake the other.
   - **Tall pages.** A shot shows only the viewport. For a taller page set `fullPage` or name an `element`. `"element": "body"` takes the whole page and stops where the content ends, while `fullPage` adds blank space under a page shorter than the viewport. For a scrolling panel or a layout sized to the viewport, give the shot a taller `viewport`. The GIF is always one viewport, so size its viewport to fit.
   - **GIF state.** Recording begins right after the page loads, and the steps run while it records. Anything a step sets, such as a filter or a select, shows as the old state in the first frames. Set it before recording starts: use `colorScheme`, and put what the app reads from the address in the URL `path`. To hold the opening frame, make the first step `{"wait": 1000}`.
   - **Selects.** A `select` step chooses an option of a `<select>` by its value.
   - **Names.** On the command line give a shot's name without `.png`. In the config either spelling works.
   - **Another port.** If the config's port is busy, copy the config to the scratch folder and change the port in `baseUrl` and `server.args` there (run from the same folder, with an absolute `--config`), or pass `--base-url <url> --server "<command> <args>"` for one run. The two go together when the command takes the port.
5. **Open every image** with an image-reading tool and reject blank, half-loaded, spinner, error, cut-off and stray-hover states. A focus ring or caret that the app itself draws is not a stray state; a hover left by the pointer is. If you cannot view images, skip stage 2 and say so in your report. Check the GIF: `node <skill>/scripts/verify-gif.mjs <gif> --frames <new empty folder>` prints size, frame count and play time, and writes one PNG per frame. Open a few frames, the first and the last among them.
6. Every name, address and account shown must be fictional (`example.com`, invented names).
7. Output: the file list with sizes, what each image shows, and an alt text for each: one or two sentences that name the screen, the state shown and the numbers visible, without "screenshot of". Images go in `docs/images/` unless the repo has a convention. Leave the capture config in the scratch folder and say that it could stay in the repo, so a later `--update` can retake images. The orchestrator asks the user and adds it only if they agree.

## 3. Draft

Read `references/readme-skeleton.md` and follow its shape. Size it to the project: a small app gets a short README, and a section with nothing true to say is deleted. The skeleton also covers a project inside a larger repository and a project with no screen. Read `references/fact-check-checklist.md` too, as your self-check before you hand over.

- Centered hero: logo (the project's own, or none), title, one-line tagline, at most four static badges, a jump-link row. One optional line may say what the README itself is, for example sample output.
- Demo GIF directly under the hero. A project with no screen shows real tool output there instead.
- "Use it when / not when".
- Quick start of three commands or fewer, with the one prerequisite line above it.
- "How it works" with Mermaid diagrams taken from the real code path. Open the code and follow the calls. Do not draw what you imagine. For an instruction file, draw the steps it orders.
- Screenshots, tall ones collapsed in `<details>` with a `width`.
- Reference material (options, config, data locations, long lists) collapsed or in short tables.
- Project layout tree, one file per line.
- Development, credits, license.

Keep every code line, the tree included, under about 95 characters, and split a long shell line with a trailing backslash. The preview column holds about 97 characters, and a longer line scrolls sideways.

Write against the code, not from memory: open the file that decides each statement. Match the project's voice. The default is plain and sober, with no emoji, no marketing adjectives, and each term explained on first use. Treat every sentence as a claim you will have to defend.

Badges state stable, true facts (runtime version, language, "no build step"). No counts that go stale, nothing that names the repo owner, no vanity counters. Build each badge URL from the documented format in the skeleton's markup notes, and list it as not yet fetched: stage 5 fetches it. When requirements differ by part (an app on one Node version, a tool on another), badge the one the quick start needs and state the others in the text where they apply.

The writer ends its report with a list titled **Claims I could not confirm**, in two parts: *not checked at all*, and *confirmed by reading only* (nothing was run). That list goes to the orchestrator and the fact-checker, not into the README. An honest list is worth more than a smooth README.

If a README already exists, read it first and keep what is still true. Its claims get checked too. Old READMEs often hold overstated claims too.

## 4. Render check

Follow `references/render-check.md`. Run it when every image and page the README references exists.

## 5. Fact-check

A different agent from the writer. Place the README at its final path first. Give it `references/fact-check-checklist.md` and the writer's "Claims I could not confirm" list.

It checks every checkable statement against the finished code, in fixed areas: layout tree, commands, options, config and keys, features versus what is wired, privacy claims (what leaves the machine), diagrams node by node, exports and data paths, links and anchors, badge URLs, numbers, images, install and "tested" claims. It fixes the README, never the code, and reports code problems it finds. It follows the network rule in Hard rules and never uses real personal data. With `--offline` it skips the URL fetches and lists those URLs as unchecked. It stops anything it started (a demo server, a test run) and checks that the port is free. After its edits it reruns the stage 4 script itself, because corrections change layout, and fixes only the layout problems its own edits caused. In `--check` mode it edits nothing and reports instead.

Expect many corrections. Earlier runs needed many corrections in drafts the writer believed were accurate.

## 6. Deliver

1. Work on a branch. If the repo is PR-only, never commit to the default branch.
2. Commit the README and the images together, in one commit. Stage files by explicit path, never everything at once: the tree can hold unrelated drafts, and some status tools shorten untracked paths.
3. **Ask before you push.** Show the user the branch name and the pull request text, and ask whether to push the branch and open the pull request. A request that already asked for a pull request or a push is a yes. After a no, or when nobody can answer, stop here: the commit stays on the local branch, and your report gives the commands to push it.
4. Push the branch and open the pull request (use a pull request description helper if your agent has one). Say in it that the images came from the offline demo with fictional data, and list the fact-check's code problems and any claims still unconfirmed.
5. **Wait for the owner's approval before merging.** Never merge it yourself.
