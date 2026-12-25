// Draws the star map for my GitHub profile.
// One rule: every star is a project, and the brighter it is, the more recently I worked on it. Nothing else looks like a star.
//
//   draw(projects) -> { files: { '1-night.svg': '<svg ...', ... }, html: the pictures for README.md }
//
// A project: { name, text, tool, link, locked, picture: { data, w, h }, last }
// The projects stand in rows of two, left and right of the line that joins their stars. The first row is the big one.
import { readFileSync } from 'node:fs';

const LETTERS = JSON.parse(readFileSync(new URL('letters.json', import.meta.url), 'utf8')), W = 846, DAY = 864e5;
const THEMES = {
  night: { sky: ['#1b2550', '#0d1330', '#070a19'], line: '#d9b978', ink: '#f6eeda', soft: '#c9c3b6', star: '#fff6df', fresh: '#ffd166', net: .09, halo: .55 },
  day: { sky: ['#fdf9ee', '#f6edd8', '#ecdfc2'], line: '#9a7a43', ink: '#1c2748', soft: '#5d6070', star: '#22305c', fresh: '#c47f0a', net: .15, halo: .3 },
};
const SERIF = `'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif`;

// ---------- numbers and letters ----------
const n = x => +x.toFixed(2), rad = a => a * Math.PI / 180;
const esc = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.codePointAt(0)};`);
const width = (s, size, italic) => [...s.replace(/ı/g, 'i').normalize('NFD')].reduce((w, ch) => {
  const k = ch.charCodeAt(0);
  return w + (k > 767 && k < 880 ? 0 : (italic ? LETTERS.italic : LETTERS.upright)[k - 32] ?? { '…': 1000, '—': 1000, '·': 250 }[ch] ?? 560);
}, 0) * size / 1000;

// as few lines as possible, as even as possible; null if it does not fit
function wrap(s, size, max, most) {
  const words = s.split(/\s+/).filter(Boolean);
  for (let k = 1; k <= Math.min(most, words.length); k++) {
    let best = null;
    const cut = (from, left, lines, loss) => {
      for (let to = left === 1 ? words.length : from + 1; to <= words.length - left + 1; to++) {
        const line = words.slice(from, to).join(' '), room = max - width(line, size), sum = loss + room * room;
        if (room < 0 || (best && sum >= best.sum)) continue;
        if (left === 1) best = { sum, lines: [...lines, line] }; else cut(to, left - 1, [...lines, line], sum);
      }
    };
    cut(0, k, [], 0);
    if (best) return best.lines;
  }
  return null;
}
// a name stays on one line if it is still readable there, otherwise it gets two, at last it is cut
function title(s, size, least, max) {
  const one = Math.min(size, size * max / width(s, size));
  if (one >= least) return { size: one, lines: [s] };
  for (let z = size * .72; z >= least * .8; z -= .5) { const lines = wrap(s, z, max, 2); if (lines) return { size: z, lines }; }
  let t = s; while (t.length > 1 && width(t + '…', least) > max) t = t.slice(0, -1).trimEnd();
  return { size: least, lines: [t + '…'] };
}
// a description gets a little smaller before it is cut, first at a natural pause, then between words
function brief(s, size, max, most) {
  for (const z of [size, size * .95, size * .9]) { const lines = wrap(s, z, max, most); if (lines) return { size: z, lines }; }
  for (let t = s; t;) {
    const at = Math.max(...['. ', ', ', '; ', ': ', ' (', ' - ', ' – '].map(p => t.lastIndexOf(p)));
    if (at < 8) break;
    const lines = wrap(t = t.slice(0, at).trim(), size, max, most);
    if (lines) return { size, lines };
  }
  for (let words = s.split(/\s+/); words.length > 1; words.pop()) {
    if (/^(a|an|and|are|at|by|for|from|in|is|of|on|or|that|the|to|where|which|with|you|your)$/i.test(words.at(-1))) continue;
    const lines = wrap(words.join(' ').replace(/[,.;:]$/, '') + '…', size, max, most);
    if (lines) return { size, lines };
  }
  return { size, lines: [] };
}
const date = t => new Date(t).toLocaleDateString('en-US', { month: 'short', ...(Date.now() - t > 300 * DAY ? { year: 'numeric' } : { day: 'numeric' }), timeZone: 'Europe/Istanbul' });

// ---------- where everything stands ----------
// Everything is measured for the left side; the right side is its mirror image and stands a little lower.
const PC = { phone: [[168, 250], [76, 116]], window: [[340, 178], [172, 96]], near: 382, star: 403, top: 40, drop: 44, gap: 16, foot: 22, zoom: 1, big: { name: 37, least: 22, text: 15, step: 19, first: 26 }, small: { name: 22, least: 15.5, text: 13.5, step: 16, first: 19 }, meta: 12.5 };
const PHONE = { phone: [[196, 262], [150, 214]], window: [[336, 188], [336, 188]], near: 364, star: 400, top: 40, drop: 66, gap: 34, foot: 40, zoom: 1.75, big: { name: 46, least: 30, text: 27, step: 31, first: 39 }, small: { name: 42, least: 30, text: 27, step: 31, first: 38 }, meta: 26 };
const form = p => !p.picture ? 'light' : p.picture.h > p.picture.w * 1.2 ? 'phone' : 'window';

// one project: its picture, its star, its words, all measured from the top of the row
function place(p, right, big, D, floor) {
  const side = x => right ? W - x : x, [w, h] = D[form(p)]?.[big ? 0 : 1] ?? [0, 0], under = D === PHONE || (big && form(p) === 'window'), T = big ? D.big : D.small, drop = right ? D.drop : 0;
  const art = w && { w, h, x: right ? W - 40 - w : 40, y: under ? floor + drop - h : big ? D.top : D.top - 30 + drop };
  const near = side(D.near), max = D.near - (under || !w ? 40 : 54 + w), at = l => right ? near : near - l, words = [];
  const t = title(p.name, T.name, T.least, max), b = p.text ? brief(p.text, T.text, max, under && D === PC ? 1 : 2) : { lines: [] };
  const under1 = (t.lines.length - 1) * t.size, tall = under1 + (b.lines.length ? T.first + (b.lines.length - 1) * T.step : 0) + D.meta + 7 * D.zoom;
  // next to a small picture the words stand around its middle
  let y = under && w ? art.y + h + (D === PC ? 40 : 52) - under1 * .3 : w && !big ? art.y + h / 2 - tall / 2 + t.size * .36 : big ? D.top + 90 + (right ? 72 : 0) - under1 * .5 : D.top + (D === PC ? -8 : 14) + drop;
  const star = [side(D.star), y - t.size * .31];
  t.lines.forEach((s, i) => words.push({ s, x: at(Math.min(width(s, t.size), max)), y: y + i * t.size, size: t.size, ink: 'ink', max }));
  y += under1;
  b.lines.forEach((s, i) => words.push({ s, x: at(width(s, b.size)), y: y + T.first + i * T.step, size: b.size, ink: 'soft', max }));
  y += (b.lines.length ? T.first + (b.lines.length - 1) * T.step : 0) + D.meta + 7 * D.zoom;
  // open or locked, language, the last day I worked on it
  const k = D.meta / 12.5, pad = p.link || p.locked ? 14 * k : 0, s = [p.tool, date(p.last)].filter(Boolean).join(' · '), x = at(Math.min(width(s, D.meta, true), max - pad) + pad);
  words.push({ s, x: x + pad, y, size: D.meta, ink: 'line', italic: true, max: max - pad });
  return { p, art, star, words, sign: pad && { x, y: y - 10 * k, k, open: !!p.link }, end: Math.max(y, art ? art.y + h : 0) };
}
function arrange(projects, D) {
  const items = [], list = [...projects]; let y = 0;
  if (form(list[0]) === 'window' && list[1] && form(list[1]) !== 'window') list.unshift(...list.splice(1, 1)); // the big window looks best on the right
  for (let i = 0; i < list.length; i += 2) {
    const row = list.slice(i, i + 2), big = !i && row.some(p => p.picture), tall = (p, right) => p?.picture ? D[form(p)][big ? 0 : 1][1] - (right ? D.drop : 0) : 0;
    // on a computer a big window stands lower only if there is another one next to it
    const pair = D === PC && big && row.every(p => form(p) === 'window'), floor = D === PHONE ? D.top + Math.max(tall(row[0]), tall(row[1], true)) : D.top + 178 - (pair ? 0 : D.drop);
    const both = row.map((p, k) => place(p, k > 0, big, D, D === PC && big && !k ? D.top + 178 : floor)), h = Math.max(...both.map(q => q.end)) + (i + 2 < list.length ? D.gap : D.foot);
    both.forEach((q, k) => items.push({ ...q, x: k * W / 2, y, w: row.length > 1 ? W / 2 : W, h, star: [q.star[0], q.star[1] + y] }));
    y += h;
  }
  return { items, H: y };
}

// ---------- the pieces ----------
const say = ({ s, x, y, size, ink, italic, max }, c) => // textLength keeps a text exactly this long, also on computers that do not have the typeface
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" textLength="${n(Math.min(width(s, size, italic), max))}" lengthAdjust="spacingAndGlyphs" fill="${c[ink]}"${italic ? ' font-style="italic"' : ''}>${esc(s)}</text>`;
const sign = ({ x, y, k, open }, c) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">` + (open
  ? `<path d="M1 10L8.4 2.6M3.2 2.6h5.2v5.2" fill="none" stroke="${c.line}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`
  : `<path d="M2.6 5V3.4a2.4 2.4 0 0 1 4.8 0V5" fill="none" stroke="${c.line}" stroke-width="1.1"/><rect x="1.2" y="5" width="7.6" height="5.8" rx="1.3" fill="${c.line}"/>`) + '</g>';

const RAY = [16, 11, 7.5]; // this week, this month, earlier; seen from the last day I worked
function star([x, y], age, c, zoom, wait) {
  const R = RAY[age] * zoom, ink = [c.fresh, c.star, c.line][age], rays = (r, w, turn) => [0, 90, 180, 270].map(a => { const t = rad(a + turn), u = t + Math.PI / 2; return `M${n(r * Math.cos(t))} ${n(r * Math.sin(t))}L${n(w * Math.cos(u))} ${n(w * Math.sin(u))} ${n(-w * Math.cos(u))} ${n(-w * Math.sin(u))}Z`; }).join('');
  return `<g transform="translate(${n(x)} ${n(y)})"><g class="star" style="animation-delay:${n(wait)}s">${age ? '' : `<circle class="ring" r="${n(R)}" fill="none" stroke="${c.fresh}" stroke-width="${n(.9 * zoom)}"/>`}<circle class="glow" r="${n(R * (age ? 1.9 : 2.3))}" fill="url(#${age ? 'w' : 'g'})"/><path d="${rays(R, R * .13, 0)}${rays(R * .52, R * .11, 45)}" fill="${ink}"/><circle r="${n(R * .2)}" fill="${ink}"/></g></g>`;
}
function screen(p, { x, y, w, h }, c, zoom, night) {
  const edge = (h, r) => `<rect x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" rx="${n(r)}"`, line = `fill="none" stroke="${c.line}" stroke-opacity=".8" stroke-width="${zoom > 1 ? 2 : 1}"/>`;
  if (form(p) === 'phone') { // it fades out below, there is more of it
    const r = w * .15;
    return `<defs><linearGradient id="f" x1="0" x2="0" y1="${n(y)}" y2="${n(y + h)}" gradientUnits="userSpaceOnUse"><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="${n(x - 2)}" y="${n(y - 2)}" width="${w + 4}" height="${h + 2}"><rect x="${n(x - 2)}" y="${n(y - 2)}" width="${w + 4}" height="${h + 60}" fill="url(#f)"/></mask><clipPath id="e">${edge(h + 60, r)}/></clipPath></defs>`
      + `<g class="show" mask="url(#m)"><g clip-path="url(#e)"><image href="${p.picture.data}" x="${n(x)}" y="${n(y)}" width="${w}" height="${n(w * p.picture.h / p.picture.w)}"/></g>${edge(h + 60, r)} ${line}</g>`;
  }
  const r = 7 * Math.sqrt(zoom), b = Math.min(34, h * .18), u = x + w / 2, v = y + h / 2;
  return `<clipPath id="e">${edge(h, r)}/></clipPath><g class="show" clip-path="url(#e)"><image href="${p.picture.data}" x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMin slice"/>${night ? `${edge(h, r)} fill="#0b0f26" opacity=".1"/>` : ''}</g>${edge(h, r)} ${line}`
    + (/youtu\.?be/.test(p.link ?? '') ? `<circle cx="${n(u)}" cy="${n(v)}" r="${n(b)}" fill="#0b0f26" opacity=".82"/><path d="M${n(u - b * .3)} ${n(v - b * .46)}L${n(u + b * .5)} ${n(v)}L${n(u - b * .3)} ${n(v + b * .46)}Z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>` : '');
}

// movement rests after a minute and is off for people who switched motion off
const CSS = `text{font-family:${SERIF}}`
  + `@keyframes ln{from{stroke-dashoffset:1}}.line path{stroke-dasharray:1;animation:ln .4s ease-out both}@keyframes in{from{opacity:0;transform:scale(.2)}}.star{animation:in .5s ease-out both}@keyframes up{from{opacity:0}}.show{animation:up 1.2s .2s ease-out both}`
  + `@keyframes gl{50%{opacity:.55}}.glow{animation:gl 5s 3s steps(12) 11}@keyframes ring{0%{transform:scale(.3);opacity:.9}80%,100%{transform:scale(1.4);opacity:0}}.ring{animation:ring 4s 2s steps(48) 14 both}`
  + `@media(prefers-reduced-motion:reduce){*{animation:none!important}.ring{opacity:0}}`;

function map(projects, theme, D) {
  const c = THEMES[theme], { items, H } = arrange(projects, D), z = D.zoom, newest = Math.max(...items.map(q => q.p.last)), age = q => { const d = (newest - q.p.last) / DAY; return d < 8 ? 0 : d < 32 ? 1 : 2; };
  const line = items.slice(1).map((q, i) => { // from star to star, but not into them
    const [a, b] = [items[i], q], [ax, ay] = a.star, [bx, by] = b.star, l = Math.hypot(bx - ax, by - ay), from = (RAY[age(a)] + 4) * z, to = l - (RAY[age(b)] + 4) * z, on = t => `${n(ax + (bx - ax) * t / l)} ${n(ay + (by - ay) * t / l)}`;
    return to > from ? `<path pathLength="1" style="animation-delay:${n(.5 + i * .3)}s" d="M${on(from)}L${on(to)}"/>` : '';
  }).join('');
  let net = '';
  for (let r = 270; r < H + 660; r += 62) net += `<circle cx="423" cy="-230" r="${r}"/>`;
  for (let t = 8; t < 176; t += 8) net += `<path d="M${[240, H + 710].map(r => `${n(423 + r * Math.cos(rad(t)))} ${n(-230 + r * Math.sin(rad(t)))}`).join('L')}"/>`;
  const glow = (id, ink, o) => `<radialGradient id="${id}"><stop stop-color="${ink}" stop-opacity="${n(o)}"/><stop offset=".35" stop-color="${ink}" stop-opacity="${n(o * .32)}"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient>`;
  const defs = `<radialGradient id="s" cx="423" cy="-60" r="${n(H + 260)}" gradientUnits="userSpaceOnUse">${c.sky.map((s, i) => `<stop offset="${[0, .55, 1][i]}" stop-color="${s}"/>`).join('')}</radialGradient>${glow('g', c.fresh, c.halo)}${glow('w', c.star, c.halo * .8)}<clipPath id="c"><rect width="${W}" height="${n(H)}" rx="${14 * z}"/></clipPath>`;
  const sky = `<rect width="${W}" height="${n(H)}" fill="url(#s)"/><g fill="none" stroke="${c.line}" stroke-width="${.6 * z}" opacity="${c.net}">${net}</g><g class="line" fill="none" stroke="${c.line}" stroke-width="${z}" stroke-opacity=".7">${line}</g>` + items.map((q, i) => star(q.star, age(q), c, z, .3 + i * .3)).join('');
  const m = 9 * Math.sqrt(z), frame = `<rect x="${n(m)}" y="${n(m)}" width="${n(W - 2 * m)}" height="${n(H - 2 * m)}" rx="${8 * z}" fill="none" stroke="${c.line}" stroke-width="${n(.7 * z)}" opacity=".55"/>`;
  return items.map(q => ({ ...q, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(q.x)} ${n(q.y)} ${n(q.w)} ${n(q.h)}" width="${n(q.w)}" height="${n(q.h)}"><style>${CSS}</style><defs>${defs}</defs><g clip-path="url(#c)">${sky}<g transform="translate(0 ${n(q.y)})">${q.art ? screen(q.p, q.art, c, z, theme === 'night') : ''}${q.words.map(t => say(t, c)).join('')}${q.sign ? sign(q.sign, c) : ''}</g>${frame}</g></svg>` }));
}

export function draw(projects) {
  const files = {}, views = { night: map(projects, 'night', PC), day: map(projects, 'day', PC), phone: map(projects, 'night', PHONE) };
  for (const [name, view] of Object.entries(views)) view.forEach((q, i) => { files[`${i + 1}-${name}.svg`] = q.svg; });
  const html = '<p>' + views.night.map(({ p, w }, i) => {
    const alt = esc([p.name + (p.text ? ', ' + p.text : ''), p.locked ? 'private' : ''].filter(Boolean).join('. ').replace(/\s+/g, ' '));
    const picture = `<picture><source media="(max-width: 767px)" srcset="assets/${i + 1}-phone.svg"><source media="(prefers-color-scheme: light)" srcset="assets/${i + 1}-day.svg"><img src="assets/${i + 1}-night.svg" width="${n(w / W * 100)}%" align="top" alt="${alt}"></picture>`;
    return p.link ? `<a href="${esc(p.link)}">${picture}</a>` : picture;
  }).join('') + '</p>';
  return { files, html };
}
