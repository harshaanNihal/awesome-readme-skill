# What leaves the machine

Use this to answer what a run sends and where. Each row was checked against the scripts.

| Stage | What leaves the machine | To where | How to avoid it |
|---|---|---|---|
| 1 | Nothing. A refresh of the research (when asked, or when the project is a different kind of thing from the sample) downloads public READMEs | raw.githubusercontent.com | Use `references/readme-patterns.md` as it is |
| 2 | Nothing from the project. The helper packages are downloaded when you install them. Only if the run allows remote origins (`--allow-remote` or `allowOrigins`): Chrome's own startup requests, which carry nothing from the project | npm registry; browser vendor hosts (Google's, for Chrome) in that case only | `--no-images`, or keep the capture run loopback-only: then Chrome starts with a host resolver rule that fails every host name except loopback, so nothing but the demo instance is reached, Chrome's own requests included. The tool also aborts and lists page requests to other origins |
| 3 | Nothing | none | not needed |
| 4, default | The whole README text. Two downloads that carry no README text: the stylesheet and the Mermaid script. Chrome's own startup requests, which carry nothing from the README | GitHub's Markdown API through `gh`; cdnjs.cloudflare.com; cdn.jsdelivr.net; browser vendor hosts (Google's, for Chrome) | `--offline` |
| 4, `--offline` | Nothing. The helper packages are downloaded once when you install them | npm registry | Install them before the run |
| 5 | A plain GET or HEAD, without credentials, of each URL the README links or embeds (docs links, badge images) | the hosts in those URLs | `--offline` skips them and lists them as unchecked |
| 6 | The branch, the README, the images and the pull request text | the project's remote and GitHub | Say no when stage 6 asks. The commit then stays on the local branch |
