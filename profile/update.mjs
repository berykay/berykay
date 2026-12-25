// Runs once a day in GitHub Actions and draws my projects on my profile.
//
// projects.json lists the projects in the order they are shown. One without a link is marked as private.
// A public repository of mine with the topic "profile" needs no place in that list: it comes first by itself, with its own name,
// "About", language and link. What a name does is drawn in draw.mjs, a new one gets a marker that runs under it.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { draw } from './draw.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url)), ME = process.env.GITHUB_REPOSITORY_OWNER ?? 'berykay', TOKEN = process.env.GITHUB_TOKEN;
const later = message => Object.assign(new Error(message), { later: true }); // nothing I have to do, the next run will manage

// ---------- repositories with the topic ----------
async function repositories() {
  const found = [];
  for (let page = 1, tries = 0; ;) {
    const r = await fetch(`https://api.github.com/users/${ME}/repos?per_page=100&page=${page}`, { headers: TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}, signal: AbortSignal.timeout(20000) }).catch(() => ({ ok: false }));
    if (!r.ok) { if (++tries > 5) throw later('GitHub does not answer'); await new Promise(go => setTimeout(go, 3000)); continue; }
    const part = await r.json(); found.push(...part);
    if (part.length < 100) return found.filter(repo => repo.topics?.includes('profile')).sort((a, b) => a.created_at < b.created_at ? 1 : -1);
    page++;
  }
}
const SHORT = new Set(['ai', 'api', 'cv', 'db', 'ios', 'ml', 'ui']), LANGUAGE = { 'Jupyter Notebook': 'Python', ShaderLab: 'Unity', SCSS: 'CSS' };
export const pretty = s => /\.\w/.test(s) ? s : (s.length > 14 ? s.replace(/([a-z])([A-Z])/g, '$1 $2') : s).replace(/[-_.]+/g, ' ').trim().split(' ').map(w => SHORT.has(w) ? w.toUpperCase() : /[A-Z]/.test(w) ? w : w[0].toUpperCase() + w.slice(1)).join(' ');
export const clean = (s, name) => (s ?? '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim().replace(new RegExp(`^${name.replace(/[^\w\s]/g, '.')}\\s*[:–-]\\s*`, 'i'), '').split(/\.\s/)[0].replace(/\.$/, '');
const same = (project, repo) => [project.key, project.link?.replace(/\/+$/, '').split('/').pop()].some(s => s?.toLowerCase() === repo.name.toLowerCase());
export function complete(list, repos) { // new repositories first, then the list
  const fresh = repos.filter(repo => !list.some(project => same(project, repo))).map(({ name, description, language, homepage, html_url }) =>
    ({ key: name.toLowerCase(), name: pretty(name), text: clean(description, pretty(name)), tool: LANGUAGE[language] ?? language, link: /^https?:\/\//.test(homepage) ? homepage : html_url }));
  return [...fresh, ...list].slice(0, 8);
}

// ---------- links ----------
export async function look(project) { // a link that is gone disappears, one that cannot be reached today changes nothing
  const page = project.link && await fetch(project.link, { method: 'HEAD', signal: AbortSignal.timeout(20000) }).catch(() => ({}));
  return [404, 410].includes(page?.status) ? { ...project, link: undefined, note: project.note ?? '' } : project;
}

async function main() {
  const projects = await Promise.all(complete(JSON.parse(readFileSync(at('projects.json'), 'utf8')), await repositories()).map(look)), { files, html } = draw(projects);
  const readme = readFileSync(at('../README.md'), 'utf8'), next = readme.replace(/(<!-- projects[^>]*-->\n)[^]*?(\n<!-- \/projects -->)/, (_, a, b) => a + html + b);
  if (!next.includes(html)) throw new Error('README.md has no place for the projects');
  // everything is ready before the first file changes, so a half drawn profile is never saved
  mkdirSync(at('cards'), { recursive: true });
  for (const old of readdirSync(at('cards'))) if (/-(night|day)\.svg$/.test(old) && !files[old]) rmSync(at('cards/' + old)); // a project that is no longer shown
  for (const [name, svg] of Object.entries(files)) writeFileSync(at('cards/' + name), svg);
  writeFileSync(at('../README.md'), next);
  console.log(projects.map(p => p.name).join(', '));
}
// What needs me ends in an error, and GitHub mails that to me. The daily run does so on Mondays only: one reminder a week, not seven.
const quiet = e => e.later || process.env.GITHUB_EVENT_NAME === 'schedule' && new Date().getUTCDay() !== 1;
if (process.argv[1] === fileURLToPath(import.meta.url)) await main().catch(e => { if (!quiet(e)) throw e; console.log(`${e.message}, the profile stays as it is`); });
