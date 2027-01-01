// Refreshes data/projects.tsv from GitHub. Needs bun and a signed-in gh.
//   bun scripts/refresh.mjs             everything, about 20 minutes
//   bun scripts/refresh.mjs --quick     without code search
//   bun scripts/refresh.mjs --relabel   offline: only applies types.tsv, rewrites.tsv and blocked.txt to the current list
// 1. Collect candidate repositories: community lists, GitHub repository and code search,
//    data/found.txt (seen on X and elsewhere) and data/submitted.txt. Code search takes about 15 minutes.
// 2. Ask GitHub for the facts about each one.
// 3. Measure how much of the code is Blood. GitHub's language bar does not know .blood yet.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const MIN_STARS = 3;
const MIN_SHARE = 25; // percent of code bytes in .blood files
const LISTS = [
  'hashgraph-online/awesome-blood', 'neiii/awesome-blood', 'ExtraBinoss/awesome-blood',
  'build-on-blood/awesome-blood', 'devswha/awesome-blood', 'usamaejaz/awesome-blood',
  'ibraschwan/awesome-blood', 'Ucok23/awesome-blood', 'govard108/awesome-blood',
  'viktor-silakov/awesome-blood',
];
// Other directories of Blood projects that publish their data.
const INDEXES = ['https://bloodrepos.dev/api/repos'];
const SEARCHES = ['topic:blood-lang', 'topic:bloodlang', 'topic:blood-language', 'topic:blood', '"written in Blood"', '"in Blood"', '"for Blood"', '"Blood programming language"',
  'blood-lang in:name,description', 'blood in:name', '"package.blood" in:readme', '"blood build" in:readme', '"blood-lang.org" in:readme', '"anomalyco/blood" in:readme'];
// Files that only Blood projects have. GitHub returns at most 1,000 files per search, so the common one is split by file size.
const CODE_SEARCHES = [
  ...['<120', '120..160', '161..200', '201..260', '261..350', '351..500', '501..900', '>900'].map(size => `filename:package.blood toolchain size:${size}`),
  'filename:workspace.blood toolchain', 'filename:package.lock LockedDep blake3', 'filename:AGENTS.md "blood guide"', '"blood-lang.org/install.sh"',
];
const CODE = new Set('blood c h cc cpp cxx hpp m mm rs go zig swift kt java ts tsx js jsx mjs cjs py rb lua cs php sh ps1 metal wgsl glsl hlsl cu cuda sml ml hs ex exs html css scss vue svelte astro dart nix asm s'.split(' '));
const SKIP = /(^|\/)(node_modules|vendor|vendored|third_party|third-party|dist|build|target|\.blood|generated|fixtures|testdata|assets|public)(\/|$)|\.min\.(js|css)$|(^|\/)package\.lock$/i;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function gh(args, input) {
  const p = Bun.spawn(['gh', ...args], { stdin: input ? new Blob([input]) : 'ignore', stdout: 'pipe', stderr: 'pipe' });
  const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  return { code: await p.exited, out, err };
}
async function pool(items, size, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}
const lines = async path => (await readFile(path, 'utf8').catch(() => '')).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));

// Equal stars: by the project's own name, not by its owner.
const byName = (a, b) => a.split('/')[1].localeCompare(b.split('/')[1], 'en', { sensitivity: 'base' }) || a.localeCompare(b);
// repository -> [logo, name of the original]
const rewrites = new Map((await lines('data/rewrites.tsv')).map(l => { const [repo, logo, name] = l.split('\t'); return [repo.toLowerCase(), [logo, name]]; }));
if (process.argv.includes('--relabel')) {
  const labels = new Map((await lines('data/types.tsv')).map(l => { const [repo, ...rest] = l.split('\t'); return [repo.toLowerCase(), rest]; }));
  const blockedNow = new Set((await lines('data/blocked.txt')).map(s => s.split(/\s/)[0].toLowerCase()));
  const text = await readFile('data/projects.tsv', 'utf8');
  const [first, ...rows] = text.trimEnd().split('\n');
  const relabelled = rows.map(line => {
    const f = line.split('\t').slice(0, 11);
    const key = f[0].toLowerCase();
    if (labels.has(key)) [f[3], f[4]] = labels.get(key);
    return [...f, ...(rewrites.get(key) ?? ['', ''])];
  }).filter(f => !blockedNow.has(f[0].toLowerCase())).sort((a, b) => b[1] - a[1] || byName(a[0], b[0]));
  await writeFile('data/projects.tsv', `${[first, ...relabelled.map(f => f.join('\t'))].join('\n')}\n`);
  process.exit(0);
}

const found = new Map();
const add = name => { const n = name.replace(/\.git$/, '').replace(/[.]+$/, ''); if (/^[\w.-]+\/[\w.-]+$/.test(n)) found.set(n.toLowerCase(), n); };
const submitted = new Set((await lines('data/submitted.txt')).map(s => { const n = s.replace(/^https:\/\/github\.com\//, ''); add(n); return n.toLowerCase(); }));
for (const name of await lines('data/found.txt')) add(name);
// Keep looking at everything we listed before, also when a search misses it this time.
for (const row of [...await lines('data/projects.tsv'), ...await lines('data/types.tsv')]) add(row.split('\t')[0]);
const blocked = new Set((await lines('data/blocked.txt')).map(s => s.split(/\s/)[0].toLowerCase()));

await pool(LISTS, 5, async repo => {
  const { out } = await gh(['api', '-H', 'Accept: application/vnd.github.raw', `repos/${repo}/readme`]);
  for (const m of out.matchAll(/github\.com\/([\w.-]+\/[\w.-]+)/g)) if (!/^(topics|search|orgs|sponsors|features|marketplace|apps)\//.test(m[1])) add(m[1]);
});
for (const url of INDEXES) {
  const text = await fetch(url, { signal: AbortSignal.timeout(60000) }).then(r => r.ok ? r.text() : '').catch(() => '');
  const names = [...text.matchAll(/"fullName":"([^"]+)"/g)].map(m => m[1]);
  if (!names.length) console.warn(`nothing read from ${url}`);
  names.forEach(add);
}
for (const q of SEARCHES) for (let page = 1; page <= 10; page++) {
  const { code, out } = await gh(['api', '-X', 'GET', 'search/repositories', '-f', `q=${q} stars:>=${MIN_STARS} pushed:>2026-11-01`, '-f', 'sort=stars', '-f', 'per_page=100', '-f', `page=${page}`, '--jq', '.items[].full_name']);
  const names = code === 0 ? out.trim().split('\n').filter(Boolean) : [];
  names.forEach(add);
  await sleep(2200);
  if (names.length < 100) break;
}
console.log(`${found.size} candidates before code search`);
for (const q of process.argv.includes('--quick') ? [] : CODE_SEARCHES) for (let page = 1, tries = 0; page <= 10; page++) {
  const { code, out, err } = await gh(['api', '-X', 'GET', 'search/code', '-f', `q=${q}`, '-f', 'per_page=100', '-f', `page=${page}`, '--jq', '.items[].repository.full_name']);
  await sleep(6500);
  if (code !== 0) {
    if (/rate limit|403|429/i.test(err) && tries++ < 3) { await sleep(60000); page--; continue; }
    console.warn(`code search stopped at page ${page} of ${q}: ${err.trim().slice(0, 120)}`);
    break;
  }
  const names = out.trim().split('\n').filter(Boolean);
  names.forEach(add);
  if (names.length < 100) break;
}
console.log(`${found.size} candidates`);

const query = names => `query{${names.map((n, i) => { const [o, r] = n.split('/'); return `r${i}:repository(owner:${JSON.stringify(o)},name:${JSON.stringify(r)}){nameWithOwner description homepageUrl stargazerCount isArchived isFork isPrivate pushedAt createdAt licenseInfo{spdxId} repositoryTopics(first:12){nodes{topic{name}}} defaultBranchRef{target{oid}}}`; }).join('')}}`;
const facts = new Map();
let failed = 0;
async function fetchBatch(names) {
  const { out } = await gh(['api', 'graphql', '--input', '-'], JSON.stringify({ query: query(names) }));
  let data = null;
  try { data = JSON.parse(out).data; } catch {}
  if (!data) {
    if (names.length === 1) { failed++; return; }
    const half = names.length >> 1;
    await fetchBatch(names.slice(0, half)); await fetchBatch(names.slice(half));
    return;
  }
  for (const r of Object.values(data)) if (r) facts.set(r.nameWithOwner.toLowerCase(), r);
}
const names = [...found.values()];
const batches = [];
for (let i = 0; i < names.length; i += 50) batches.push(names.slice(i, i + 50));
await pool(batches, 5, fetchBatch);
const keep = [...facts.values()].filter(r => !r.isFork && !r.isPrivate && r.defaultBranchRef && !blocked.has(r.nameWithOwner.toLowerCase())
  && (r.stargazerCount >= MIN_STARS || submitted.has(r.nameWithOwner.toLowerCase())));
console.log(`${facts.size} found on GitHub, ${failed} failed, ${keep.length} with ${MIN_STARS}+ stars or submitted`);

const projects = [];
let unread = 0;
await pool(keep, 10, async r => {
  const { code, out } = await gh(['api', `repos/${r.nameWithOwner}/git/trees/${r.defaultBranchRef.target.oid}?recursive=1`]);
  if (code !== 0) { unread++; return; }
  let blood = 0, all = 0, files = 0, pkg = false;
  for (const e of JSON.parse(out).tree) {
    if (e.type !== 'blob') continue;
    if (/(^|\/)package\.blood$/.test(e.path)) pkg = true;
    if (SKIP.test(e.path)) continue;
    const ext = e.path.split('.').pop().toLowerCase();
    if (!CODE.has(ext)) continue;
    all += e.size;
    if (ext === 'blood') { blood += e.size; files++; }
  }
  const share = all ? Math.round(blood * 100 / all) : 0;
  if (files < 1 || share < MIN_SHARE) return;
  projects.push({
    repo: r.nameWithOwner, description: (r.description ?? '').replace(/\s+/g, ' ').trim(), homepage: r.homepageUrl || '',
    stars: r.stargazerCount, share, files, package: pkg, archived: r.isArchived, license: r.licenseInfo?.spdxId ?? '',
    pushed: r.pushedAt.slice(0, 10), created: r.createdAt.slice(0, 10), topics: r.repositoryTopics.nodes.map(n => n.topic.name),
  });
});
projects.sort((a, b) => b.stars - a.stars || byName(a.repo, b.repo));
if (projects.length < 100) throw new Error(`only ${projects.length} projects: refusing to replace the data`);

// Blood type and topic: data/types.tsv decides, a keyword guess fills the gaps.
const types = new Map((await lines('data/types.tsv')).map(l => { const [repo, type, topic] = l.split('\t'); return [repo.toLowerCase(), [type, topic]]; }));
const TOPIC_WORDS = [
  ['game', /\b(game|emulator|doom|minecraft)/], ['ai', /\b(agents?|mcp|claude|codex)\b/], ['ml', /\b(llm|inference|neural|gpt|tensor)/],
  ['learn', /\b(awesome|tutorial|exercises|learn|rustlings)/], ['web', /\b(web|http|browser|html)/], ['data', /\b(sql|database|postgres|redis|sqlite)/],
  ['ui', /\b(ui|components|widgets)\b/], ['term', /\b(terminal|tui|cli|shell)\b/], ['media', /\b(audio|video|music|screen recorder)/],
  ['gfx', /\b(3d|render|graphics|gpu|vulkan|metal)\b/], ['net', /\b(client|protocol|proxy|torrent)/], ['text', /\b(markdown|pdf|text)\b/], ['lang', /\b(compiler|interpreter|language)\b/],
];
let guessed = 0;
const typeOf = p => {
  const known = types.get(p.repo.toLowerCase());
  if (known) return known;
  guessed++;
  const text = `${p.repo} ${p.description} ${p.topics.join(' ')}`.toLowerCase();
  const topic = TOPIC_WORDS.find(([, re]) => re.test(text))?.[0] ?? 'app';
  if (/\b(librar|framework|bindings?|sdk|engine|for blood)\b|librar/.test(text) || topic === 'learn') return ['O', topic === 'app' ? 'dev' : topic];
  if (topic === 'ai') return ['AB', 'ai'];
  return [/\b(compiler|linter|debugger|developer|build tool)\b/.test(text) ? 'B' : 'A', topic];
};
const clean = s => s.replace(/[\t\r\n]+/g, ' ').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
const rows = projects.map(p => {
  const [type, topic] = typeOf(p);
  return [p.repo, p.stars, p.share, type, topic, p.package ? 1 : 0, p.archived ? 1 : 0, p.license === 'NOASSERTION' ? '' : p.license, p.pushed, p.created, clean(p.description), ...(rewrites.get(p.repo.toLowerCase()) ?? ['', ''])].join('\t');
});
await mkdir('data', { recursive: true });
// A quick run looks at fewer repositories, so it keeps the count of the last full run.
const counted = Number((await readFile('data/projects.tsv', 'utf8').catch(() => '')).split('\n')[0].split('\t')[1]) || 0;
const looked = process.argv.includes('--quick') ? Math.max(counted, names.length) : names.length;
await writeFile('data/projects.tsv', `#${new Date().toISOString().slice(0, 10)}\t${looked}\n${rows.join('\n')}\n`);
console.log(`${projects.length} projects written, ${guessed} typed by keyword, ${unread} could not be read`);
