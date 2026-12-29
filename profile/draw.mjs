// Every project is only its name, and the name does what the project does.
// All names have the same size; they take turns, so one or two of them move at any time.
import { readFileSync } from 'node:fs';
const near = f => new URL(f, import.meta.url), WIDTHS = JSON.parse(readFileSync(near('letters.json'), 'utf8')); // thousandths of the font size
const TYPE = readFileSync(near('instrument-sans.woff2')).toString('base64'); // Instrument Sans, SIL Open Font License
const FONT = `Instrument,-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif`;
const W = 423, H = 252, X = 14, Y = 112, SIZE = 76, ROOM = W - X - 12, TURN = 2.3;
const THEMES = { night: { ink: '#f0f6fc', text: '#9198a1', soft: '#7d8590', line: '#3d444d', back: '#0d1117', fold: '#21262d', page: '#f0f6fc' }, day: { ink: '#1f2328', text: '#59636e', soft: '#818b98', line: '#c8d1da', back: '#ffffff', fold: '#eaeef2', page: '#ffffff' } };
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
  // The name is the arm of the barrier: it reads the plate, swings up in one piece and lets the car drive under it.
  janus(s, t) {
    const l = letters('Janus', X, Y), w = 152, mid = 150, road = 147, turn = a => `transform:rotate(${a}deg)`, car = (x, y, k, more = '') => `transform:translate(${x}px,${y}px) scale(${k})${more}`;
    const arm = s.move([[1.3, turn(0), 'cubic-bezier(.5,0,.2,1)'], [1.95, turn(-24), 'linear'], [2.95, turn(-24), 'cubic-bezier(.6,0,.4,1)'], [3.5, turn(0), OUT], [3.62, turn(-1.6), 'ease-in'], [3.75, turn(0)]]);
    const drive = s.move([[1.75, car(0, 0, 1, ';opacity:1'), 'cubic-bezier(.5,0,.6,1)'], [2.6, car(14, -50, .4, ';opacity:1'), 'linear'], [2.85, car(16, -56, .32, ';opacity:0'), STEP], [2.9, car(-330, 0, 1, ';opacity:1'), 'linear'], [3.6, car(-330, 0, 1, ';opacity:1'), OUT], [4.4, car(0, 0, 1, ';opacity:1')]]);
    const scan = s.move([[.2, at() + ';opacity:0', STEP], [.21, at() + ';opacity:.85', 'cubic-bezier(.5,0,.5,1)'], [1.1, at(w - 6) + ';opacity:.85', STEP], [1.11, at() + ';opacity:0']]);
    return `<g transform="translate(${mid} ${road})"><g class="${drive}"><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="5" fill="${MARK}"/><rect x="${3 - w / 2}" y="-14" width="${w - 6}" height="28" rx="3" fill="none" stroke="${DARK}" stroke-width="1.5"/><text y="7.500" text-anchor="middle" font-size="21" font-weight="700" fill="${DARK}">16 ABC 123</text><rect class="${scan}" opacity="0" x="${-w / 2}" y="-20" width="6" height="40" rx="3" fill="#fff" stroke="${DARK}"/></g></g>
<g transform="translate(${X} ${Y})"><g class="${arm}" fill="${t.ink}">${l.map(a => glyph({ ...a, x: a.x - X, y: 0 })).join('')}</g></g>`;
  },
  // The dot of the i opens the envelope, goes down the mail in it and marks the subscriptions.
  irida(s, t) {
    const l = letters('Irida', X, Y), i = l[2], cx = i.x + i.w / 2, cy = Y - 51.5, split = Y - 43;
    const L = 218, R = 404, M = (L + R) / 2, top = 78, end = 160, tip = 122, x = L + 33, first = 25, gap = 20, inside = 76;
    const mail = [['Cinema Club, $15.99', 2.0], ['See you on Friday?'], ['Cloud Storage, $2.99', 2.85]];
    const y = k => first + k * gap, ends = mail.map(([m]) => x + wide(m, 13, 500)), out = L + 19, dotAt = (py, k = .62) => `transform:translate(0px,${n(py - cy)}px) scale(${k});fill:${MARK}`, row = k => dotAt(y(k) - 4.500), over = dotAt(cy - 20, .8), home = `transform:translate(0px,0px) scale(1);fill:${t.ink}`;
    const page = s.move([[.15, at(), 'cubic-bezier(.5,0,.7,.4)'], [.5, at(0, inside), 'linear'], [1.4, at(0, inside), OUT], [1.9, at()]]);
    const behind = s.move([[.5, 'transform:scaleY(1)', 'ease-in'], [.62, 'transform:scaleY(0)', 'linear'], [1.33, 'transform:scaleY(0)', 'ease-out'], [1.45, 'transform:scaleY(1)']]);
    const front = s.move([[.62, 'transform:scaleY(0)', 'ease-out'], [.75, 'transform:scaleY(1)', 'linear'], [1.2, 'transform:scaleY(1)', 'ease-in'], [1.33, 'transform:scaleY(0)']]);
    const across = s.move([[.5, at(), INOUT], [1.0, at(M - cx), 'linear'], [1.2, at(M - cx), INOUT], [1.7, at(out - cx), 'linear'], [3.4, at(out - cx), INOUT], [3.95, at()]]); // over the letters, not through them
    const dot = s.move([[.35, home, OUT], [.6, over, 'cubic-bezier(.6,0,.8,.6)'], [1.0, dotAt(tip - 4, .9), 'linear'], [1.2, dotAt(tip - 4, .9), OUT], [1.7, row(0), 'linear'], [2.4, row(0), INOUT], [2.55, row(1), 'linear'], [2.7, row(1), INOUT], [2.85, row(2), 'linear'], [3.3, row(2), INOUT], [3.65, over, 'linear'], [3.9, over, 'ease-in'], [4.1, home]]);
    const flap = `M${-(R - L) / 2} 0L0 `, edge = `stroke="${t.soft}" stroke-width="1.500" stroke-linejoin="round"`;
    const lines = mail.map(([m, when], k) => `${when ? `<g transform="translate(${x - 5} ${y(k) - 13})"><rect class="${s.move([[.5, 'transform:scaleX(1)', STEP], [.51, 'transform:scaleX(0)', 'linear'], [when, 'transform:scaleX(0)', OUT], [when + .4, 'transform:scaleX(1)']])}" width="${n(ends[k] - x + 10)}" height="18" rx="3" fill="${MARK}"/></g>` : ''}${small(m, x, y(k), DARK)}`).join('');
    return `<clipPath id="stem"><rect y="${n(split)}" width="${W}" height="80"/></clipPath><clipPath id="point"><rect y="0" width="${W}" height="${n(split)}"/></clipPath><clipPath id="inside"><rect y="-14" width="${W}" height="${end + 11}"/></clipPath>
<g ${edge}><g transform="translate(${M} ${top})"><path class="${behind}" d="${flap}${top - tip}L${(R - L) / 2} 0z" fill="${t.fold}"/></g><path d="M${L} ${top}H${R}V${end - 4}H${L}z" fill="${t.fold}"/></g>
<g clip-path="url(#inside)"><g class="${page}"><rect x="${L + 8}" y="4" width="${R - L - 16}" height="130" rx="3" fill="${t.page}" ${edge}/>${lines}</g></g>
<g ${edge} fill="${t.fold}"><path d="M${L} ${top}L${M} ${tip - 10}L${R} ${top}V${end - 5}a5 5 0 0 1 -5 5H${L + 5}a5 5 0 0 1 -5 -5z"/><g transform="translate(${M} ${top})"><path class="${front}" transform="scale(1 0)" d="${flap}${tip - top}L${(R - L) / 2} 0z"/></g></g>
<g fill="${t.ink}">${l.filter(a => a !== i).map(a => glyph(a)).join('')}<g clip-path="url(#stem)">${glyph(i)}</g></g><g transform="translate(${n(cx)} ${n(cy)})"><g class="${across}"><g class="${dot}" fill="${t.ink}"><g transform="translate(${n(-cx)} ${n(-cy)})"><g clip-path="url(#point)">${glyph(i)}</g></g></g></g></g>`;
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
  // The name is the building, and what it is mirrored in is digital: the twin does what the building does and knows how warm it is.
  ecotwin(s, t) {
    const base = 68, axis = 75, flat = .88, l = letters('EcoTwin', X, base, SIZE, 700, -.8), mid = i => l[i].x + l[i].w / 2, home = 2, first = .95, last = 2.85;
    const pass = l.map((_, i) => first + (mid(i) - mid(0)) / (mid(6) - mid(0)) * (last - first)), wave = (i, calm, high) => [[pass[i] - .24, calm, 'cubic-bezier(.3,0,.3,1)'], [pass[i], high, 'cubic-bezier(.5,0,.5,1)'], [pass[i] + .3, calm]];
    const hop = l.map((_, i) => s.move(wave(i, at(), at(0, -9)))), warm = l.map((_, i) => s.move(wave(i, `fill:${t.ink}`, `fill:${MARK}`)));
    const glow = l.map((_, i) => s.move(i === home ? [[.3, 'opacity:1'], [.5, 'opacity:0'], ...wave(i, 'opacity:0', 'opacity:1'), [3.6, 'opacity:0'], [3.85, 'opacity:1']] : wave(i, 'opacity:0', 'opacity:1')));
    const real = l.map((a, i) => `<g class="${hop[i]}">${glyph(a, SIZE, ` class="${warm[i]}" fill="${t.ink}"`)}</g>`).join('');
    const twin = l.map((a, i) => `<g class="${hop[i]}">${glyph(a, SIZE, ` fill="${t.text}"`)}${glyph(a, SIZE, ` class="${glow[i]}" opacity="${i === home ? 1 : 0}" fill="${MARK}"`)}</g>`).join('');
    const x = i => at(mid(i) - mid(home)), tag = s.move([[.3, x(home), INOUT], [.8, x(0), 'linear'], [first, x(0), 'linear'], [last, x(6), 'linear'], [3.1, x(6), INOUT], [3.8, x(home)]]);
    const heat = [[0, 22], [.6, 19], ...[20, 21, 22, 23, 24].map((c, i) => [pass[i + 1] - .12, c]), [3.3, 23], [3.5, 22]];
    const digits = [...new Set(heat.map(([, c]) => c))].map(c => { const steps = heat.map(([when, now]) => [when, `opacity:${now === c ? 1 : 0}`, STEP]).filter((q, k, all) => !k || q[1] !== all[k - 1][1]);
      return `<text class="${s.move(steps)}" opacity="${c === 22 ? 1 : 0}" x="${n(mid(home) + 1)}" y="160" text-anchor="middle" font-size="14" font-weight="700" fill="${DARK}">${c}°</text>`; }).join('');
    return `<defs><pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/></pattern><linearGradient id="fade" x2="0" y2="1"><stop offset=".1" stop-opacity="0"/><stop offset=".75" stop-opacity=".62"/></linearGradient><mask id="digital" maskUnits="userSpaceOnUse" x="0" y="${axis}" width="${W}" height="80"><rect y="${axis}" width="${W}" height="80" fill="url(#dots)"/><rect y="${axis}" width="${W}" height="80" fill="url(#fade)"/></mask></defs>
<g fill="${t.ink}">${real}</g><g mask="url(#digital)"><g transform="translate(0 ${n(axis * (1 + flat))}) scale(1 -${flat})">${twin}</g></g><g class="${tag}"><rect x="${n(mid(home) - 19)}" y="145" width="38" height="21" rx="4" fill="${MARK}"/>${digits}</g>`;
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
