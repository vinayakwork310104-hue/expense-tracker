// The cut gem, the necklace and the small charts. All plain SVG strings.
import { live, cost } from './calc.js';
import { CATS } from './categories.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n1 = n => n.toFixed(1), poly = (p, c, o = 1) => `<polygon points="${p.map(q => q.map(n1).join()).join(' ')}" fill="${c}" opacity="${(+o).toFixed(2)}"/>`;
const TAU = 2 * Math.PI, at = (x, y, r, a) => [x + r * Math.sin(a), y - r * Math.cos(a)];
export const pct = (a, b) => { const p = a / b * 100; return p > 0 && p < 1 ? 'under 1%' : Math.round(p) + '%'; };

/** `off` gems are asleep: dim, and tapping one adds an expense there. While any are asleep, the used ones glow. */
const mood = c => c.off ? ' off' : c.off === false ? ' on' : '';
const tap = c => c.plain ? '' : c.off ? c.still ? '' : `data-act="new" data-c="${esc(c.id)}"` : `data-act="cat" data-id="${esc(c.id)}"`;
/** Main gem: every colour is a category, sized by its share. */
export function gem(slices, tipOf, used) {
  const sum = slices.reduce((q, c) => q + (c.share || c.amount), 0);
  let a = 0, s = '', q; const p = (r, x) => at(200, 200, r, x);
  const facets = (from, w, color, k, tw) => {
    const n = Math.max(1, Math.round(w / .2)), st = w / n; q = '';
    for (let i = 0; i < n; i++) {
      const x = from + i * st, y = x + st, m = (x + y) / 2, l = .5 + .5 * Math.cos(m + .8);
      q += poly([p(182, x), p(187, m), p(182, y), p(120, y), p(120, x)], color, k) + poly([p(182, x), p(187, m), p(154, m)], '#fff', (.1 + l * .42) * k) + poly([p(187, m), p(182, y), p(154, m)], '#fff', (.05 + l * .2) * k)
        + poly([p(182, x), p(154, m), p(120, x)], '#000', .28 * (1 - l) * k) + poly([p(182, y), p(154, m), p(120, y)], '#000', (.12 + .3 * (1 - l)) * k) + poly([p(120, x), p(154, m), p(120, y)], '#fff', (.06 + l * .26) * k);
      if (tw && (i * 7 + Math.round(from * 10)) % 5 === 0) q += `<polygon class="tw" style="--d:${(m * 1.3).toFixed(1)}s" points="${[p(182, x), p(187, m), p(154, m)].map(z => z.map(n1).join()).join(' ')}" fill="#fff"/>`;
    }
    return q;
  };
  if (!(sum > 0)) s = facets(0, TAU, '#3b6f6a', .34);
  else for (const c of slices) { const w = (c.share || c.amount) / sum * TAU, g = slices.length > 1 ? Math.min(.018, w * .2) : 0; s += `<g class="slice${mood(c)}" ${tap(c)} data-t="${esc(tipOf(c))}">${facets(a + g, w - 2 * g, c.color, 1, !c.off)}</g>`; a += w; }
  const u = Math.min(1, Math.max(0, used || 0)), L = TAU * 195;
  const line = used == null ? '' : `<circle cx="200" cy="200" r="195" fill="none" stroke="#ffffff1f" stroke-width="3"/><circle cx="200" cy="200" r="195" fill="none" stroke="${used > 1 ? '#ff8fa6' : '#f6ecd9'}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${n1(L * u)} ${n1(L)}" transform="rotate(-90 200 200)"/>`;
  return `<svg viewBox="0 0 400 400" class="gem" role="img" aria-label="Spending by category">${line}${s}<circle cx="200" cy="200" r="112" fill="#071013" fill-opacity=".85" stroke="#ffffff30"/></svg>`;
}
const CUT = { groc: [8, .5], shop: [6, 0], eat: [4, 0], trav: [10, .5], bill: [3, 0], fun: [5, 0], home: [6, .5], health: [7, 0], house: [5, .5], quick: [4, .5], other: [9, 0], est: [12, .5] };
function stone(x, y, R, c) {
  const [n, o] = CUT[c.id] || [8, 0], p = (r, j) => at(x, y, r, (j + o) / n * TAU), A = r => Array.from({ length: n }, (_, j) => p(r, j)), mid = R * .76 * Math.cos(Math.PI / n) + R * .1; let s = '';
  for (let j = 0; j < n; j++) { const l = .5 + .5 * Math.cos((j + o + .5) / n * TAU + .8), u = .5 + .5 * Math.cos((j + o) / n * TAU + .8);
    s += poly([p(R, j), p(mid, j + .5), p(R, j + 1)], l > .5 ? '#fff' : '#000', Math.abs(l - .5) * .9) + poly([p(R, j), p(mid, j + .5), p(R * .5, j), p(mid, j - .5)], u > .5 ? '#fff' : '#000', Math.abs(u - .5) * .75); }
  return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(R * 1.3)}" fill="${c.color}" opacity=".2"/>${poly(A(R), c.color)}${s}${poly(A(R * .5), '#fff', .26)}<polygon points="${A(R).map(q => q.map(n1).join()).join(' ')}" fill="none" stroke="#e6c27a" stroke-width="${R > 14 ? 2 : 1}" stroke-linejoin="round"/>`;
}
const pearl = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="#efe4d0"/><circle cx="${n1(x - r * .3)}" cy="${n1(y - r * .3)}" r="${n1(r * .4)}" fill="#fff"/>`;
const bead = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="#0a2a21" stroke="#e6c27a" stroke-opacity=".55"/>`;
const arc = (w, y0, d, e) => t => { const a = Math.PI * (1 - t); return [w / 2 + (w / 2 - e) * Math.cos(a), y0 + d * Math.sin(a)]; };
const flat = q => Math.acos(1 - 2 * q) / Math.PI;
const chain = c => { const p = 'M' + Array.from({ length: 81 }, (_, i) => c(i / 80).map(n1).join(' ')).join('L'); return `<path d="${p}" fill="none" stroke="#7d5f28" stroke-width="2"/><path d="${p}" fill="none" stroke="#e6c27a" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 8"/>`; };
const link = (x, a, b) => b - a > 1 ? `<path d="M${n1(x)} ${n1(a)}V${n1(b)}" stroke="#e6c27a" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 6"/>` : '';

/** Month necklace. Beads on the chain are days, the big drops are categories. */
export function neckMonth(days, slices, sm, tip, fmt, catOf) {
  const w = sm ? 342 : 1180, c = arc(w, sm ? 14 : 18, sm ? 76 : 92, sm ? 14 : 40), dm = Math.max(1, ...days.map(d => d.total)), sz = k => k.size || k.amount, ks = [...slices].sort((a, b) => sz(a) - sz(b)).slice(sm ? -6 : -10);
  const left = [], right = []; ks.forEach((k, i) => (i % 2 ? right.unshift(k) : left.push(k))); const order = [...left, ...right];
  const n = order.length, m = Math.max(1, ...ks.map(sz)), M = Math.min(sm ? 30 : 68, w * .92 / Math.max(n, 1) * .47); let low = c(.5)[1] + 24;
  const drops = order.map((k, i) => { const q = (i + .5) / n * .9 + .05, [X, y0] = c(flat(q)), R = Math.max(sm ? 7 : 13, M * Math.sqrt(sz(k) / m)), y = y0 + (sm ? 26 : 36) + R; low = Math.max(low, y + R + (sm ? 10 : 54));
    return `<g class="hang${mood(k)}" style="--i:${i * 4};--o:${n1(X)}px ${n1(y0)}px" ${tap(k)} data-t="${esc(tip.cat(k))}">${link(X, y0, y - R)}${stone(X, y, R, k)}</g>` + (sm ? '' : `<text x="${n1(X)}" y="${n1(y + R + 24)}" text-anchor="middle" font-size="15">${esc(k.short)}</text><text x="${n1(X)}" y="${n1(y + R + 45)}" text-anchor="middle" font-size="17" font-weight="600">${esc(fmt(k.amount))}</text>`); }).join('');
  const beads = days.map((d, i) => { const [x, y] = c(flat((i + .5) / days.length)); let g;
    if (d.state === 'spent') { const by = {}; d.list.forEach(e => { by[e.cat] = (by[e.cat] || 0) + cost(e); }); const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0][0]; g = stone(x, y, (sm ? 2.5 : 6) + (sm ? 5.5 : 13) * Math.sqrt(d.total / dm), catOf(top)); }
    else g = d.state === 'zero' ? pearl(x, y, sm ? 4 : 8) : bead(x, y, sm ? 2.5 : 5);
    return `<g data-act="day" data-id="${d.date}" data-t="${esc(tip.day(d))}"><circle cx="${n1(x)}" cy="${n1(y)}" r="${sm ? 7 : 18}" fill="transparent"/>${g}</g>`; }).join('');
  return `<svg viewBox="0 0 ${w} ${Math.ceil(low)}" class="neck" role="img" aria-label="Necklace of this month's spending">${chain(c)}${drops}${beads}</svg>`;
}
/** Year necklace. Twelve small stones, coloured by each month's top category; the picked month hangs below as a full gem. */
export function neckYear(ms, pick, sm, tip, fmt) {
  const w = sm ? 342 : 1180, c = arc(w, 14, sm ? 46 : 62, sm ? 10 : 40), m = Math.max(1, ...ms.map(x => x.spent)), M = sm ? 9 : 19, rest = M * (ms.filter(x => x.spent > 0).length > 1 ? .6 : .86);
  const p = ms.find(x => x.m === pick), d = sm ? 212 : 330, mid = c(.5)[1], cy = mid + (sm ? 34 : 52) + d / 2, num = fmt(p.spent), size = (sm ? 31 : 46) * Math.min(1, 7 / num.length);
  const stones = ms.map((x, i) => { const [X, Y] = c(flat((i + .5) / 12)), has = x.spent > 0, R = has ? Math.max(sm ? 5 : 10, M * Math.sqrt(x.spent / m)) : rest, on = x === p;
    return `<g data-act="pick-month" data-id="${x.m}" data-t="${esc(tip(x))}"><rect x="${n1(X - w / 26)}" y="${n1(Y - 26)}" width="${n1(w / 13)}" height="${sm ? 58 : 76}" fill="transparent"/><g class="bit${has ? '' : ' off'}">${stone(X, Y, R, x.top)}</g>${on ? `<circle cx="${n1(X)}" cy="${n1(Y)}" r="${n1(R + (sm ? 4 : 7))}" fill="none" stroke="#f6ecd9" stroke-width="2"/>` : ''}<text x="${n1(X)}" y="${n1(Y + (sm ? 26 : 43))}" text-anchor="middle" font-size="${sm ? 13 : 15}" ${on ? 'font-weight="600"' : 'opacity=".8"'}>${sm ? x.name[0] : x.name.slice(0, 3)}</text></g>`; }).join('');
  const big = gem(p.gems.map(g => ({ ...g, plain: true })), g => g.off ? `${g.name}: nothing yet` : `${g.name}: ${fmt(g.amount)}, ${pct(g.amount, p.spent)} of ${p.name}`, null).replace('class="gem"', `x="${n1(w / 2 - d / 2)}" y="${n1(cy - d / 2)}" width="${d}" height="${d}"`);
  return `<svg viewBox="0 0 ${w} ${Math.ceil(cy + d / 2 + 6)}" class="neck" role="img" aria-label="Necklace of the year, with ${esc(p.name)} open">${link(w / 2, mid, cy - d / 2 + 4)}${chain(c)}${stones}<g class="pop" ${p.open ? `data-act="open-month" data-id="${p.m}"` : ''}>${big}<text x="${w / 2}" y="${n1(cy - d * .045)}" text-anchor="middle" font-size="${sm ? 15 : 17}">${esc(p.name)}</text><text x="${w / 2}" y="${n1(cy + d * .095)}" text-anchor="middle" font-size="${n1(size)}" class="big">${esc(num)}</text></g></svg>`;
}
/** Daily bars. Weekends are cream, weekdays are teal. */
export function dayBars(days, today, tip) {
  const m = Math.max(1, ...days.map(d => d.total)), b = 260 / days.length;
  return `<svg viewBox="0 0 260 128" class="bars" role="img" aria-label="Spending per day">${days.map((d, i) => { const h = d.total ? Math.max(4, d.total / m * 104) : 2, we = [0, 6].includes(new Date(d.date + 'T12:00').getDay());
    return `<g data-act="day" data-id="${d.date}" data-t="${esc(tip(d))}"><rect x="${n1(i * b)}" width="${n1(b)}" height="110" fill="transparent"/><path d="M${n1(i * b + 1)} 108v${n1(-h + 2)}q0-2 2-2h${n1(b - 6)}q2 0 2 2v${n1(h - 2)}z" fill="${d.date > today || !d.total ? '#ffffff2e' : we ? '#f6ecd9' : '#2fa39a'}"/></g>`; }).join('')}${[1, 10, 20, days.length].map(d => `<text x="${n1(d === 1 ? 1 : d === days.length ? 259 : (d - .5) * b)}" y="125" font-size="13" text-anchor="${d === 1 ? 'start' : d === days.length ? 'end' : 'middle'}">${d}</text>`).join('')}</svg>`;
}
const GL = { groc: 'M9 14h14l-2 10H11zM12 14c0-7 8-7 8 0', shop: 'M8 12h16v13H8zM12 12c0-7 8-7 8 0', eat: 'M11 7v7a2 2 0 0 0 4 0V7M13 16v9M21 7c-3 3-3 8 0 10v8', trav: 'M8 21v-6l3-6h10l3 6v6zM8 15h16M11 21v3M21 21v3', bill: 'M10 7h12v18l-3-2-3 2-3-2-3 2zM13 12h6M13 16h6', fun: 'M12 9l12 7-12 7z', home: 'M7 16l9-8 9 8M10 14v10h12V14M14 24v-6h4v6', health: 'M16 24c-9-6-9-14-4-14 2 0 4 2 4 3 0-1 2-3 4-3 5 0 5 8-4 14z', house: 'M13 20c-6-4-4-12 3-12s9 8 3 12zM13 24h6', quick: 'M18 6l-8 11h6l-2 9 8-11h-6z', loan: 'M9 12h14l-4-4M23 20H9l4 4', other: 'M10 16h.1M16 16h.1M22 16h.1', est: 'M8 13c3-4 5 4 8 0s5 4 8 0M8 20c3-4 5 4 8 0s5 4 8 0' };
export const icon = c => `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1 29 8v16L16 31 3 24V8z" fill="${c.color}" fill-opacity=".38" stroke="${c.color}"/><g transform="translate(4 4) scale(.75)"><path d="${GL[c.id] || 'M16 8l8 8-8 8-8-8z'}" fill="none" stroke="#fff6e6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
export const line = (d, x = '') => `<svg class="li" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${x}>${d}</svg>`;
export const MIC = line('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), GEAR = line('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'), PREV = line('<path d="M15 5l-7 7 7 7"/>'), NEXT = line('<path d="M9 5l7 7-7 7"/>'), X = line('<path d="M6 6l12 12M18 6L6 18"/>');
export const cats = S => [...CATS.slice(0, -2), ...live(S.cats), ...CATS.slice(-2)];
