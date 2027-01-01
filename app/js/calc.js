// Every figure on screen comes from here. No drawing and no storage, so it can be tested.
import { ym, dayNo, daysIn, addMonths, sameDay, dates, addDays, isWeekend, monthName } from './dates.js';
export const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
/** What an expense cost you. Money someone pays back comes off only once you have it (`backGot`), in the month you bought the item. */
export const cost = e => e.backGot ? r2(Math.max(0, e.amount - (e.backAmt || 0))) : e.amount;
export const total = l => r2(l.reduce((a, e) => a + cost(e), 0));
export const live = o => Object.values(o).filter(x => !x.del);
export const byDate = (a, b) => b.date.localeCompare(a.date) || b.at - a.at;

/** All dates a repeating payment falls on, up to and including `until`. */
export function occurrences(rule, until) {
  const out = [];
  for (let i = 0; rule.times ? i < rule.times : i < 1200; i++) {
    const d = sameDay(rule.start, i * rule.every);
    if (d > until || (rule.stopped && d > rule.stopped)) break;
    out.push(d);
  }
  return out;
}
export const occId = (rule, d) => `r_${rule.id}_${ym(d)}`;
/** Repeating payments that are due by today but not recorded yet. */
export function due(S, today) {
  const out = [];
  for (const r of live(S.rules)) occurrences(r, today).forEach((d, i) => {
    const id = occId(r, d);
    if (!S.expenses[id]) out.push({ id, date: d, name: r.name, amount: r.amount, cat: r.cat, pay: r.pay, ruleId: r.id });
  });
  return out;
}
/** Repeating payments still to come between `today` (exclusive) and `until` (inclusive). */
export function upcoming(S, today, until) {
  const out = [];
  for (const r of live(S.rules)) { const all = occurrences(r, until); all.forEach((d, i) => { if (d > today) out.push({ rule: r, date: d, name: r.name, amount: r.amount, cat: r.cat, no: i + 1 }); }); }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
export const budgetOf = (S, m) => { const b = S.budgets[m]; return b && !b.del ? b.amount : null; };
const sumBy = (l, f) => { const o = {}; for (const e of l) o[f(e)] = r2((o[f(e)] || 0) + cost(e)); return o; };
/** Expenses someone still has to pay you back for, oldest first. */
export const waiting = S => live(S.expenses).filter(e => e.backWho && !e.backGot).sort((a, b) => byDate(b, a));
export const owedBack = l => r2(l.reduce((a, e) => a + e.backAmt, 0));

export function month(S, m, today) {
  const list = live(S.expenses).filter(e => ym(e.date) === m).sort(byDate), all = dates(m), last = all[all.length - 1];
  const start = S.meta.start || today, now = ym(today), done = m < now, future = m > now;
  const end = done ? last : future ? null : today, from = ym(start) === m ? start : all[0];
  const spent = total(list), day = Object.fromEntries(all.map(d => [d, []]));
  list.forEach(e => day[e.date].push(e));
  const days = all.map(d => {
    const t = total(day[d]), mark = S.marks[d] && !S.marks[d].del ? S.marks[d].k : null;
    return { date: d, total: t, list: day[d], state: day[d].length ? 'spent' : end === null || d > end ? 'future' : mark === 'zero' ? 'zero' : d < start ? 'before' : 'blank' };
  });
  const known = days.filter(d => d.state === 'spent' || d.state === 'zero'), daily = l => r2(l.reduce((a, d) => a + total(d.list.filter(e => !e.ruleId)), 0) / l.length);
  const we = known.filter(d => isWeekend(d.date)), wd = known.filter(d => !isWeekend(d.date));
  const rec = total(list.filter(e => e.ruleId)), free = r2(spent - rec);
  const next = future ? [] : upcoming(S, done ? last : today, last), held = r2(next.reduce((a, x) => a + x.amount, 0));
  const limit = budgetOf(S, m), o = { m, list, spent, days, known, limit, rec, free, next, held, done, start: from, full: start <= all[0],
    byCat: sumBy(list, e => e.cat), byPay: sumBy(list, e => e.pay), quiet: days.filter(d => d.state === 'zero').length, blanks: days.filter(d => d.state === 'blank' && d.date < today),
    big: days.reduce((a, d) => d.total > (a?.total || 0) ? d : a, null), perDay: known.length ? r2(spent / known.length) : 0,
    weekend: we.length > 1 && wd.length > 1 ? { we: daily(we), wd: daily(wd) } : null };
  if (limit !== null && !future) {
    const D = daysIn(m), a = dayNo(from), dn = dayNo(end), daysAll = D - a + 1, gone = Math.max(1, dn - a + 1), leftDays = D - dn + 1;
    o.left = r2(limit - spent - held);
    const freeLimit = limit - rec - held;
    o.pace = r2(freeLimit * gone / daysAll - free); // positive: slower than an even spend
    if (!done) {
      const spentToday = total(day[today].filter(e => !e.ruleId));
      o.today = spentToday; o.leftDays = leftDays;
      o.safe = Math.max(0, r2((o.left + spentToday) / leftDays)); o.safeLeft = r2(o.safe - spentToday);
      o.later = o.leftDays > 1 ? Math.max(0, r2(o.left / (leftDays - 1))) : 0; // a day from tomorrow, once today is overspent
      o.forecast = gone >= 5 ? r2(free / gone * daysAll + rec + held) : null;
      o.state = o.left < 0 ? 'over' : o.left < limit * .1 && leftDays > 3 ? 'low' : o.forecast !== null && o.forecast > limit * 1.03 ? 'fast' : 'ok';
    } else o.state = o.left < 0 ? 'over' : 'ok';
  }
  return o;
}
/** Until three categories have spending, every category is shown: the unused ones are `off` and wait at a set size, because real shares of one or two amounts say little. */
export function sleepers(cats, lit) {
  if (lit.length > 2) return lit;
  return cats.filter(c => c.id !== 'est' || lit.some(l => l.id === c.id)).map((c, i) => { const l = lit.find(x => x.id === c.id); return { ...c, amount: l ? l.amount : 0, off: !l, share: 1, size: l ? 100 : Math.max(40, 88 - i * 6) }; });
}
/** Compares with the month before. A month in progress is compared over the same number of days. */
export function compare(S, m, today) {
  const p = addMonths(m, -1); if ((S.meta.start || today) > `${p}-01`) return null;
  const cur = month(S, m, today), cut = cur.done ? 31 : dayNo(today), prev = live(S.expenses).filter(e => ym(e.date) === p && dayNo(e.date) <= cut);
  if (!prev.length) return null;
  const by = sumBy(prev, e => e.cat), pt = total(prev);
  return { prev: p, same: !cur.done, total: pt, diff: r2(cur.spent - pt), byCat: Object.fromEntries([...new Set([...Object.keys(by), ...Object.keys(cur.byCat)])].map(k => [k, r2((cur.byCat[k] || 0) - (by[k] || 0))])) };
}
export function year(S, y, today) {
  const ms = Array.from({ length: 12 }, (_, i) => month(S, `${y}-${String(i + 1).padStart(2, '0')}`, today));
  const list = ms.flatMap(x => x.list), full = ms.filter(x => x.done && x.full && x.spent > 0), lim = ms.filter(x => x.done && x.limit !== null && x.spent > 0);
  const pick = f => full.length ? full.reduce((a, b) => f(b.spent, a.spent) ? b : a) : null, known = ms.reduce((a, x) => a + x.known.length, 0), spent = total(list);
  return { y, ms, list, spent, full, limited: lim, over: ms.filter(x => x.limit !== null && x.spent > x.limit), kept: lim.filter(x => x.spent <= x.limit).length,
    low: full.length > 1 ? pick((a, b) => a < b) : null, high: full.length > 1 ? pick((a, b) => a > b) : null, avg: full.length ? r2(full.reduce((a, x) => a + x.spent, 0) / full.length) : null,
    byCat: sumBy(list, e => e.cat), byPay: sumBy(list, e => e.pay), rec: total(list.filter(e => e.ruleId)), quiet: ms.reduce((a, x) => a + x.quiet, 0), perDay: known ? r2(spent / known) : 0, big: list.reduce((a, e) => cost(e) > (a ? cost(a) : 0) ? e : a, null) };
}
/** Average of the last few finished months; null until there is one. */
export function usual(S, today) {
  const out = []; for (let i = 1; i <= 6; i++) { const x = month(S, addMonths(ym(today), -i), today); if (x.full && x.spent > 0) out.push(x.spent); }
  return out.length ? r2(out.reduce((a, b) => a + b, 0) / out.length) : null;
}
export function topItems(list, n = 5) {
  const o = {}; for (const e of list) { if (e.est || e.ruleId) continue; const k = e.name.toLowerCase(), x = o[k] ||= { name: e.name, cat: e.cat, n: 0, total: 0 }; x.n++; x.total = r2(x.total + cost(e)); }
  return Object.values(o).filter(x => x.total > 0).sort((a, b) => b.total - a.total).slice(0, n);
}
/** One-tap favourites: things bought at least twice in the last 60 days, most frequent first. The latest price is used. */
export function favourites(S, today, n = 8) {
  const from = addDays(today, -60), o = {};
  for (const e of live(S.expenses).filter(e => e.date >= from && !e.ruleId && !e.est).sort(byDate)) { const k = e.name.toLowerCase(), x = o[k] ||= { name: e.name, cat: e.cat, pay: e.pay, amount: e.amount, n: 0 }; x.n++; }
  return Object.values(o).filter(x => x.n > 1).sort((a, b) => b.n - a.n).slice(0, n);
}
/**
 * Money lent and borrowed, one entry per person and direction. Never counted as spending.
 * Once everything is paid back, the next loan to the same person starts from zero.
 */
export const sideOf = kind => kind === 'lent' || kind === 'back' ? 'lent' : 'took';
export const loanKey = (side, who) => `${side}:${who.trim().replace(/\s+/g, ' ').toLowerCase()}`;
export function loans(S) {
  const o = {};
  for (const e of live(S.loans || {}).sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at)) {
    const side = sideOf(e.kind), key = loanKey(side, e.who), x = o[key] ||= { key, side, who: e.who, total: 0, back: 0, left: 0, since: e.date, last: e.date, list: [] };
    if (e.kind === side) { if (x.total && x.left === 0) { x.total = 0; x.back = 0; x.since = e.date; } x.total = r2(x.total + e.amount); } else x.back = r2(x.back + e.amount);
    x.left = r2(x.total - x.back); x.last = e.date; x.list.unshift(e);
  }
  const all = Object.values(o).sort((a, b) => b.left - a.left || b.last.localeCompare(a.last)), sum = side => r2(all.reduce((a, x) => a + (x.side === side ? Math.max(0, x.left) : 0), 0));
  return { all, open: all.filter(x => x.left > 0), done: all.filter(x => x.left <= 0), lent: sum('lent'), took: sum('took') };
}
/** False for payments the app recorded by itself, so a day with only those still gets asked about. */
const byHand = S => e => !e.ruleId || S.rules[e.ruleId]?.start === e.date;
/** Days that have no expense and no answer yet, oldest first. */
export function emptyDays(S, today) {
  const start = S.meta.start || today, has = new Set(live(S.expenses).filter(byHand(S)).map(e => e.date)), out = [];
  for (let d = addDays(today, -1); d >= start && out.length < 400; d = addDays(d, -1)) if (!has.has(d) && !(S.marks[d] && !S.marks[d].del)) out.push(d);
  return out.reverse();
}
export function insights(S, today, f, cname) {
  const m = ym(today), x = month(S, m, today), c = compare(S, m, today), out = [], first = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  if (x.weekend && x.weekend.wd > 0 && x.weekend.we > x.weekend.wd * 1.2) out.push([`A weekend day costs ${(x.weekend.we / x.weekend.wd).toFixed(1)} times a weekday`, `About ${f(x.weekend.we)} against ${f(x.weekend.wd)} this month, leaving out recurring payments.`]);
  if (x.weekend && x.weekend.we > 0 && x.weekend.wd > x.weekend.we * 1.2) out.push([`Your weekdays cost more than your weekends`, `About ${f(x.weekend.wd)} a weekday against ${f(x.weekend.we)} a weekend day this month.`]);
  if (c) { const up = first(c.byCat), dn = Object.entries(c.byCat).sort((a, b) => a[1] - b[1])[0];
    if (up[1] > 0) out.push([`${cname(up[0])} went up the most`, `${f(up[1])} more than the same days in ${monthName(c.prev)}.`]);
    if (dn[1] < 0) out.push([`You cut back on ${cname(dn[0]).toLowerCase()}`, `${f(-dn[1])} less than the same days in ${monthName(c.prev)}.`]); }
  const t = topItems(x.list, 20).filter(i => i.n > 2).sort((a, b) => b.n - a.n)[0];
  if (t) out.push([`${t.name}, ${t.n} times this month`, `Together that comes to ${f(t.total)}.`]);
  if (x.list.length > 4 && x.spent > 0) { const k = first(x.byCat); out.push([`${cname(k[0])} leads this month`, `${f(k[1])}, which is ${Math.round(k[1] / x.spent * 100)}% of everything you spent.`]); }
  if (x.quiet) out.push([`${x.quiet} no-spend ${x.quiet === 1 ? 'day' : 'days'} so far`, 'Every one of them leaves more for the days that matter.']);
  return out;
}
