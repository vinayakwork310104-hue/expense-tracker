// Saves everything in this browser. Each record keeps the time it changed (`u`) and is
// marked deleted instead of removed, so phone and laptop can be merged safely later.
import { due } from './calc.js'; import { iso, isDate } from './dates.js';
const KEY = 'aet.v1', DEMO = 'aet.demo.v1', PARTS = ['expenses', 'rules', 'budgets', 'marks', 'learned', 'cats', 'loans', 'prefs'];
export const blank = () => ({ v: 1, expenses: {}, rules: {}, budgets: {}, marks: {}, learned: {}, cats: {}, loans: {}, prefs: {}, meta: { start: null, lastOpen: null, pay: 'upi', subPay: 'card', voice: 'en-IN', remind: false, remindAt: '21:00', backupAt: null } });
export let S = blank(), demo = false, broken = null; let last = null;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const key = () => demo ? DEMO : KEY;
export function load() {
  demo = localStorage.getItem('aet.mode') === 'demo'; const raw = localStorage.getItem(key()); last = raw; broken = null;
  if (!raw) { S = blank(); return; }
  try { const o = JSON.parse(raw), b = blank(); if (o.v !== 1) throw new Error('version'); S = { ...b, ...o, meta: { ...b.meta, ...o.meta } }; for (const k of ['start', 'pay', 'subPay']) if (!S.prefs[k] && S.meta[k] && S.meta[k] !== b.meta[k]) S.prefs[k] = { v: S.meta[k], u: 1 }; }
  catch (e) { broken = raw; S = blank(); try { localStorage.setItem(KEY + '.damaged', raw); } catch { /* keep going */ } }
}
export function save() { const s = JSON.stringify(S); localStorage.setItem(key(), s); last = s; if (!demo) hooks.saved?.(); }
/** `saved` runs after each save of the user's own data, so it can be synced. */
export const hooks = { saved: null };
export const changedElsewhere = () => localStorage.getItem(key()) !== last;
export const put = (part, id, v) => { S[part][id] = { ...S[part][id], ...v, del: v.del ? true : undefined, u: Date.now() }; if (part === 'expenses' || part === 'rules' || part === 'cats' || part === 'loans') S[part][id].id = id; return S[part][id]; };
export const drop = (part, id) => { if (S[part][id]) S[part][id] = { ...S[part][id], del: true, u: Date.now() }; };
/** Runs a change, saves it, and returns a function that takes it back. If saving fails nothing changes. */
export function change(fn) {
  const before = structuredClone(S);
  try { fn(); settle(); keepStart(); save(); } catch (e) { S = before; throw e; }
  const mine = PARTS.flatMap(p => Object.keys(S[p]).filter(id => JSON.stringify(before[p][id]) !== JSON.stringify(S[p][id])).map(id => [p, id])); // undo touches only these, not what another device sent since
  return () => { const u = Date.now(); for (const [p, id] of mine) { const a = before[p][id], b = S[p][id]; if (!b) continue; S[p][id] = a ? { ...a, u } : { ...b, del: true, u }; } S.meta = { ...S.meta, start: before.meta.start }; save(); };
}
/** Records repeating payments that have become due. Returns the new ones. They count as the oldest possible change, so one added
    by itself on this device never replaces one that was edited or deleted on another. */
export function settle(today = iso(new Date())) { const n = due(S, today); n.forEach(e => { put('expenses', e.id, { ...e, at: Date.parse(e.date) }).u = 1; }); return n; }
/** A setting that is the same on every device. */
export const pref = (k, v) => { S.meta[k] = v; put('prefs', k, { v }); };
const keepStart = () => { const d = S.meta.start; if (d && (S.prefs.start?.del || S.prefs.start?.v !== d)) put('prefs', 'start', { v: d }); };
export const exportJson = () => JSON.stringify({ app: 'all-in-one-expense-tracker', saved: new Date().toISOString(), data: S }, null, 1);
const num = x => typeof x === 'number' && isFinite(x) && x >= 0, str = x => typeof x === 'string' && x.length < 200, okId = /^[\w :.\-\u0900-\u097f]{1,120}$/, PAYS = ['upi', 'cash', 'card', 'bank'];
const good = { expenses: e => num(e.amount) && isDate(e.date) && str(e.name) && str(e.cat) && str(e.pay) && (e.backWho === undefined || (str(e.backWho) && !!e.backWho && num(e.backAmt) && (!e.backGot || isDate(e.backGot)))), rules: r => num(r.amount) && isDate(r.start) && str(r.name) && str(r.cat) && [1, 3, 12].includes(r.every) && (r.times == null || Number.isInteger(r.times)), budgets: b => num(b.amount), marks: m => str(m.k), learned: l => str(l.cat), loans: l => num(l.amount) && isDate(l.date) && str(l.who) && !!l.who && ['lent', 'back', 'took', 'paid'].includes(l.kind), prefs: p => p.v === undefined || str(p.v), cats: c => str(c.name) && /^#[0-9a-f]{6}$/i.test(c.color) };
const valid = (p, id, r) => id !== '__proto__' && !!r && typeof r === 'object' && (p === 'learned' || okId.test(id)) && good[p](r);
const same = (a, b) => { const t = r => JSON.stringify(Object.entries(r).filter(x => x[1] !== undefined).sort((x, y) => x[0] < y[0] ? -1 : 1)); return t(a) === t(b); };
/** Everything that can be synced, as rows. */
export const records = () => PARTS.flatMap(part => Object.entries(S[part]).filter(([id, r]) => valid(part, id, r)).map(([id, r]) => ({ part, id, u: r.u || 0, data: r })));
/** Takes in rows from the online copy. The newest change wins, and the online copy wins a tie. Returns how many changed here. */
export function merge(rows) {
  if (changedElsewhere()) load(); const before = structuredClone(S); let n = 0;
  try {
    for (const { part, id, data, u } of rows) {
      if (!PARTS.includes(part) || !Number.isFinite(u) || !valid(part, id, data)) continue;
      const r = { ...data, u }, mine = S[part][id], m = mine?.u || 0; if (mine && (u < m || (u === m && same({ ...mine, u }, r)))) continue;
      S[part][id] = r; n++;
    }
    for (const k of ['pay', 'subPay']) if (!S.prefs[k]?.del && PAYS.includes(S.prefs[k]?.v)) S.meta[k] = S.prefs[k].v;
    const d = S.prefs.start; if (d && !d.del && isDate(d.v) && (!S.meta.start || d.v < S.meta.start)) S.meta.start = d.v; keepStart();
    if (n) save();
  } catch (e) { S = before; throw e; }
  return n;
}
/** Checks a backup file and merges it: for each record the newest change wins. */
export function importJson(text) {
  let o; try { o = JSON.parse(text); } catch { throw new Error('That file is not a tracker backup.'); }
  const d = o?.data; if (o?.app !== 'all-in-one-expense-tracker' || d?.v !== 1) throw new Error('That file is not a tracker backup.');
  const add = []; for (const p of PARTS) for (const [id, r] of Object.entries(d[p] || {})) { if (!valid(p, id, r)) throw new Error('This backup has damaged entries, so nothing was imported.'); add.push([p, id, r]); }
  let n = 0; change(() => { for (const [p, id, r] of add) if (!S[p][id] || (r.u || 0) > (S[p][id].u || 0)) { S[p][id] = { ...r }; n++; } if (isDate(d.meta?.start) && (!S.meta.start || d.meta.start < S.meta.start)) S.meta.start = d.meta.start; }); return n;
}
export const csv = names => { const q = s => { s = String(s ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; return '\ufeff' + ['Date,Name,Amount,Category,Paid with,Repeating,Paid back by,Paid back amount,Paid back on', ...Object.values(S.expenses).filter(e => !e.del).sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, q(e.name), e.amount, q(names(e.cat)), q(e.pay), e.ruleId ? 'yes' : '', e.backWho ? q(e.backWho) : '', e.backWho ? e.backAmt : '', e.backWho ? e.backGot || 'waiting' : ''].join(','))].join('\r\n'); };
export function setDemo(on) { localStorage.setItem('aet.mode', on ? 'demo' : 'real'); load(); }
export const clearDemo = () => localStorage.removeItem(DEMO);
