// Runs once a day in GitHub Actions: finds my repositories with the topic "yildiz" and redraws the star map.
//
//   yildiz        the repository is a star under its own name
//   yildiz-juno   all repositories with this topic are one star called "juno"
//
// A star has a picture if there is screens/juno.png, also for a private repository, or if the project's own web page has a
// share picture. Without one it is only a star. A fork stands for its original if my commits are there.
// projects.json can give a better name, text or link, and with a date it can add a project that is not in a repository of mine.
//
// SKY_TOKEN needs only the permission "Metadata: read". It can list my repositories, it cannot open code.
// The log of this repository is public, so nothing here may print the name of a private repository.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { draw } from './draw.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url)), ME = process.env.GITHUB_REPOSITORY_OWNER ?? 'berykay';
const tomorrow = message => Object.assign(new Error(message), { tomorrow: true }); // nothing I have to do, the next run will manage

// ---------- GitHub ----------
async function get(path) {
  for (let i = 0; i < 20; i++) {
    const r = await fetch('https://api.github.com/' + path, { headers: { authorization: `Bearer ${process.env.SKY_TOKEN}`, accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) }).catch(() => ({ status: 599 }));
    if (r.status === 202 || r.status === 429 || r.status >= 500) { await new Promise(go => setTimeout(go, 3000)); continue; } // busy
    if (r.status === 204 || r.status === 409) return []; // an empty repository
    if (!r.ok) throw Object.assign(new Error(`GitHub answered ${r.status}`), { status: r.status });
    return r.json();
  }
  throw tomorrow('GitHub is busy');
}
async function all(path) {
  const out = [];
  for (let page = 1; ; page++) { const part = await get(`${path}&per_page=100&page=${page}`); out.push(...part); if (part.length < 100) return out; }
}

// the last time I worked on a repository
async function worked(repo) {
  const mine = async name => (await get(`repos/${name}/commits?author=${ME}&per_page=1`))[0]?.commit.author.date;
  if (repo.private) return { repo, last: repo.pushed_at };
  if (repo.fork) {
    const { parent } = await get('repos/' + repo.full_name), last = parent && await mine(parent.full_name).catch(e => { if (e.status !== 404) throw e; }); // the original may be gone
    if (last) return { repo: parent, last };
  }
  return { repo, last: await mine(repo.full_name) ?? repo.pushed_at };
}

// ---------- pictures and links ----------
async function visit(url) { // a dead address leaves the map, a web page lends its share picture
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (r.status === 404 || r.status === 410) return { dead: true };
    const own = r.ok && !/(^|\.)(github|youtube)\.com$/.test(new URL(r.url).hostname) && /html/.test(r.headers.get('content-type')), tag = own && (await r.text()).match(/<meta[^>]+og:image["'][^>]*>/i)?.[0], image = tag?.match(/content=["']([^"']+)/)?.[1];
    return { image: image && new URL(image, r.url).href };
  } catch { return {}; } // not reachable today, so nothing changes
}
const shrink = (from, to) => {
  try { return execFileSync('cwebp', ['-quiet', '-resize', '480', '0', '-q', '82', from, '-o', to], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch (e) { throw e.code === 'ENOENT' ? tomorrow('the picture tool is missing') : new Error(`${from.split('/').pop()} is not a picture I can read`); }
};
export async function picture(key, image) {
  const mine = ['webp', 'png', 'jpg', 'jpeg'].map(e => at(`screens/${key}.${e}`)).find(existsSync), page = at(`screens/pages/${key}.webp`);
  if (!mine && image) try {
    const r = await fetch(image, { signal: AbortSignal.timeout(20000) }), file = join(tmpdir(), `sky-${key}`);
    if (r.ok) { writeFileSync(file, Buffer.from(await r.arrayBuffer())); mkdirSync(at('screens/pages'), { recursive: true }); shrink(file, page); }
  } catch { /* yesterday's picture stays */ }
  const file = mine ?? (existsSync(page) ? page : null);
  if (!file) return null;
  let b = readFileSync(file);
  if (!file.endsWith('.webp') || b.length > 60000) b = shrink(file, '-');
  const type = b.toString('latin1', 12, 16), [w, h] = type === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : type === 'VP8L' ? [(b.readUInt32LE(21) & 0x3fff) + 1, (b.readUInt32LE(21) >> 14 & 0x3fff) + 1] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return { data: 'data:image/webp;base64,' + b.toString('base64'), w, h };
}

// ---------- projects ----------
const SHORT = new Set(['ai', 'api', 'cv', 'db', 'ios', 'ml', 'ui']), LANGUAGE = { 'Jupyter Notebook': 'Python', ShaderLab: 'Unity', SCSS: 'CSS' };
export const pretty = s => (s.length > 14 ? s.replace(/([a-z])([A-Z])/g, '$1 $2') : s).replace(/[-_.]+/g, ' ').trim().split(' ').map(w => SHORT.has(w) ? w.toUpperCase() : /[A-Z]/.test(w) ? w : w[0].toUpperCase() + w.slice(1)).join(' ');
export const clean = (s, name) => (s ?? '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim().replace(new RegExp(`^${name.replace(/[^\w\s]/g, '.')}\\s*[:–-]\\s*`, 'i'), '').replace(/\.$/, '');

export async function describe(key, parts, own = {}) { // parts: the repositories of the project and when I last worked on them
  const last = Math.max(...[own.date, ...parts.map(p => p.last)].filter(Boolean).map(Date.parse));
  const main = (parts.find(p => p.repo.name.toLowerCase() === key) ?? parts.find(p => Date.parse(p.last) === last) ?? parts[0])?.repo, name = own.name ?? pretty(main && key === main.name.toLowerCase() ? main.name : key);
  let link, image;
  for (const url of [own.link, ...parts.map(p => p.repo.homepage), ...parts.filter(p => !p.repo.private).map(p => p.repo.html_url)].filter(u => /^https?:\/\//.test(u ?? ''))) {
    const page = await visit(url);
    if (!page.dead) { link = url; image = page.image; break; }
  }
  return { name, link, locked: !link, text: own.text ?? clean(main?.description, name), tool: own.tool ?? LANGUAGE[main?.language] ?? main?.language, picture: await picture(key, image), last };
}
// newest first, at most eight; those with a picture come before those that are only a star
export function choose(projects) {
  const list = [...projects].sort((a, b) => b.last - a.last).slice(0, 8);
  return [...list.filter(p => p.picture), ...list.filter(p => !p.picture)];
}

async function main() {
  if (!process.env.SKY_TOKEN) throw new Error('SKY_TOKEN is missing');
  const settings = JSON.parse(readFileSync(at('projects.json'), 'utf8')), groups = new Map(Object.keys(settings).filter(key => settings[key].date).map(key => [key, []]));
  for (const r of await all('user/repos?affiliation=owner')) for (const t of r.topics ?? []) {
    const m = t.match(/^yildiz(?:-(.+))?$/), key = (m?.[1] ?? r.name).toLowerCase();
    if (m) groups.set(key, [...groups.get(key) ?? [], r]);
  }
  if (![...groups.values()].flat().length) throw new Error('No repository has the topic "yildiz"');
  const projects = choose(await Promise.all([...groups].map(async ([key, repos]) => describe(key, await Promise.all(repos.map(worked)), settings[key])))), { files, html } = draw(projects);
  const readme = readFileSync(at('../README.md'), 'utf8'), next = readme.replace(/(<!-- sky[^>]*-->\n)[^]*?(\n<!-- \/sky -->)/, (_, a, b) => a + html + b);
  if (!next.includes(html)) throw new Error('README.md has no place for the map');
  // everything is ready before the first file changes, so a half drawn map is never saved
  mkdirSync(at('../assets'), { recursive: true });
  for (const old of readdirSync(at('../assets'))) if (/^\d-(night|day|phone)\.svg$/.test(old) && !files[old]) rmSync(at('../assets/' + old)); // whoever left the map also leaves the folder
  for (const [name, svg] of Object.entries(files)) writeFileSync(at('../assets/' + name), svg);
  writeFileSync(at('../README.md'), next);
  console.log(projects.map(p => `${p.name}: ${new Date(p.last).toISOString().slice(0, 10)}`).join(', '));
}
// What needs me ends in an error, and GitHub mails that to me. The daily run does so on Mondays only: one reminder a week, not seven.
const quiet = e => e.tomorrow || process.env.GITHUB_EVENT_NAME === 'schedule' && new Date().getUTCDay() !== 1;
if (process.argv[1] === fileURLToPath(import.meta.url)) await main().catch(e => { if (!quiet(e)) throw e; console.log(`${e.message}, the map stays as it is`); });
