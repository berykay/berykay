// Every project is only its name, and the name does what the project does.
// All names have the same size; they take turns, so one or two of them move at any time.
import { readFileSync } from 'node:fs';
const near = f => new URL(f, import.meta.url), WIDTHS = JSON.parse(readFileSync(near('letters.json'), 'utf8')); // thousandths of the font size
const TYPE = readFileSync(near('instrument-sans.woff2')).toString('base64'); // Instrument Sans, SIL Open Font License
const FONT = `Instrument,-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif`;
const W = 423, H = 252, X = 14, Y = 112, SIZE = 76, ROOM = W - X - 12, TURN = 2.3;
const THEMES = { night: { ink: '#f0f6fc', text: '#9198a1', soft: '#7d8590', line: '#3d444d', back: '#0d1117' }, day: { ink: '#1f2328', text: '#59636e', soft: '#818b98', line: '#c8d1da', back: '#ffffff' } };
const MARK = '#ffd21f', DARK = '#1f2328';
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), n = x => +x.toFixed(2);
const wide = (s, size, weight = 700, track = 0) => [...s].reduce((sum, c) => sum + (WIDTHS[weight][c] ?? 1000) / 1000 * size + track, 0);
function letters(s, x, y, size = SIZE, weight = 700, track = -.03 * size) { return [...s].map(c => { const l = { c, x, y, w: wide(c, size, weight) }; x += l.w + track; return l; }); }
const glyph = (l, size = SIZE, more = '') => `<text x="${n(l.x)}" y="${n(l.y)}" font-size="${n(size)}" font-weight="700"${more}>${esc(l.c)}</text>`;
const small = (s, x, y, fill, more = '') => `<text x="${n(x)}" y="${n(y)}" font-size="13" font-weight="500" fill="${fill}"${more}>${esc(s)}</text>`;
const OUT = 'cubic-bezier(.2,.8,.2,1)', INOUT = 'cubic-bezier(.7,0,.2,1)', STEP = 'step-end';

// A stage collects the motion of one name. Steps are [seconds since its turn began, css, easing to the next step].
function stage(start, cycle) {
  const css = []; let k = 0;
  return { css, move(steps, more = '') { const id = 'm' + k++;
    const all = [...steps]; if (all[0][0] > 0) all.unshift([0, all[0][1]]);
    css.push(`.${id}{${more}animation:${id} ${n(cycle)}s linear ${n(start)}s infinite both}@keyframes ${id}{${all.map(([t, to, ease], i) => `${n(t / cycle * 100)}%${i === all.length - 1 ? ',100%' : ''}{${to}${ease ? `;animation-timing-function:${ease}` : ''}}`).join('')}}`);
    return id; } };
}
const at = (x = 0, y = 0, more = '') => `transform:translate(${n(x)}px,${n(y)}px)${more}`;

const ACTS = {
  // The gate reads the plate, slides open and lets the car through.
  janus(s, t) {
    const l = letters('Janus', X, Y), u = l[3].x, w = 152;
    const gate = s.move([[1.3, at(), INOUT], [1.95, at(w + 22), 'linear'], [2.9, at(w + 22), INOUT], [3.5, at()]]);
    const car = s.move([[1.7, at(), INOUT], [2.75, at(0, -124), STEP], [2.8, at(-330, 0), 'linear'], [3.5, at(-330, 0), OUT], [4.3, at()]]);
    const scan = s.move([[.2, at() + ';opacity:0', STEP], [.21, at() + ';opacity:.85', 'cubic-bezier(.5,0,.5,1)'], [1.1, at(w - 6) + ';opacity:.85', STEP], [1.11, at() + ';opacity:0']]);
    return `<clipPath id="road"><rect y="50" width="${W}" height="120"/></clipPath><g fill="${t.ink}">${l.slice(0, 3).map(a => glyph(a)).join('')}<g class="${gate}">${l.slice(3).map(a => glyph(a)).join('')}</g></g>
<g clip-path="url(#road)"><g class="${car}"><rect x="${n(u + 9)}" y="130" width="${w}" height="34" rx="5" fill="${MARK}"/><rect x="${n(u + 12)}" y="133" width="${w - 6}" height="28" rx="3" fill="none" stroke="${DARK}" stroke-width="1.5"/><text x="${n(u + 9 + w / 2)}" y="154.500" text-anchor="middle" font-size="21" font-weight="700" fill="${DARK}">16 ABC 123</text><rect class="${scan}" opacity="0" x="${n(u + 9)}" y="127" width="6" height="40" rx="3" fill="#fff" stroke="${DARK}"/></g></g>`;
  },
  // The o leaves the name, runs over the mail like a lens and marks the subscriptions.
  juno(s, t) {
    const l = letters('Juno', X, Y), o = l[3], x = 212, first = 52, gap = 19.5, cx = o.x + o.w / 2, cy = Y - 21;
    const mail = [['Your parcel is on its way'], ['Cinema Club, $15.99 a month', 1.0], ['Are we still on for Friday?'], ['Cloud Storage, $2.99 a month', 2.3], ['Photos from the weekend']];
    const y = i => first + i * gap, ends = mail.map(([m]) => x + wide(m, 13, 500)), to = (a, i) => at(a - cx, y(i) - 4.500 - cy);
    const ring = s.move([[.25, at(), INOUT], [.95, to(x, 1), 'linear'], [1.75, to(ends[1], 1), INOUT], [2.25, to(x, 3), 'linear'], [3.05, to(ends[3], 3), INOUT], [3.9, at()]]);
    return `${mail.map(([m, when], i) => { if (!when) return small(m, x, y(i), t.soft);
      const bar = s.move([[0, 'transform:scaleX(1)', 'ease-in'], [.25, 'transform:scaleX(0)', 'linear'], [when, 'transform:scaleX(0)', 'linear'], [when + .8, 'transform:scaleX(1)']]), ink = s.move([[.05, `fill:${DARK}`], [.2, `fill:${t.soft}`], [when + .2, `fill:${t.soft}`], [when + .5, `fill:${DARK}`]]);
      return `<g transform="translate(${x - 5} ${y(i) - 13})"><rect class="${bar}" width="${n(ends[i] - x + 10)}" height="18" rx="3" fill="${MARK}"/></g>${small(m, x, y(i), DARK, ` class="${ink}"`)}`; }).join('')}
<g fill="${t.ink}">${l.slice(0, 3).map(a => glyph(a)).join('')}<g class="${ring}">${glyph(o)}</g></g>`;
  },
  // One agent starts the name, another one knows how it goes on.
  astris(s, t) {
    const l = letters('Astris', X, Y), end = l[5].x + l[5].w + 3, stop = i => i ? l[i - 1].x + l[i - 1].w + 1 : X;
    const typed = [1.3, 1.52, 1.74, 3.05, 3.27, 3.49], shown = l.map((a, i) => glyph(a, SIZE, ` class="${s.move([[.3 + (5 - i) * .08, 'opacity:1', STEP], [.31 + (5 - i) * .08, 'opacity:0', STEP], [typed[i], 'opacity:1']])}"`)).join('');
    const flag = (name, cls) => `<g class="${cls}"><rect x="0" y="50" width="3.500" height="74" rx="1.700" fill="${MARK}"/><rect x="0" y="30" width="${n(wide(name, 13, 500) + 14)}" height="21" rx="4" fill="${MARK}"/><text x="7" y="45" font-size="13" font-weight="500" fill="${DARK}">${name}</text></g>`;
    const one = s.move([[1.0, at(stop(0)) + ';opacity:0', STEP], [1.01, at(stop(0)) + ';opacity:1', STEP], [1.3, at(stop(1)) + ';opacity:1', STEP], [1.52, at(stop(2)) + ';opacity:1', STEP], [1.74, at(stop(3)) + ';opacity:1', STEP], [2.4, at(stop(3)) + ';opacity:0']]);
    const two = s.move([[0, at(end) + ';opacity:1', STEP], ...[5, 4, 3, 2, 1, 0].map((k, i) => [.31 + i * .08, at(stop(k)) + ';opacity:1', STEP]), [.95, at(stop(0)) + ';opacity:0', STEP], [2.7, at(stop(3)) + ';opacity:1', STEP], [3.05, at(stop(4)) + ';opacity:1', STEP], [3.27, at(stop(5)) + ';opacity:1', STEP], [3.49, at(end) + ';opacity:1']]);
    return `<g fill="${t.ink}">${shown}</g>${flag('Claude', one + ' off')}<g class="rest">${flag('Codex', two)}</g>`;
  },
  // The letters are candidates: they come in unsorted, get their score and line up.
  ecsp(s, t) {
    const slot = i => X + i * 73, score = [92, 81, 64, 47], from = [2, 3, 0, 1], bar = 54;
    return `<g fill="${t.ink}">` + letters('ECSP', 0, Y).map((l, i) => { const away = (from[i] - i) * 73, hop = i < 2 ? -30 : 26, when = 2.2 + i * .1;
      const go = s.move([[.2, at(), INOUT], [.8, at(away), 'linear'], [when, at(away), 'cubic-bezier(.5,0,.8,.6)'], [when + .35, at(away / 2, hop), 'cubic-bezier(.2,.4,.4,1)'], [when + .7, at()]]);
      const fill = s.move([[.2, 'transform:scaleX(1)', 'ease-in'], [.6, 'transform:scaleX(0)', 'linear'], [1.0 + from[i] * .15, 'transform:scaleX(0)', OUT], [1.7 + from[i] * .15, 'transform:scaleX(1)']]);
      const say = s.move([[.2, 'opacity:1'], [.5, 'opacity:0'], [1.3 + from[i] * .15, 'opacity:0'], [1.6 + from[i] * .15, 'opacity:1']]), x = slot(i);
      return `<g class="${go}">${glyph({ ...l, x })}<rect x="${x + 2}" y="126" width="${bar}" height="5" rx="2.500" fill="${t.line}"/><g transform="translate(${x + 2} 126)"><rect class="${fill}" width="${n(bar * score[i] / 100)}" height="5" rx="2.500" fill="${MARK}"/></g>${small(score[i], x + 2, 150, t.soft, ` class="${say}"`)}</g>`; }).join('') + '</g>' +
      ['Knows Java', 'Led a team', 'Knows SQL'].map((why, i) => `<g class="${s.move([[.2, 'opacity:1'], [.4, 'opacity:0'], [3.1 + i * .22, 'opacity:0'], [3.25 + i * .22, 'opacity:1']])}"><path d="M${slot(4) + 1} ${70 + i * 20.5}l3.500 3.500l6.500 -7.500" fill="none" stroke="${t.ink}" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>${small(why, slot(4) + 17, 75 + i * 20.5, t.soft)}</g>`).join('');
  },
  // The letters are found in a report and put into the form.
  greendeks(s, t) {
    const report = ['Glass and paper are sorted. The new roof', 'made 40 MWh of power. Trucks run on biogas.'].map((r, i) => letters(r, X, 34 + i * 20, 15, 500, 0)), all = report.flat(), big = letters('Greendeks', X, Y + 12); let k = -1;
    const found = big.map(b => { do k++; while (all[k].c.toLowerCase() !== b.c.toLowerCase()); return all[k]; });
    const marks = found.map((f, i) => `<rect class="${s.move([[.1, 'opacity:1'], [.3, 'opacity:0'], [.7 + i * .24, 'opacity:0'], [.8 + i * .24, 'opacity:1']])}" x="${n(f.x - 1)}" y="${f.y - 13}" width="${n(f.w + 2)}" height="17" rx="2.500" fill="${MARK}"/>`).join('');
    const text = report.map(r => `<text y="${r[0].y}" x="${r.map(c => n(c.x)).join(' ')}" font-size="15" font-weight="500" fill="${t.soft}">${esc(r.map(c => c.c).join(''))}</text>`).join('') + found.map((f, i) => `<text class="${s.move([[.1, 'opacity:1'], [.3, 'opacity:0'], [.7 + i * .24, 'opacity:0'], [.8 + i * .24, 'opacity:1']])}" x="${n(f.x)}" y="${f.y}" font-size="15" font-weight="500" fill="${DARK}">${f.c}</text>`).join('');
    const word = big.map((b, i) => { const f = found[i], small = `transform:translate(${n(f.x)}px,${n(f.y)}px) scale(.18)`, home = `transform:translate(${n(b.x)}px,${b.y}px) scale(1)`, go = .8 + i * .24;
      return `<g transform="translate(${n(b.x)} ${b.y})" class="${s.move([[.1, home + ';opacity:1'], [.35, home + ';opacity:0', STEP], [.4, small + ';opacity:0', STEP], [go, small + ';opacity:1', INOUT], [go + .55, home + ';opacity:1']])}">${glyph({ ...b, x: 0, y: 0 })}</g>`; }).join('');
    const ends = [X - 1, ...big.map(b => b.x + b.w - .5)];
    return `${marks}${text}<path d="M${X - 1} ${Y + 24}H${n(ends[9])}${ends.map(x => `M${n(x)} ${Y + 24}v-9`).join('')}" fill="none" stroke="${t.line}" stroke-width="2"/><g fill="${t.ink}">${word}</g>`;
  },
  // A page you can play with: the pointer runs through the letters and they give way.
  website(s, t) {
    const rows = [letters('berykay', X, 66), letters('.github.io', X, 144)], home = [392, 128], path = [[0, ...home], [.35, 372, 118], [1.35, 6, 122], [1.75, 4, 52], [2.65, 330, 46], [3.3, ...home]];
    const push = (l, i, row) => { const c = l.x + l.w / 2, when = row ? .35 + (372 - c) / 366 : 1.75 + (c - 4) / 326 * .9, d = row ? -1 : 1, up = i % 2 ? 1 : -.7, a = k => `transform:translate(${n(d * 20 * k)}px,${n(up * 17 * k)}px) rotate(${n(d * up * 24 * k)}deg)`;
      return s.move([[Math.max(0, when - .1), a(0), 'ease-out'], [when + .1, a(1), INOUT], [when + .42, a(-.28), INOUT], [when + .7, a(.1), INOUT], [when + .95, a(0)]]); };
    const hand = s.move(path.map(([when, x, y], i) => [when, at(x - home[0], y - home[1]), i === 1 || i === 3 ? 'linear' : INOUT]));
    return `<g fill="${t.ink}">${rows.map((r, j) => r.map((l, i) => `<g transform="translate(${n(l.x + l.w / 2)} ${l.y - 24})"><g class="${push(l, i, j)}">${glyph({ ...l, x: -l.w / 2, y: 24 })}</g></g>`).join('')).join('')}</g><g class="${hand}"><path d="M${home[0]} ${home[1]}v26l6.500 -6l4.500 10l5 -2.200l-4.500 -9.800h9z" fill="${MARK}" stroke="${t.back}" stroke-width="2" stroke-linejoin="round"/></g>`;
  },
};
// Any other project: a marker runs over its name.
function plain(s, t, name) {
  const width = r => wide(r, 1, 700, -.03), parts = name.split(/(?<=[ .\-_/])/); let lines = [name];
  if (width(name) * SIZE > ROOM) for (let k = 1; k < parts.length; k++) { const two = [parts.slice(0, k).join('').trim(), parts.slice(k).join('')]; if (Math.max(...two.map(width)) < Math.max(...lines.map(width))) lines = two; }
  const size = Math.min(SIZE, ...lines.map(r => ROOM / width(r))), ys = lines.length > 1 ? [138 - size, 138] : [Y];
  return lines.map((r, i) => { const w = wide(r, size, 700, -.03 * size), g = s.move([[.2 + i * .6, 'transform:scaleX(0)', INOUT], [1.1 + i * .6, 'transform:scaleX(1)', 'linear'], [3 + i * .2, 'transform:scaleX(1)', INOUT], [3.7 + i * .2, 'transform:scaleX(0)']]);
    return `<g transform="translate(${X} ${n(ys[i] + size * .1)})"><rect class="${g}" width="${n(w)}" height="${n(size * .1)}" rx="3" fill="${MARK}"/></g><g fill="${t.ink}">${letters(r, X, ys[i], size).map(l => glyph(l, size)).join('')}</g>`; }).join('');
}

function cut(s, max) { if (wide(s, 16, 500) <= max) return s; const words = s.split(' '); while (words.length > 1 && wide(words.join(' ') + '…', 16, 500) > max) words.pop(); s = words.join(' ').replace(/[\s,;:.–-]+$/, ''); while (wide(s + '…', 16, 500) > max) s = s.slice(0, -1); return s + '…'; }
function tile(p, i, count, theme) {
  const t = THEMES[theme], s = stage(.7 + i * TURN, Math.max(4, count) * TURN), act = ACTS[p.key] ? ACTS[p.key](s, t) : plain(s, t, p.name), info = [p.tool, p.note, p.link || p.note === '' ? '' : 'Private'].filter(Boolean).join('  ·  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 -14 ${W} ${H}" font-family="${FONT}">
<style>@font-face{font-family:Instrument;font-weight:400 700;src:url(data:font/woff2;base64,${TYPE})}text{white-space:pre}${s.css.join('')}@media(prefers-reduced-motion:reduce){*{animation:none!important}.off{display:none}.rest>g{transform:translate(${n(wide('Astris', SIZE, 700, -.03 * SIZE) + X + 5)}px,0)}}</style>
${act}
<text x="${X}" y="190" font-size="16" font-weight="500" fill="${t.ink}">${esc(cut(p.text ?? '', ROOM))}</text>
<text x="${X}" y="212" font-size="14" fill="${t.text}">${esc(info)}${p.link ? `<tspan dx="5" fill="${t.ink}">↗</tspan>` : ''}</text>
</svg>
`;
}

export function draw(projects) {
  const files = {}, html = '<p>' + projects.map((p, i) => {
    for (const theme of Object.keys(THEMES)) files[`${p.key}-${theme}.svg`] = tile(p, i, projects.length, theme);
    const of = end => `profile/cards/${encodeURIComponent(p.key)}-${end}.svg`, about = [p.tool, p.note?.toLowerCase(), p.link || p.note === '' ? '' : 'private'].filter(Boolean).join(', ');
    const alt = esc(`${p.name}: ${p.text || 'a project of mine'}${about && ` (${about})`}`);
    const picture = `<picture><source media="(max-width: 767px) and (prefers-color-scheme: light)" width="100%" srcset="${of('day')}"><source media="(max-width: 767px)" width="100%" srcset="${of('night')}"><source media="(prefers-color-scheme: light)" srcset="${of('day')}"><img src="${of('night')}" width="50%" align="top" alt="${alt}"></picture>`;
    return p.link ? `<a href="${esc(p.link)}">${picture}</a>` : picture;
  }).join('') + '</p>'; // no space between the tiles, or two of them would not fit in one line
  return { files, html };
}
