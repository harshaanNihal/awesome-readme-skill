#!/usr/bin/env node
// Everything stage 5, --check and --update need to see first, in one call: the README with line numbers, the tracked files, what a
// script can already tell is wrong, what changed since the README was last touched, the code, a scratch copy to run things in, and
// an offline render.
// Usage: node look.mjs [--check | --update] [--no-render] [--readme FILE] [<repo>]
//   --check, --update: also print that mode's instructions and the parts of the fact-check checklist this README needs.
// Sends nothing anywhere, and writes only to a new temporary folder, which it prints. The render needs the packages of stage 4 in
// $README_TOOLS or ~/.cache/awesome-readme; without them it prints the install command and goes on.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LIMIT = 28_000; // characters printed in all: agents cut a longer output off. What doesn't fit goes to a file in the scratch folder
const WIDTH = 95;
const SOURCE = new Set(".js .mjs .cjs .jsx .ts .tsx .py .rb .go .rs .java .kt .swift .php .sh .c .h .cc .cpp .cs .vue .svelte .html .css .sql".split(" "));
const DATA = new Set(".json .toml .yaml .yml .ini .cfg .env .example".split(" "));
const SKIP = /(^|\/)(node_modules|\.git|dist|build|coverage|\.venv|__pycache__)(\/|$)|(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|uv\.lock|poetry\.lock)$/;

const args = process.argv.slice(2);
const at = args.indexOf("--readme");
const asked = at === -1 ? null : args.splice(at, 2)[1];
const render = !args.includes("--no-render");
const mode = ["check", "update"].find((m) => args.includes(`--${m}`));
const unknown = args.find((a) => a.startsWith("--") && !["--no-render", "--check", "--update"].includes(a));
if (unknown || (at !== -1 && !asked)) stop(`usage: node look.mjs [--check | --update] [--no-render] [--readme FILE] [<repo>]${unknown ? `   (unknown option ${unknown})` : ""}`);

const start = resolve(args.find((a) => !a.startsWith("--")) ?? ".");
if (!existsSync(start)) stop(`no such folder: ${start}`);
const top = git("rev-parse", "--show-toplevel").trim();
const repo = realpathSync(start);
const readme = asked ? resolve(start, asked) : join(repo, readdirSync(repo).find((n) => /^readme\.(md|markdown)$/i.test(n)) ?? "");
if (!existsSync(readme) || !statSync(readme).isFile()) stop(`no README in ${repo}. With none, --check and --update have nothing to work on: do a full run`);

function stop(text) {
  console.error(text);
  process.exit(2);
}
function git(...more) {
  const ran = spawnSync("git", ["-c", "core.fsmonitor=false", ...more], { cwd: start, encoding: "utf8", maxBuffer: 1 << 28 });
  return ran.status === 0 ? ran.stdout : "";
}
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (SKIP.test(relative(repo, path))) return [];
    return e.isDirectory() ? walk(path) : e.isFile() ? [relative(repo, path)] : [];
  });
}
const numbered = (text) => text.replace(/\n$/, "").split("\n").map((l, i) => `${String(i + 1).padStart(4)}  ${l}`).join("\n");
const said = [];
const say = (title, body) => said.push(`===== ${title}\n${body || "(nothing)"}`);
const list = (rows) => rows.join("\n");

// ---------- the files
const tracked = top ? git("ls-files", "-z", "--", ".").split("\0").filter(Boolean) : walk(repo);
const files = tracked.filter((f) => existsSync(join(repo, f)) && statSync(join(repo, f)).isFile());
const text = readFileSync(readme, "utf8");
const lines = text.split("\n");
const own = relative(repo, readme);
const read = Object.fromEntries(files.filter((f) => f !== own && !SKIP.test(f) && (SOURCE.has(extname(f)) || DATA.has(extname(f)) || /(^|\/)(Makefile|Dockerfile|Gemfile|Procfile|SKILL\.md)$/.test(f)))
  .filter((f) => statSync(join(repo, f)).size < 400_000).map((f) => [f, readFileSync(join(repo, f), "utf8")]));
const code = Object.entries(read);
const allCode = code.map(([, t]) => t).join("\n");
const isTest = (f) => /(^|\/)(tests?|specs?|__tests__|fixtures?)\/|\.(test|spec)\.|(^|\/)test_/.test(f);

// ---------- what a script can tell
const leads = [];
const lead = (line, what) => leads.push([line, what]);
const each = (pattern, use) => lines.forEach((l, i) => { for (const m of l.matchAll(pattern)) use(m, i + 1, l); });
const fenced = new Set();
for (let i = 0, open = false; i < lines.length; i += 1) {
  if (/^\s*(```|~~~)/.test(lines[i])) open = !open;
  else if (open) fenced.add(i + 1);
}

const seen = {};
const ids = new Set(lines.flatMap((l, i) => {
  const h = !fenced.has(i + 1) && l.match(/^#{1,6}\s+(.*?)\s*#*$/);
  if (!h) return [];
  const id = h[1].replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
  seen[id] = (seen[id] ?? -1) + 1;
  return [seen[id] ? `${id}-${seen[id]}` : id];
}));
for (const m of text.matchAll(/(?:name|id)="([^"]+)"/g)) ids.add(m[1]);
const urls = [];
each(/\]\(\s*<?([^)\s>]+)|(?:href|src)="([^"]+)"/g, (m, n) => {
  const to = m[1] ?? m[2];
  if (fenced.has(n)) return;
  if (to.startsWith("#")) { if (!ids.has(decodeURIComponent(to.slice(1)))) lead(n, `the jump link ${to} matches no heading`); }
  else if (/^[a-z][a-z+.-]*:/i.test(to)) urls.push(`${n}: ${to}`);
  else {
    const path = decodeURIComponent(to.split(/[#?]/)[0]);
    if (path && !existsSync(path.startsWith("/") ? join(top || repo, path) : join(dirname(readme), path))) lead(n, `the link ${to} points to no file`);
  }
});

const named = new Set();
const known = new Set(files.flatMap((f) => [f, basename(f), ...f.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"))]));
each(/[\w@.-]*\/?(?:[\w@.-]+\/)*[\w@-][\w@.-]*\.[a-z][a-z0-9]{0,8}\b/g, (m, n, l) => {
  const path = m[0].replace(/^\.\//, "");
  for (const f of files) if (f === path || f.endsWith(`/${path}`)) named.add(f);
  const whole = l.slice(Math.max(0, m.index - 12), m.index);
  if (/^\/|^\.\.|^[A-Z][a-z]+\.js$/.test(path) || /:\/\/|@$|\($/.test(whole) || known.has(path) || files.some((f) => f.endsWith(`/${path}`))) return;
  if (SOURCE.has(extname(path)) || DATA.has(extname(path)) || /\.(md|csv|txt|db|sqlite|log|xml)$/.test(path)) {
    lead(n, `${path}: no such file in the repo${allCode.includes(basename(path)) ? ` (the code names it: ${where(basename(path))})` : ", and no code names it"}`);
  }
});

function where(what) {
  for (const [f, t] of code) {
    const i = t.split("\n").findIndex((l) => l.includes(what));
    if (i !== -1) return `${f}:${i + 1}`;
  }
  return "";
}
const inCode = (what) => new RegExp(`(?<![\\w-])${what.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(allCode);
const flags = new Set();
each(/(?<![\w-])--[a-z][\w-]*/g, (m, n, l) => {
  flags.add(m[0]);
  if (!inCode(m[0]) && !inCode(m[0].slice(2)) && !/\b(git|npm (i|install|ci)|npx|pip|uv|brew|docker|curl|gh)\b/.test(l)) lead(n, `the option ${m[0]} is in no code file`);
});
const names = new Set();
each(/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g, (m, n) => {
  names.add(m[0]);
  if (!inCode(m[0])) lead(n, `the name ${m[0]} is in no code file`);
});

const manifest = read["package.json"] ? safe(() => JSON.parse(read["package.json"])) : null;
function safe(f) { try { return f(); } catch { return null; } }
if (manifest) {
  each(/\bnpm (?:run ([\w:.-]+)|(start|test)\b)/g, (m, n) => {
    if (!manifest.scripts?.[m[1] ?? m[2]]) lead(n, `package.json has no script "${m[1] ?? m[2]}"`);
  });
}
const needs = { node: manifest?.engines?.node, python: (read["pyproject.toml"] ?? "").match(/requires-python\s*=\s*["']([^"']+)/)?.[1] };
each(/\b(node(?:\.js)?|python)\s+(?:v|version\s*)?(\d+(?:\.\d+)*)/gi, (m, n) => {
  const need = needs[m[1].toLowerCase().startsWith("node") ? "node" : "python"];
  if (need && need.match(/\d+(?:\.\d+)*/)?.[0] !== m[2]) lead(n, `says ${m[0]}, the manifest says ${need}`);
});
lines.forEach((l, i) => { if (fenced.has(i + 1) && l.length > WIDTH) lead(i + 1, `a code line of ${l.length} characters scrolls sideways (over ${WIDTH})`); });

// The other direction: in the code, not in the README.
const missing = [];
const hits = (pattern, use) => { for (const [f, t] of code) if (!isTest(f)) t.split("\n").forEach((l, i) => { for (const m of l.matchAll(pattern)) use(m, `${f}:${i + 1}`, l); }); };
const once = new Set();
const first = (what, body) => { if (!once.has(what)) { once.add(what); missing.push(body); } };
hits(/(["'`])(--[a-z][\w-]*)/g, (m, spot) => { if (!flags.has(m[2])) first(m[2], `option ${m[2]} (${spot})`); });
hits(/process\.env\.([A-Z]\w+)|(?:environ(?:\.get)?|getenv|ENV)\s*[[(]\s*["']([A-Z]\w+)/g, (m, spot) => { const v = m[1] ?? m[2]; if (!names.has(v) && !text.includes(v)) first(v, `environment variable ${v} (${spot})`); });
const treeFolders = new Set([...named].filter((f) => SOURCE.has(extname(f))).map((f) => dirname(f)));
for (const f of files) if (treeFolders.has(dirname(f)) && SOURCE.has(extname(f)) && !named.has(f)) missing.push(`file ${f} (the README names its neighbours)`);

const touches = [];
hits(/\b(?:writeFile|appendFile|createWriteStream|mkdir|makedirs|write_text|write_bytes|unlink|rename|localStorage|setItem)\w*|open\(.*["'][wax]b?\+?["']|File\.write|os\.Create/g, (m, spot, l) => touches.push(`writes   ${spot}  ${l.trim().slice(0, 140)}`));
hits(/\bfetch\(|XMLHttpRequest|\bhttps?\.(?:get|request)|\baxios|\brequests\.|urllib|\bhttpx|net\/http|\bWebSocket|sendBeacon|\bdgram|\bsocket\(|https?:\/\/(?!www\.w3\.org)[\w.-]+/g, (m, spot, l) => touches.push(`network  ${spot}  ${l.trim().slice(0, 140)}`));

// ---------- what changed since the README was touched
const last = top ? git("log", "-1", "--format=%H", "--", readme).trim() : "";
const since = last ? git("log", "--reverse", "--format=%h %ad %s", "--date=short", `${last}..HEAD`, "--", ".") : "";
const diff = last ? git("diff", last, "--", ".", `:(exclude)${own}`) : "";
const count = (t) => { const c = new Map(); for (const w of t.match(/--[a-z][\w-]*|[A-Za-z_][\w-]{2,}/g) ?? []) c.set(w, (c.get(w) ?? 0) + 1); return c; };
const gone = [];
if (diff) {
  const minus = count(diff.split("\n").filter((l) => /^-(?!--)/.test(l)).join("\n"));
  for (const w of minus.keys()) if (!inCode(w)) gone.push(w);
  for (const l of diff.split("\n")) { // old values, such as a default: gone as a quoted string, even when the word lives on
    if (/^-(?!--)/.test(l)) for (const m of l.matchAll(/["']([\w./-]{3,})["']/g)) if (!allCode.includes(`"${m[1]}"`) && !allCode.includes(`'${m[1]}'`)) gone.push(m[1]);
  }
}
const stale = [...new Set(gone)].flatMap((w) => files.filter((f) => !read[f] || !SOURCE.has(extname(f))).filter((f) => /\.(md|markdown|txt|rst|adoc|ya?ml|json|toml|html)$/.test(f)).flatMap((f) =>
  readFileSync(join(repo, f), "utf8").split("\n").flatMap((l, i) => (new RegExp(`(?<![\\w-])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(l) ? [`${f}:${i + 1}  ${w}:  ${l.trim().slice(0, 120)}`] : []))));

// ---------- a copy to run things in, and the render
const scratch = mkdtempSync(join(tmpdir(), "readme-"));
const copy = join(scratch, "copy");
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); cpSync(join(repo, f), join(copy, f)); }
mkdirSync(join(scratch, "tmp"));
const tools = process.env.README_TOOLS || join(homedir(), ".cache/awesome-readme");
const skill = join(dirname(fileURLToPath(import.meta.url)), "..");
let shown = "skipped (--no-render)";
if (render) {
  const packages = ["puppeteer-core", "marked", "github-markdown-css", "mermaid"];
  if (packages.some((p) => !existsSync(join(tools, "node_modules", p)))) {
    shown = `not possible: packages are missing in ${tools}. Installing them once needs the npm registry:\n  mkdir -p ${tools} && npm i --prefix ${tools} puppeteer-core marked@18.2.0 github-markdown-css@5.8.1 mermaid@11.4.1`;
  } else {
    const ran = spawnSync("bash", [join(skill, "scripts/preview/render.sh"), "--offline", readme, top || repo, join(scratch, "preview")],
      { encoding: "utf8", env: { ...process.env, README_TOOLS: tools }, timeout: 120_000 });
    const shots = join(scratch, "preview/shots");
    const plain = !/<details|<img|!\[|```mermaid|^> \[!/m.test(text); // then light and dark have the same layout
    const open = existsSync(shots) ? readdirSync(shots).filter((n) => n.endsWith(".png") && !n.includes("-first") && !(plain && n.startsWith("light"))).sort() : [];
    shown = `${ran.stdout}${ran.stderr}`.trim() + `\nexit code ${ran.status}\nOpen these pictures${plain ? " (light has the same layout: no image, diagram, callout or <details>)" : ""}, in ${shots}/:\n  ${open.join(" ")}`;
  }
}

// ---------- the instructions: the mode, and the checklist without the areas this README has nothing for
function instructions() {
  const [intro, ...areas] = readFileSync(join(skill, "references/fact-check-checklist.md"), "utf8").split(/^(?=### \d+\. )/m);
  const tail = areas.at(-1).split(/^(?=## )/m);
  areas[areas.length - 1] = tail[0];
  const uses = { 6: /privacy|network|offline|\bsen[dt]s?\b|leaves?\b|stor(e|es|ed)\b|\bdisk\b|local|telemetry|secure|private/i, 7: /```mermaid/, 10: /shields\.io|badge/i, 12: /<img|!\[/, 13: /\btested\b|verified|works (with|on)|install/i };
  const left = [];
  const kept = areas.filter((a) => {
    const [, n, name] = a.match(/^### (\d+)\. (.*)/);
    if (uses[n] && !uses[n].test(text)) return left.push(`${n} (${name})`), false;
    return true;
  });
  const report = tail.slice(1).filter((t) => /in `--check` mode/.test(t.split("\n")[0]) === (mode === "check"));
  return [readFileSync(join(skill, `references/${mode}.md`), "utf8"), intro, ...kept, ...report].map((t) => t.trim()).join("\n\n") + (left.length ? `\n\nLeft out, because this README has nothing of the kind: areas ${left.join(", ")}.` : "");
}

// ---------- the report: first what must be seen, then the long texts as far as they fit
if (mode) say(`Instructions for --${mode}`, instructions());
const open = git("status", "--short").trimEnd();
say("The project", `README: ${readme}\nRepository: ${top || `${repo} (no git)`}${open ? `\nUncommitted:\n${open}` : ""}`);
say("Tracked files (bytes)", files.length > 150 ? `${files.length} files: list them with git ls-files` : list(files.map((f) => `${String(statSync(join(repo, f)).size).padStart(8)}  ${f}`)));
say("Leads: the README says it, the repo doesn't (check each one)", list([...new Set(leads.sort((a, b) => a[0] - b[0]).map(([n, w]) => `line ${n}: ${w}`))]));
say("Leads: the code has it, the README doesn't", some(missing));
say("Where the code writes files or uses the network, for privacy claims (patterns only: a search can miss one)", some(touches));
say("URLs in the README (not fetched)", some(urls));
say(`Commits since the README was last changed${last ? ` (${last.slice(0, 7)})` : ""}`, some(since.trimEnd().split("\n").filter(Boolean)));
if (diff) say("Old names that are gone from the code but still in the docs", some([...new Set(stale)]));
say("Render, offline: an approximation of GitHub", shown);
say("Scratch", `${scratch}
  copy/     the tracked files: run commands here, so the repo stays untouched. Start with
            cd ${copy} && export TMPDIR=${join(scratch, "tmp")} npm_config_offline=true npm_config_update_notifier=false
            With these set npm asks no server for anything, so there is nothing to look up afterwards
  preview/  the render, with its pictures in shots/`);

// In a large project the lists alone can pass the limit. The longest go to files, with their first rows kept here:
// the plain lists first, then the leads and the render notes, which keep more. Instructions and scratch paths stay whole.
const lists = [["Tracked files", "files.txt", 700], ["Where the code writes", "touches.txt", 700], ["URLs in", "urls.txt", 700], ["Commits since", "commits.txt", 700],
  ["Leads: the code has it", "missing.txt", 700], ["Old names", "old-names.txt", 700], ["Leads: the README says it", "leads.txt", 3_000], ["Render", "render.txt", 3_000]];
const size = () => said.join("\n\n").length;
while (size() > LIMIT - 1_500) {
  const long = lists.map(([title, name, keep]) => ({ name, keep, at: said.findIndex((x) => x.startsWith(`===== ${title}`)) }))
    .filter(({ at, keep }) => at !== -1 && said[at].length > keep + 500)
    .sort((x, y) => x.keep - y.keep || said[y.at].length - said[x.at].length)[0];
  if (!long) break;
  const rows = said[long.at].split("\n");
  writeFileSync(join(scratch, long.name), `${said[long.at]}\n`);
  let kept = 0;
  for (let length = 0; kept < rows.length && (length += rows[kept].length + 1) < long.keep;) kept++;
  said[long.at] = `${rows.slice(0, kept).join("\n")}\n... and ${rows.length - kept} more lines: all of it is in ${join(scratch, long.name)}`;
}

let room = LIMIT - size();
const long = [["README.txt", "README, with line numbers", numbered(text)], ...(diff ? [["diff.txt", "What those commits changed", diff.trimEnd()]] : []),
  ["code.txt", "The code, with line numbers", code.map(([f, t]) => `--- ${f}\n${numbered(t)}`).join("\n")]];
for (const [name, title, body] of long) {
  if (body.length < room) { say(title, body); room -= body.length; continue; }
  writeFileSync(join(scratch, name), `${body}\n`);
  say(title, `Too long to print: ${body.length} characters, ${body.split("\n").length} lines, in ${join(scratch, name)}. ${name === "code.txt" ? "Read the files that decide a claim." : "Read all of it."}`);
}
console.log(said.join("\n\n"));

function some(rows) {
  return list(rows.length > 60 ? [...rows.slice(0, 60), `... and ${rows.length - 60} more`] : rows);
}
