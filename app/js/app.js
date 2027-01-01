import * as St from './store.js'; import * as C from './calc.js'; import * as D from './dates.js'; import * as A from './art.js';
import { parse, parseLoan, parseBack, person, keyOf } from './parse.js'; import { guess, isSub } from './categories.js'; import { demoData } from './demo.js'; import { SYNC } from './config.js'; import { makeSync } from './sync.js';
const { esc } = A, $ = (s, r = document) => r.querySelector(s), app = $('#app'), sheet = $('#sheet');
let today = D.iso(new Date()), filter = { q: '', cat: '', pay: '' }, undo = null, toastT, rec = null, draft = null;
// The tracker's own address. The old GitHub one shares its storage with other projects, so it points here. Add ?moved on localhost to see that notice.
const HOME = 'https://expense-tracker.vinayak-work310104.workers.dev/', moved = location.hostname.endsWith('.github.io') || (location.hostname === 'localhost' && new URLSearchParams(location.search).has('moved'));
// Syncing runs only at the tracker's own address, so old test entries at the old link or on localhost:4321 never reach the online copy. Port 4399 is for testing.
const canSync = !!SYNC.url && (location.origin + '/' === HOME || (location.hostname === 'localhost' && location.port === '4399'));
const Sync = canSync ? makeSync({ St, ...SYNC, onStatus: () => syncLook(), onData: () => refresh() }) : null;
const PAY = { upi: 'UPI', cash: 'Cash', card: 'Card', bank: 'Bank transfer', '': 'Not sure' };
const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f = n => (n < 0 ? '−' : '') + '₹' + (Number.isInteger(n) ? nf0 : nf2).format(Math.abs(n)), fr = n => f(Math.round(n));
const kk = n => n >= 1e7 ? '₹' + (n / 1e7).toFixed(1) + 'Cr' : n >= 1e5 ? '₹' + (n / 1e5).toFixed(1) + 'L' : n >= 1000 ? '₹' + (n / 1000).toFixed(1) + 'k' : fr(n);
const list = () => A.cats(St.S), catOf = id => list().find(c => c.id === id) || list().find(c => c.id === 'other');
const slices = by => { const o = {}; for (const [k, v] of Object.entries(by)) { const c = catOf(k); o[c.id] = C.r2((o[c.id] || 0) + v); } return list().filter(c => o[c.id] > 0).map(c => ({ ...c, amount: o[c.id] })); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, desc = a => [...a].sort((x, y) => y.amount - x.amount);
const card = (h, body, tag = '', cls = '') => `<section class="glass ${cls}"><div class="ch"><h2>${h}</h2>${tag ? `<span class="tag">${tag}</span>` : ''}</div>${body}</section>`;
const sub = s => `<p class="sub">${s}</p>`, big = s => `<p class="num mid">${s}</p>`;
const exRow = (e, day) => { const c = catOf(e.cat); return `<button class="row" data-act="edit" data-id="${esc(e.id)}">${A.icon(c)}<span class="grow">${esc(e.name)}<small>${day ? D.dShort(e.date) + ', ' : ''}${esc(c.name)}${e.pay ? ', ' + PAY[e.pay] : ''}${e.ruleId ? ', repeats' : ''}${e.backWho ? `<span class="bk${e.backGot ? ' got' : ''}">${backNote(e)}</span>` : ''}</small></span><b>${f(e.amount)}</b></button>`; };
const backNote = e => e.backGot ? `${esc(e.backWho)} paid back ${f(e.backAmt)}` : `Waiting for ${f(e.backAmt)} from ${esc(e.backWho)}`;
const backRow = e => `<div class="row owe"><button class="grow" data-act="edit" data-id="${esc(e.id)}">${esc(e.name)}<small>${esc(e.backWho)}, ${D.dShort(e.date)}</small></button><b>${f(e.backAmt)}</b><button class="btn ghost sm" data-act="got" data-id="${esc(e.id)}" aria-label="Got ${f(e.backAmt)} from ${esc(e.backWho)} for ${esc(e.name)}">Got it</button></div>`;
const wake = sl => C.sleepers(list(), sl), asleep = sl => sl.length < 3, and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0];
const glow = () => { const c = list().filter(x => x.id !== 'est'); return c.map((x, i) => `${x.color} ${Math.round((i + .5) / c.length * 360)}deg`).join() + `,${c[0].color} ${360 + Math.round(180 / c.length)}deg`; };
const catBars = (by, m) => { const s = desc(wake(slices(by))), mx = s[0]?.amount || 1; return s.map(c => `<button class="cat" style="--c:${c.color}" ${c.off ? `data-act="new" data-c="${esc(c.id)}"` : `data-act="cat" data-id="${esc(c.id)}" ${m ? `data-m="${m}"` : ''}`}><span class="cl"><span>${esc(c.name)}</span><b>${f(c.amount)}</b></span><span class="bar">${c.off ? '' : `<i style="width:${c.amount / mx * 100}%"></i>`}</span></button>`).join(''); };
const payRows = by => { const t = Object.values(by).reduce((a, b) => a + b, 0); return ['upi', 'card', 'cash', ...['bank', ''].filter(k => by[k])].map(k => `<button class="l pay" data-act="paid" data-p="${k}"><span class="grow">${PAY[k]}</span><b>${f(by[k] || 0)}</b><i>${by[k] ? A.pct(by[k], t) : ''}</i></button>`).join(''); };
/** How something is paid when it wasn't said: subscriptions have their own setting. */
const payFor = name => isSub(keyOf(name || '')) ? St.S.meta.subPay : St.S.meta.pay;
const paySplit = by => { const s = Object.entries(by).sort((a, b) => b[1] - a[1]), t = s.reduce((a, x) => a + x[1], 0); return s.map(([k, v]) => `<div class="kv"><span>${PAY[k] ?? 'Not sure'}</span><span class="sub">${A.pct(v, t)}</span><b>${f(v)}</b></div>`).join(''); };
const dayTip = d => `${D.dShort(d.date)}: ${d.state === 'spent' ? f(d.total) : { zero: 'nothing spent, a pearl', future: 'still to come', before: 'before you started', blank: d.date === today ? 'nothing yet' : 'not filled in' }[d.state]}`;
const route = () => { const [v, a] = location.hash.slice(1).split('/'); return { v: ['today', 'month', 'year', 'expenses', 'repeat', 'lent', 'settings'].includes(v) ? v : 'today', a }; };
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };

/* ---------- screens ---------- */
function vToday() {
  const m = D.ym(today), x = C.month(St.S, m, today), sl = slices(x.byCat), t = x.days.find(d => d.date === today), ups = C.upcoming(St.S, today, D.addDays(today, 31)).slice(0, 4);
  const ins = C.insights(St.S, today, fr, id => catOf(id).name), pick = ins.length ? ins[D.dayNo(today) % ins.length] : null, blanks = C.emptyDays(St.S, today), has = x.limit !== null, fav = C.favourites(St.S, today, 4), ln = C.loans(St.S), wb = C.waiting(St.S);
  const num = has ? (x.left < 0 ? fr(-x.left) : fr(x.left)) : f(x.spent), size = num.length > 11 ? 's' : num.length > 8 ? 'm' : '';
  const keep = x.safeLeft >= 0 ? `Keep to ${fr(x.safe || 0)} a day` : x.leftDays > 1 ? `Keep to ${fr(x.later || 0)} a day from tomorrow` : 'Spend nothing more today';
  const msg = !has ? '' : { over: ['bad', `You’re ${fr(-x.left)} over this month’s limit`, `Try to keep to essentials for the ${plural(x.leftDays, 'day')} left.`], low: ['warn', `Only ${fr(x.left)} left for ${plural(x.leftDays, 'day')}`, `${keep} to stay inside your limit.`], fast: ['warn', 'You’re spending faster than your limit allows', `At this pace the month ends about ${fr((x.forecast || 0) - x.limit)} over. ${keep} to stay inside.`], ok: ['good', x.forecast && x.forecast < x.limit ? `On track to finish about ${fr(x.limit - x.forecast)} under` : 'You’re on track', x.held ? `${fr(x.held)} is already set aside for payments still to come this month.` : 'Nothing else is due this month.'] }[x.state];
  const have = new Set(fav.map(q => q.name.toLowerCase())), fill = [['Tea', 'eat', 20], ['Auto', 'trav', 80], ['Milk', 'groc', 35], ['Lunch', 'eat', 200]].map(([name, cat, amount]) => ({ name, cat, amount, ask: 1 })).filter(q => !have.has(q.name.toLowerCase()));
  const favs = [...fav, ...fill].slice(0, 4).map(q => `<button data-act="fav" data-n="${esc(q.name)}" data-c="${esc(q.cat)}" data-a="${q.amount}" data-p="${q.pay ?? ''}" ${q.ask ? 'data-ask="1"' : ''}>${A.icon(catOf(q.cat))}<span>${esc(q.name)}</span><small>${f(q.amount)}</small></button>`).join('');
  return `<h1 class="vh">Today</h1><div class="today">
  <div class="mid">
    <div class="gemwrap${asleep(sl) ? ' doze' : ''}" style="--cone:${esc(glow())}">${A.gem(wake(sl), c => c.off ? `${c.name}: nothing yet` : `${c.name}: ${f(c.amount)}, ${A.pct(c.amount, x.spent)} of this month`, has ? (x.spent + x.held) / Math.max(1, x.limit) : null)}
      <div class="gemtxt"><span class="sub">${has ? x.left < 0 ? 'Over your limit by' : 'Left to spend' : 'Spent this month'}</span><span class="num hero ${size}">${num}</span>${has ? `<button class="lnk" data-act="budget">of ${fr(x.limit)}</button>` : '<button class="btn sm" data-act="budget">Set your limit</button>'}</div></div>
    ${asleep(sl) ? `<p class="sub center">${sl.length ? `${esc(and(sl.map(c => c.name)))} ${sl.length > 1 ? 'are' : 'is'} lit. ${wake(sl).filter(c => c.off).length} more colours to go.` : 'Every colour is a category. Your first expense lights one up.'}</p>` : ''}
    ${msg ? `<div class="glass msg ${msg[0]}">${A.line(msg[0] === 'good' ? '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>' : '<path d="M12 4l9 16H3zM12 10v4M12 17h.1"/>')}<div><h2>${msg[1]}</h2>${sub(msg[2])}</div></div>` : ''}
    ${has ? `<div class="trio"><div class="glass"><span class="sub">Safe to spend today</span><b class="num">${fr(x.safe)}</b><span class="sub">${x.today ? x.safeLeft >= 0 ? `${fr(x.safeLeft)} still free` : `${fr(-x.safeLeft)} past it` : 'all of it still free'}</span></div><div class="glass"><span class="sub">${x.pace >= 0 ? 'Under pace by' : 'Over pace by'}</span><b class="num">${fr(Math.abs(x.pace))}</b><span class="sub">this month</span></div><div class="glass"><span class="sub">No-spend days</span><b class="num">${x.quiet}</b><span class="sub">this month</span></div></div>` : ''}
  </div>
  <div class="colr">
    ${blanks.length ? `<button class="glass nudge" data-act="catch">${plural(blanks.length, 'day')} not filled in<span>Fill in</span></button>` : ''}
    ${card(`Spent ${f(t.total)}`, t.list.length ? t.list.map(e => exRow(e)).join('') : t.state === 'zero' ? sub('Marked as a no-spend day.') : `${sub('Nothing logged yet.')}<button class="btn ghost sm" data-act="zero-today">I spent nothing today</button>`, 'Today')}
    ${wb.length ? card(`${f(C.owedBack(wb))} to get back`, wb.slice(0, 3).map(backRow).join('') + (wb.length > 3 ? `<button class="btn ghost sm" data-act="owed">See all ${wb.length}</button>` : ''), 'Still counted as spent') : ''}
    ${card(fav.length ? 'Your usuals' : 'Quick add', `<div class="fav">${favs}</div>`, fav.length ? 'What you buy most' : '')}
    ${pick ? card(esc(pick[0]), sub(esc(pick[1])), 'This month') : card('Insights are on their way', sub('Log for a few days and a new finding about your spending appears here every day.'))}
  </div>
  <div class="coll">
    ${card('Where it goes', catBars(x.byCat, m), 'This month')}
    ${card('Coming up', ups.length ? ups.map(u => `<button class="row" data-act="rule" data-id="${esc(u.rule.id)}">${A.icon(catOf(u.cat))}<span class="grow">${esc(u.name)}<small>${D.dShort(u.date)}${u.rule.times ? `, ${u.no} of ${u.rule.times}` : ''}</small></span><b>${f(u.amount)}</b></button>`).join('') : `${sub('No repeating payments yet.')}<button class="btn ghost sm" data-act="new-rule">Add an EMI or subscription</button>`, 'Next 31 days')}
    ${card('Paid with', payRows(x.byPay), 'This month')}
    ${card('Lent and borrowed', ln.open.length ? ln.open.slice(0, 3).map(loanRow).join('') + `<button class="btn ghost sm" data-act="go-lent">See all</button>` : `${sub(ln.done.length ? 'Everything has been paid back.' : 'Keep track of money you lend or borrow, until it’s all paid back.')}<button class="btn ghost sm" data-act="loan">Add one</button>`)}
  </div>
  <div class="colw">${card('Day by day', `${A.dayBars(x.days, today, dayTip)}<p class="sub key"><i style="background:#2fa39a"></i>Weekdays<i style="background:#f6ecd9"></i>Weekends</p>`, 'This month')}${x.big ? card('Biggest day', big(f(x.big.total)) + sub(`${D.dLong(x.big.date)}, mostly ${esc([...x.big.list].sort((a, b) => C.cost(b) - C.cost(a))[0].name)}`), 'This month') : ''}</div></div>`;
}
const stepper = (act, title, prev, next, tag) => `<div class="step"><button class="ib" data-act="${act}" data-id="${prev}" aria-label="Previous">${A.PREV}</button><h1>${title}</h1><button class="ib" data-act="${act}" data-id="${next}" aria-label="Next" ${tag ? 'disabled' : ''}>${A.NEXT}</button></div>`;
const cmpRows = (by, c) => desc(slices(by)).map(s => { const d = c?.byCat[s.id] || 0; return `<button class="l" style="--c:${s.color}" data-act="cat" data-id="${esc(s.id)}"><span class="grow">${esc(s.name)}</span><b>${f(s.amount)}</b>${c ? `<i>${d ? (d > 0 ? '▲ ' : '▼ ') + fr(Math.abs(d)) : 'same'}</i>` : ''}</button>`; }).join('');
function vMonth(a) {
  const now = D.ym(today), m = /^\d{4}-(0[1-9]|1[0-2])$/.test(a || '') && a <= now ? a : now, x = C.month(St.S, m, today), c = C.compare(St.S, m, today), sl = slices(x.byCat), u = C.usual(St.S, today), name = D.monthName(m), pn = c && D.monthName(c.prev);
  const head = stepper('open-month', `${name} ${m.slice(0, 4)}`, D.addMonths(m, -1), D.addMonths(m, 1), m === now);
  const gems = wake(sl).map(k => ({ ...k, still: m !== now })), tips = { cat: k => k.off ? `${k.name}: nothing${m === now ? ' yet' : ''}` : `${k.name}: ${f(k.amount)}, ${A.pct(k.amount, x.spent)}`, day: dayTip };
  const neck = `<div class="wide">${A.neckMonth(x.days, gems, false, tips, f, catOf)}</div><div class="slim">${A.neckMonth(x.days, gems, true, tips, f, catOf)}</div>`;
  if (!x.spent) return `${head}<div class="mh"><h2>${x.list.length ? 'Everything was paid back' : m === now ? `Your ${name} necklace is waiting` : `No expenses in ${name}`}</h2><div><span class="sub">You spent</span><b class="num">${f(0)}</b></div>${x.left === undefined || m !== now ? '' : `<div><span class="sub">Left to spend</span><b class="num">${fr(x.left)}</b></div>`}</div>${neck}<p class="sub center">${x.list.length ? `You got back all you spent in ${name}. Tap a day to see what it was.` : m === now ? 'Each hanging gem is a category. It lights up the first time you spend there.' : 'Nothing was logged for this month.'}</p>`;
  const line = x.limit === null ? sl.length === 1 && m === now ? 'Your necklace has its first gem' : `You spent ${fr(x.spent)}${x.done ? '' : ' so far'}` : x.done ? x.left < 0 ? `${name} went ${fr(-x.left)} over your limit` : `${name} finished ${fr(x.left)} under your limit` : x.left < 0 ? `${name} is ${fr(-x.left)} over your limit` : `${fr(x.left)} left with ${plural(x.leftDays, 'day')} to go`;
  const top = C.topItems(x.list, 5), week = weeks(x.days), nextTip = u === null ? 'Finish one full month and you’ll see how much room your limit really leaves.' : x.limit === null ? `Your usual month is about ${fr(u)}. That’s a good starting point for a limit.` : x.limit > u ? `Your usual month is about ${fr(u)}, so a ${fr(x.limit)} limit leaves around ${fr(x.limit - u)} spare for something special.` : `Your usual month is about ${fr(u)}, which is ${fr(u - x.limit)} above your limit. ${desc(sl)[0].name} is the biggest place to cut.`;
  const est = x.byCat.est;
  return `${head}<div class="mh"><h2>${line}</h2><div><span class="sub">You spent</span><b class="num">${f(x.spent)}</b></div>${c ? `<div><span class="sub">${c.diff >= 0 ? 'More' : 'Less'} than ${c.same ? `the same days in ${pn}` : pn}</span><b class="num">${fr(Math.abs(c.diff))}</b></div>` : ''}<div><span class="sub">No-spend days</span><b class="num">${x.quiet}</b></div></div>
  ${neck}
  <p class="sub center">Each bead is a day and each hanging gem is a category. ${asleep(sl) && m === now ? 'A gem lights up the first time you spend there.' : 'Tap one to open it.'}</p>
  <div class="cards">
  ${card(c ? `Compared with ${pn}` : 'Where it went', cmpRows(x.byCat, c) + (c?.same ? sub(`Same days only: 1 to ${D.dayNo(today)}.`) : ''))}
  ${card('Your biggest day', big(f(x.big.total)) + sub(`${D.dLong(x.big.date)}. ${esc([...x.big.list].sort((p, q) => C.cost(q) - C.cost(p))[0].name)} was the largest part.`))}
  ${card('Your heaviest week', big(f(week.total)) + sub(`${D.dayNo(week.from)} to ${D.dayNo(week.to)} ${name}, ${A.pct(week.total, x.spent)} of the month.`))}
  ${x.weekend ? card('Weekends and weekdays', `<div class="kv"><span>A weekend day</span><b>${fr(x.weekend.we)}</b></div><div class="kv"><span>A weekday</span><b>${fr(x.weekend.wd)}</b></div>` + sub('On average, without repeating payments.')) : ''}
  ${top.length ? card('Most spent on', top.map(i => `<div class="kv"><span>${esc(i.name)}</span><span class="sub">${i.n === 1 ? 'once' : i.n + ' times'}</span><b>${f(i.total)}</b></div>`).join('')) : ''}
  ${card('How you paid', paySplit(x.byPay))}
  ${card('Day by day', `${A.dayBars(x.days, today, dayTip)}<p class="sub key"><i style="background:#2fa39a"></i>Weekdays<i style="background:#f6ecd9"></i>Weekends</p>`)}
  ${card(x.done ? 'What this tells you' : 'Can you spend more?', sub(esc(nextTip)) + (x.forecast && !x.done ? sub(`At today’s pace you’ll finish ${name} at about ${fr(x.forecast)}.`) : ''))}
  ${card('Worth knowing', `<div class="kv"><span>Average day</span><b>${fr(x.perDay)}</b></div><div class="kv"><span>Repeating payments</span><b>${f(x.rec)}</b></div>${est ? `<div class="kv"><span>Rough estimates</span><b>${f(est)}</b></div>` : ''}<div class="kv"><span>Expenses logged</span><b>${x.list.length}</b></div>`)}
  </div>`;
}
function weeks(days) { let b = null; for (let i = 0; i < days.length; i += 7) { const w = days.slice(i, i + 7), t = C.r2(w.reduce((a, d) => a + d.total, 0)); if (!b || t > b.total) b = { total: t, from: w[0].date, to: w[w.length - 1].date }; } return b; }
function vYear(a) {
  const now = +today.slice(0, 4), y = /^\d{4}$/.test(a || '') && +a <= now ? +a : now, x = C.year(St.S, y, today), sl = slices(x.byCat), head = stepper('open-year', y, y - 1, y + 1, y === now), M = m => D.monthName(m.m), nm = D.MON.map(s => s.slice(0, 3));
  const base = list().filter(c => c.id !== 'est'), nowM = D.ym(today), logged = x.ms.filter(m => m.spent);
  x.ms.forEach((m, i) => { m.slices = slices(m.byCat); m.gems = wake(m.slices); m.name = M(m); m.open = m.m <= nowM; m.top = m.spent ? desc(m.slices)[0] : base[i % base.length]; });
  const pick = x.ms.find(m => m.m === picked) || x.ms.find(m => m.m === nowM && m.spent) || logged[logged.length - 1] || x.ms.find(m => m.m === nowM) || x.ms[11];
  const tipM = m => m.spent ? `${m.name}: ${fr(m.spent)}, mostly ${m.top.name.toLowerCase()}` : `${m.name}: nothing logged${m.m >= nowM ? ' yet' : ''}`, draw = sm => A.neckYear(x.ms, pick.m, sm, tipM, fr);
  const neck = `<div class="wide">${draw(false)}</div><div class="slim">${draw(true)}</div><p class="sub center tight">${pick.spent ? `${esc(pick.top.name)} was the biggest part.` : pick.m >= nowM ? 'It lights up with its first expense.' : 'Nothing was logged.'} Tap a month to swap the gem.${pick.spent ? `<br><button class="lnk" data-act="open-month" data-id="${pick.m}">See all of ${pick.name}</button>` : ''}</p>`;
  if (!x.spent) return `${head}<div class="mh"><h2>${x.list.length ? 'Everything was paid back' : y === now ? 'Twelve gems, one for every month' : `No expenses in ${y}`}</h2><div><span class="sub">Spent${y === now ? ' so far' : ''}</span><b class="num">${f(0)}</b></div></div>${neck}`;
  const u = C.usual(St.S, today), lim = C.budgetOf(St.S, D.ym(today)), mx = Math.max(...x.ms.map(m => Math.max(m.spent, m.limit || 0)), 1), top = C.topItems(x.list, 5), cur = y === now;
  const line = x.limited.length ? `You kept to your limit in ${x.kept} of ${plural(x.limited.length, 'finished month')}` : cur && x.ms.filter(m => m.spent).length === 1 ? 'Your first month has begun' : `Your ${y}${cur ? ' so far' : ''}`;
  const room = u === null || lim === null ? 'After a full month with a limit, this tells you how much more you could spend.' : lim > u ? `Yes, a little. Your usual month is ${fr(u)}, so your ${fr(lim)} limit leaves about ${fr(lim - u)} for festivals, trips or savings.` : `Not right now. Your usual month is ${fr(u)}, about ${fr(u - lim)} above your limit.`;
  return `${head}<div class="mh"><h2>${line}</h2><div><span class="sub">Spent${cur ? ' so far' : ''}</span><b class="num">${f(x.spent)}</b></div>${x.avg ? `<div><span class="sub">Average full month</span><b class="num">${fr(x.avg)}</b></div>` : ''}<div><span class="sub">Average day</span><b class="num">${fr(x.perDay)}</b></div></div>
  ${neck}
  <div class="cards">
  ${card('Where the year went', desc(sl).map(s => `<button class="l" style="--c:${s.color}" data-act="cat" data-id="${esc(s.id)}"><span class="grow">${esc(s.name)}</span><b>${f(s.amount)}</b><i>${A.pct(s.amount, x.spent)}</i></button>`).join(''))}
  ${card('Month by month', x.ms.map((m, i) => `<button class="mb" data-act="open-month" data-id="${m.m}" ${m.m > D.ym(today) ? 'disabled' : ''}><span>${nm[i]}</span><span class="track"><i class="${m.limit !== null && m.spent > m.limit ? 'ov' : ''}" style="width:${m.spent / mx * 100}%"></i>${m.limit !== null ? `<u style="left:${m.limit / mx * 100}%"></u>` : ''}</span><b>${m.spent ? kk(m.spent) : ''}</b></button>`).join('') + sub('The line is your limit. Red bars went over it.'))}
  ${x.low ? card('Lightest month', big(`${M(x.low)}, ${fr(x.low.spent)}`) + sub(x.low.limit !== null && x.low.spent <= x.low.limit ? `${fr(x.low.limit - x.low.spent)} under your limit.` : 'Your least expensive full month.')) : ''}
  ${x.high ? card('Biggest month', big(`${M(x.high)}, ${fr(x.high.spent)}`) + sub(`Mostly ${esc(desc(x.high.slices)[0].name.toLowerCase())}, at ${fr(desc(x.high.slices)[0].amount)}.`)) : ''}
  ${card('Months over the limit', x.over.length ? x.over.map(m => `<div class="kv"><span>${M(m)}</span><b>${fr(m.spent - m.limit)} over</b></div>`).join('') : sub(x.ms.some(m => m.limit !== null) ? 'None. Every month stayed inside its limit.' : 'You haven’t set a limit for this year yet.'))}
  ${card('Room to spend more?', sub(room))}
  ${top.length ? card('Most spent on', top.map(i => `<div class="kv"><span>${esc(i.name)}</span><span class="sub">${i.n === 1 ? 'once' : i.n + ' times'}</span><b>${f(i.total)}</b></div>`).join('')) : ''}
  ${card('How you paid', paySplit(x.byPay))}
  ${card('Worth knowing', `<div class="kv"><span>Repeating payments</span><b>${f(x.rec)}</b></div><div class="kv"><span>No-spend days</span><b>${x.quiet}</b></div><div class="kv"><span>Largest single expense</span><b>${f(C.cost(x.big))}</b></div>` + sub(`${esc(x.big.name)}, ${D.dShort(x.big.date)}`))}
  </div>`;
}
const found = () => { const q = filter.q.trim().toLowerCase(); return C.live(St.S.expenses).filter(e => (!filter.m || e.date.startsWith(filter.m)) && (!filter.cat || catOf(e.cat).id === filter.cat) && (!filter.pay || e.pay === filter.pay) && (!q || e.name.toLowerCase().includes(q) || String(e.amount).includes(q) || (e.note || '').toLowerCase().includes(q) || (e.backWho || '').toLowerCase().includes(q))).sort(C.byDate); };
let shown = 150;
/** Expenses ticked on the Expenses page, to mark several as paid back together. Null when not selecting. Ones already paid back can't be ticked. */
let sel = null;
const ticked = () => sel ? [...sel].map(id => St.S.expenses[id]).filter(e => e && !e.del && !e.backGot) : [];
const toCome = l => C.r2(l.reduce((a, e) => a + (e.backWho ? e.backAmt : e.amount), 0));
const pickRow = e => { const c = catOf(e.cat), on = sel.has(e.id); return `<button class="row pick" role="checkbox" aria-checked="${!!on && !e.backGot}" data-act="pick" data-id="${esc(e.id)}" ${e.backGot ? 'disabled' : ''}><i class="tick"></i>${A.icon(c)}<span class="grow">${esc(e.name)}<small>${esc(c.name)}${e.backWho ? `<span class="bk${e.backGot ? ' got' : ''}">${backNote(e)}</span>` : ''}</small></span><b>${f(e.amount)}</b></button>`; };
function selBar() { const l = ticked(), all = found().filter(e => !e.backGot), full = all.length > 0 && all.every(e => sel.has(e.id)); return `<button class="ib" data-act="pick-off" aria-label="Stop selecting">${A.X}</button><span class="grow" role="status">${l.length ? `${l.length} selected, ${f(toCome(l))}` : 'Tap the ones someone paid for'}</span><button class="btn ghost sm" data-act="pick-all" ${all.length ? '' : 'disabled'}>${full ? 'Clear all' : 'Select all'}</button><button class="btn sm" data-act="paid-back" ${l.length ? '' : 'disabled'}>Paid back</button>`; }
const showBar = () => { const b = $('#selbar'); if (b) b.innerHTML = selBar(); };
function results() { const l = found(); if (!l.length) return `<div class="empty glass"><h2>Nothing found</h2>${sub('Try another word, or clear the filters.')}</div>`; let d = '', out = `<p class="sub">${plural(l.length, 'expense')}, ${f(C.total(l))} in all</p><div class="glass">`; const day = {}; l.forEach(e => { day[e.date] = C.r2((day[e.date] || 0) + C.cost(e)); }); for (const e of l.slice(0, shown)) { if (e.date !== d) { d = e.date; out += `<h2 class="dh">${D.dLong(d)} ${d.slice(0, 4)}<span>${f(day[d])}</span></h2>`; } out += sel ? pickRow(e) : exRow(e); } return out + '</div>' + (l.length > shown ? '<button class="btn ghost" data-act="more">Show more</button>' : ''); }
function vExpenses() {
  const ms = [...new Set(C.live(St.S.expenses).map(e => D.ym(e.date)))].sort().reverse(), o = (v, t, s) => `<option value="${esc(v)}" ${v === (s || '') ? 'selected' : ''}>${esc(t)}</option>`; if (filter.m && filter.m.length === 7 && !ms.includes(filter.m)) ms.unshift(filter.m);
  return `<div class="step"><h1>All expenses</h1>${sel ? '<button class="btn ghost" data-act="pick-off">Cancel</button>' : `${C.live(St.S.expenses).length ? '<button class="btn ghost" data-act="pick-on">Select</button>' : ''}<button class="btn" data-act="new">Add an expense</button>`}</div><div class="filters"><input id="fq" type="search" placeholder="Search names or amounts" aria-label="Search" value="${esc(filter.q)}"><select id="fm" aria-label="Month">${o('', 'All months', filter.m)}${filter.m?.length === 4 ? o(filter.m, 'All of ' + filter.m, filter.m) : ''}${ms.map(m => o(m, `${D.monthName(m)} ${m.slice(0, 4)}`, filter.m)).join('')}</select><select id="fc" aria-label="Category">${o('', 'All categories', filter.cat)}${list().map(c => o(c.id, c.name, filter.cat)).join('')}</select><select id="fp" aria-label="Paid with">${o('', 'Any payment', filter.pay)}${Object.entries(PAY).filter(p => p[0]).map(p => o(p[0], p[1], filter.pay)).join('')}</select></div><div id="res">${results()}</div>${sel ? `<div id="selbar" class="selbar">${selBar()}</div>` : ''}`;
}
const EVERY = { 1: 'Every month', 3: 'Every 3 months', 12: 'Every year' };
function vRepeat() {
  const rs = C.live(St.S.rules).map(r => { const n = C.occurrences(r, today).length, nx = C.occurrences(r, D.addDays(today, 800)).find(d => d > today); return { r, n, nx }; }), on = rs.filter(x => x.nx).sort((a, b) => a.nx.localeCompare(b.nx)), off = rs.filter(x => !x.nx), per = C.r2(on.reduce((a, x) => a + x.r.amount / x.r.every, 0));
  const row = ({ r, n, nx }) => `<button class="row" data-act="rule" data-id="${esc(r.id)}">${A.icon(catOf(r.cat))}<span class="grow">${esc(r.name)}<small>${EVERY[r.every]}${nx ? `, next on ${D.dShort(nx)}` : ', finished'}${r.times ? `, ${n} of ${r.times} paid` : ''}</small>${r.times ? `<span class="bar" style="--c:${catOf(r.cat).color}"><i style="width:${n / r.times * 100}%"></i></span>` : ''}</span><b>${f(r.amount)}</b></button>`;
  return `<div class="step"><h1>Repeating payments</h1><button class="btn" data-act="new-rule">Add one</button></div>${rs.length ? `<div class="mh"><h2>${on.length ? `About ${fr(per)} a month goes out on its own` : 'Nothing is repeating right now'}</h2></div><div class="cards two">${on.length ? card('Active', on.map(row).join('')) : ''}${off.length ? card('Finished', off.map(row).join('')) : ''}</div>` : `<div class="empty glass"><h2>EMIs, rent and subscriptions go here</h2>${sub('Add one once and the app records it every month, for as many months as you choose. Money for it is set aside from your limit first.')}<button class="btn" data-act="new-rule">Add your first</button></div>`}`;
}
function loanNote(x) {
  if (x.left < 0) return `${f(-x.left)} more than the ${f(x.total)} ${x.side === 'lent' ? 'you lent' : 'you borrowed'}`;
  if (x.left === 0) return `All ${f(x.total)} paid back, ${D.dShort(x.last)}`;
  return x.back ? `${f(x.back)} of ${f(x.total)} ${x.side === 'lent' ? 'back so far' : 'paid back so far'}` : `${x.side === 'lent' ? 'Lent' : 'Borrowed'} on ${D.dShort(x.since)}, nothing back yet`;
}
const LC = { lent: '#12a573', took: '#e0466b' }, loanBar = x => `<span class="bar" style="--c:${LC[x.side]}">${x.back > 0 ? `<i style="width:${Math.min(100, x.back / Math.max(x.total, 1) * 100)}%"></i>` : ''}</span>`;
const loanRow = x => `<button class="row" data-act="person" data-k="${esc(x.key)}">${A.icon({ id: 'loan', color: LC[x.side] })}<span class="grow">${x.left > 0 ? x.side === 'lent' ? `${esc(x.who)} owes you` : `You owe ${esc(x.who)}` : esc(x.who)}<small>${loanNote(x)}</small>${loanBar(x)}</span>${x.left > 0 ? `<b>${f(x.left)}</b>` : ''}</button>`;
function vLent() {
  const l = C.loans(St.S), a = l.open.filter(x => x.side === 'lent'), b = l.open.filter(x => x.side === 'took'), head = '<div class="step"><h1>Lent and borrowed</h1><button class="btn" data-act="loan">Add</button></div>';
  if (!l.all.length) return `${head}<div class="empty glass"><h2>Who owes whom?</h2>${sub('Add money you lend or borrow. Each time some of it is paid back, add that too, and you’ll always see what is left. It isn’t counted as spending.')}<button class="btn" data-act="loan">Add the first one</button>${sub('You can also say “Lent Rahul 500” or “Rahul ne 200 wapas kiye”.')}</div>`;
  return `${head}<div class="mh"><h2>${l.open.length ? `${plural(l.open.length, 'open balance')}` : 'Everything is paid back'}</h2><div><span class="sub">Owed to you</span><b class="num">${f(l.lent)}</b></div><div><span class="sub">You owe</span><b class="num">${f(l.took)}</b></div></div>
  <div class="cards two">${a.length ? card('Owed to you', a.map(loanRow).join('')) : ''}${b.length ? card('You owe', b.map(loanRow).join('')) : ''}${l.done.length ? card('Paid back in full', l.done.map(loanRow).join('')) : ''}</div>${sub('This is kept apart from your spending and your monthly limit.')}`;
}
function vSettings() {
  const s = St.S.meta, last = s.backupAt, opt = (v, t, c) => `<option value="${v}" ${v === c ? 'selected' : ''}>${t}</option>`, perm = 'Notification' in window ? Notification.permission : 'none';
  return `<div class="step"><h1>Settings</h1></div><div class="cards two">
  ${card('Monthly limit', sub(C.budgetOf(St.S, D.ym(today)) === null ? 'No limit set for this month.' : `${f(C.budgetOf(St.S, D.ym(today)))} for ${D.monthName(D.ym(today))}.`) + '<button class="btn ghost sm" data-act="budget">Change it</button>')}
  ${card('Logging', `<label class="fld">When I don’t say how I paid<select data-set="pay">${Object.entries(PAY).filter(p => p[0]).map(p => opt(p[0], p[1], s.pay)).join('')}</select></label><label class="fld">Subscriptions are paid with<select data-set="subPay">${Object.entries(PAY).filter(p => p[0]).map(p => opt(p[0], p[1], s.subPay)).join('')}</select></label><label class="fld">Voice language<select data-set="voice">${opt('en-IN', 'Hindi and English mix', s.voice)}${opt('hi-IN', 'Mostly Hindi', s.voice)}</select></label>${sub('Voice uses your browser’s speech service, which sends the recording to its provider to turn it into text.')}`)}
  ${Sync && !St.demo ? card('Phone and laptop', Sync.on ? `${sub(`Signed in as ${esc(Sync.email)}.`)}<p class="sub" id="syncst" role="status">${esc(syncText())}</p><div class="inl"><button class="btn sm" data-act="sync">Sync now</button><button class="btn ghost sm" data-act="sign-out">Sign out</button></div>` : `${sub('Sign in on both to see the same expenses everywhere. You can still log without internet, and it catches up later.')}<button class="btn sm" data-act="sign-in">Sign in to sync</button>`) : ''}
  ${card('Reminders', `<label class="chk"><input type="checkbox" data-set="remind" ${s.remind ? 'checked' : ''}>Remind me if I haven’t logged anything</label><label class="fld">Time<input type="time" data-set="remindAt" value="${esc(s.remindAt)}"></label>${sub(perm === 'denied' ? 'Notifications are blocked for this app in your browser. Allow them there first.' : 'For now this works only while the app is open. Reminders that arrive while it’s closed are planned for later.')}`)}
  ${card('Your categories', `<div class="tags">${C.live(St.S.cats).map(c => `<span style="--c:${esc(c.color)}">${esc(c.name)}<button data-act="cat-del" data-id="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">${A.X}</button></span>`).join('') || '<span class="sub">You’re using the built-in ones.</span>'}</div><form data-form="cat" class="inl"><input name="name" maxlength="24" required placeholder="New category" aria-label="New category name"><input type="color" name="color" value="#5b8def" aria-label="Colour"><button class="btn sm">Add</button></form>`)}
  ${card('Backup', sub(St.demo ? 'You’re looking at sample data, so there is nothing to back up.' : `${Sync?.on ? 'Your expenses are also saved online. A backup is an extra copy that you hold.' : 'Your expenses are saved only in this browser. Clearing its site data deletes them, so keep a backup.'} ${last ? `Last one: ${D.dShort(last)}.` : 'You haven’t made one yet.'}`) + (St.demo ? '' : '<div class="inl"><button class="btn sm" data-act="backup">Save a backup</button><button class="btn ghost sm" data-act="restore">Restore</button><button class="btn ghost sm" data-act="csv">Export for Excel</button></div><input type="file" id="file" accept=".json,application/json" hidden>'))}
  ${card('Sample data', St.demo ? sub('Your own expenses are untouched.') + '<button class="btn sm" data-act="demo-off">Go to my own tracker</button>' : sub('See the app full of made-up expenses. Your own stay separate.') + '<button class="btn ghost sm" data-act="demo-on">Look around with sample data</button>')}
  </div>`;
}
const VIEWS = { today: vToday, month: vMonth, year: vYear, expenses: vExpenses, repeat: vRepeat, lent: vLent, settings: vSettings }, TABS = [['today', 'Today'], ['month', 'Month'], ['year', 'Year'], ['expenses', 'Expenses'], ['repeat', 'Repeating'], ['lent', 'Lent']];
let lastView = '', picked = '';
const movedNote = () => `<section class="glass msg warn moved">${A.line('<path d="M4 12h15M13 6l6 6-6 6"/>')}<div><h2>The tracker has a new address</h2>${sub('Use the new one from now on. Anything saved here stays here.')}<div class="inl"><a class="btn sm" href="${HOME}">Open the new address</a></div></div></section>`;
function render() {
  const { v, a } = route(), keepQ = $('#q')?.value || '', same = lastView === location.hash, y = scrollY; document.body.dataset.v = v;
  app.innerHTML = `<header><a class="brand" href="#today">All-in-One <span>Expense Tracker</span></a><nav aria-label="Main">${TABS.map(t => `<a href="#${t[0]}" ${v === t[0] ? 'aria-current="page"' : ''}>${t[1]}</a>`).join('')}</nav><form data-form="log" class="log"><input id="q" autocomplete="off" enterkeyhint="done" placeholder="Try “Apple 150 by cash”" aria-label="Add an expense"><button type="button" class="mic" data-act="mic" aria-label="Add by voice">${A.MIC}</button></form><a class="ib gear" href="#settings" aria-label="Settings" ${v === 'settings' ? 'aria-current="page"' : ''}>${A.GEAR}</a></header>
  ${St.demo ? '<div class="demo">You’re looking at sample data.<button class="lnk" data-act="demo-off">Start my own</button></div>' : ''}${moved ? movedNote() : ''}${Sync?.status === 'expired' && !St.demo ? '<div class="demo">Syncing has stopped on this device.<button class="lnk" data-act="sign-in">Sign in again</button></div>' : ''}<main class="${same ? '' : 'in'}">${VIEWS[v](a)}</main>
  <nav class="dock" aria-label="Main">${TABS.slice(0, 2).map(t => `<a href="#${t[0]}" ${v === t[0] ? 'aria-current="page"' : ''}>${t[1]}</a>`).join('')}<button class="mic" data-act="mic" aria-label="Add by voice">${A.MIC}</button><a href="#year" ${v === 'year' ? 'aria-current="page"' : ''}>Year</a><button data-act="menu" ${['expenses', 'repeat', 'lent', 'settings'].includes(v) ? 'aria-current="page"' : ''}>More</button></nav>`;
  $('#q').value = keepQ; lastView = location.hash; scrollTo(0, same ? y : 0); document.title = v === 'today' ? 'All-in-One Expense Tracker' : `${{ month: 'Month', year: 'Year', expenses: 'Expenses', repeat: 'Repeating', lent: 'Lent and borrowed', settings: 'Settings' }[v]}, Expense Tracker`; $('#tip').style.display = 'none';
}

/* ---------- syncing ---------- */
const syncText = () => ({ busy: 'Syncing…', offline: 'No internet right now. Your changes are saved here and will sync later.', expired: 'Sign in again to carry on syncing.', error: 'Syncing isn’t working right now. Your changes are saved here, and it will try again.', skipped: 'Synced, except for an entry the online copy didn’t accept. It’s still saved here.' }[Sync.status] || (Sync.last ? `Last synced ${new Date(Sync.last).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.` : 'Not synced yet.'));
function syncLook() { const t = $('#syncst'); if (t) t.textContent = syncText(); if (Sync.status === 'expired') refresh(); }
/** Redraws after another device's changes arrive, without disturbing someone who is typing. */
function refresh() {
  const a = document.activeElement; if (a?.id === 'q') { const c = [a.selectionStart, a.selectionEnd]; render(); $('#q').focus(); $('#q').setSelectionRange(...c); return; }
  if (app.contains(a) && a.matches('input,select')) { a.addEventListener('blur', () => setTimeout(refresh), { once: true }); return; } render();
}
const openSignIn = () => open('Sign in to sync', `<form data-form="signin">${sub('Use the email and password you made for the tracker. You only do this once on each device.')}<label class="fld">Email<input name="email" type="email" autocomplete="username" required></label><label class="fld">Password<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn full">Sign in</button></form>`);
let syncT; const syncSoon = () => { if (Sync?.on) { clearTimeout(syncT); syncT = setTimeout(() => Sync.run(), 1500); } };
/** Waits for other devices' changes, but not for long, so the app never asks about days that were filled in elsewhere. */
const caughtUp = () => Sync?.on && !St.demo ? Promise.race([Sync.run(), new Promise(r => setTimeout(r, 4000))]) : null;

/* ---------- small helpers ---------- */
function toast(msg, back) { undo = back || null; const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${back ? '<button data-act="undo">Undo</button>' : ''}`; if (t.showPopover) { try { t.hidePopover(); } catch { /* not open */ } t.showPopover(); } requestAnimationFrame(() => { t.className = 'on'; }); clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; undo = null; }, back ? 8000 : 5000); }
/** Undo belongs to the data it came from, so it goes away when switching to or from sample data. */
const dropUndo = () => { undo = null; clearTimeout(toastT); $('#toast').className = ''; };
function act(fn, msg) { try { const u = St.change(fn); render(); if (msg) toast(msg, u); return true; } catch (e) { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'Not saved: this browser’s storage is full. Export a backup and free some space.' : 'Not saved. Something went wrong, so nothing was changed.'); return false; } }
function open(title, html, cls = '') { sheet.className = cls; sheet.innerHTML = `<div class="sh"><h2 id="sheet-title">${title}</h2><button class="ib" data-act="close" aria-label="Close">${A.X}</button></div>${html}`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const close = () => { if (sheet.open) sheet.close(); };
const amt = s => { const n = Number(String(s).replace(/[,\s₹]/g, '')); return n > 0 && n <= 1e8 ? C.r2(n) : null; };
const learn = (name, cat) => { const k = keyOf(name); if (!k || cat === 'est' || k === '__proto__') return; const g = guess(k, St.S.learned); if (!g.sure || g.cat !== cat) St.put('learned', k, { cat }); };
const chips = (sel, name = 'cat', skipEst = true) => `<div class="chips" role="radiogroup" aria-label="Category">${list().filter(c => !skipEst || c.id !== 'est' || sel === 'est').map(c => `<label style="--c:${c.color}"><input type="radio" name="${name}" value="${esc(c.id)}" ${c.id === sel ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}</div>`;
const pays = (sel, name = 'pay') => `<div class="chips" role="radiogroup" aria-label="Paid with">${Object.entries(PAY).filter(p => p[0] || sel === '').map(p => `<label><input type="radio" name="${name}" value="${p[0]}" ${p[0] === sel ? 'checked' : ''}><span>${p[1]}</span></label>`).join('')}</div>`;
const add = e => { const id = St.uid(); St.put('expenses', id, { date: e.date, name: e.name, amount: e.amount, cat: e.cat, pay: e.pay, ...(e.est ? { est: true } : {}), ...(e.note ? { note: e.note } : {}), ...(e.back ? { backWho: e.back.who, backAmt: e.amount, backGot: e.back.got ? today : undefined } : e.backWho ? { backWho: e.backWho, backAmt: e.backAmt, backGot: e.backGot } : {}), at: Date.now() }); started(e.date); return id; };
const started = d => { if (!St.S.meta.start || d < St.S.meta.start) St.S.meta.start = d; };

/* ---------- logging ---------- */
function handle(text) {
  const b = parseBack(text, { today, learned: St.S.learned });
  if (b) {
    b.items.forEach(i => { i.pay ||= payFor(i.name); });
    if (b.items.length > 1 && b.who) review(b.items.map(i => ({ ...i, back: b }))); else if (b.items.length === 1) { const i = b.items[0]; openEdit({ ...i, cat: i.cat === 'other' && !i.sure ? '' : i.cat, backWho: b.who, backAmt: i.amount, backGot: b.got ? today : '', backOn: true }); } else review(b.items); return true;
  }
  const loan = parseLoan(text, { today });
  // "Mom ne 200 wapas kiye" with no loan open, but something waiting to be paid back: show that instead.
  if (loan?.kind === 'back' && !(balance('back', loan.who)?.left > 0) && C.waiting(St.S).some(e => e.backWho.toLowerCase() === person(loan.who).toLowerCase())) { openOwed(person(loan.who)); return true; }
  if (loan) { openLoan(loan); return true; }
  const r = parse(text, { today, learned: St.S.learned }); r.items.forEach(i => { i.pay ||= payFor(i.name); });
  if (!r.items.length || !r.items.some(i => i.amount)) { openLog(false, text, 'I couldn’t find an amount. Add one, like “Apple 150”.'); return false; }
  if (r.repeat) { const i = r.items[0]; close(); openEdit({ ...i, every: r.repeat.every, times: r.repeat.times }); return true; }
  if (r.items.every(i => i.sure) && !r.split) { close(); return act(() => r.items.forEach(add), r.items.length === 1 ? `${r.items[0].name}, ${f(r.items[0].amount)} added to ${catOf(r.items[0].cat).name}${r.items[0].date !== today ? `, ${D.dShort(r.items[0].date)}` : ''}` : `${r.items.length} expenses added, ${f(C.total(r.items))}`); }
  review(r.items); return true;
}
function review(items) {
  draft = items; const one = items.length === 1;
  open(one && items[0].sure ? 'Is this right?' : one && items[0].name ? `Where should ${esc(items[0].name)} go?` : 'Check these', `<form data-form="review">${items[0].back ? sub(`${esc(items[0].back.who)} ${items[0].back.got ? 'has paid you back' : 'will pay you back'} for these.`) : ''}${items.map((i, n) => `<fieldset class="rv"><legend class="vh">Expense ${n + 1}</legend><div class="two2"><label class="fld">Name<input name="name${n}" value="${esc(i.name)}" maxlength="60" required></label><label class="fld">Amount (₹)<input name="amount${n}" value="${i.amount ?? ''}" inputmode="decimal" required></label></div>${i.sure ? '' : sub(i.cat === 'other' ? 'I’m not sure about the category. Pick one and I’ll remember it.' : `My suggestion is ${esc(catOf(i.cat).name)}. Your choice is remembered.`)}${chips(i.cat, 'cat' + n)}${one ? `<p class="lb">Paid with</p>${pays(i.pay, 'pay' + n)}` : ''}</fieldset>`).join('')}<p class="err" role="alert"></p><button class="btn full">${one ? 'Add it' : `Add ${items.length} expenses`}</button>${one && items[0].cat === 'other' ? '<button type="button" class="btn ghost full" data-act="loan-draft">It’s money I lent or borrowed</button>' : ''}</form>`);
}
function openLog(listen, text = '', note = '') {
  open('Add an expense', `<form data-form="log2" class="voice"><button type="button" class="mic xl" data-act="listen" aria-label="Start listening">${A.MIC}</button><p id="heard" class="sub" aria-live="polite">${esc(note || 'Tap and speak, or type below.')}</p><input id="q2" value="${esc(text)}" autocomplete="off" enterkeyhint="done" placeholder="Apple 150 by cash" aria-label="Expense"><button class="btn full">Add</button><button type="button" class="btn ghost full" data-act="new">Fill in a form instead</button><button type="button" class="btn ghost full" data-act="loan">Money lent or borrowed</button></form>`); if (listen) startVoice(); else { const i = $('#q2'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}
function stopVoice() { if (rec) { rec.onend = rec.onresult = rec.onerror = null; try { rec.abort(); } catch { /* already stopped */ } rec = null; } $('.mic.xl')?.classList.remove('live'); }
function startVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, say = t => { const h = $('#heard'); if (h) h.textContent = t; };
  if (!SR) { say('This browser can’t listen. Type it here, or open the app in Chrome.'); $('#q2').focus(); return; }
  stopVoice(); const r = rec = new SR(); let final = '', err = ''; r.lang = St.S.meta.voice; r.interimResults = true; r.maxAlternatives = 1;
  r.onresult = e => { const t = [...e.results].map(x => x[0].transcript).join(' ').trim(); if ($('#q2')) $('#q2').value = t; if ([...e.results].every(x => x.isFinal)) final = t; };
  r.onerror = e => { err = { 'not-allowed': 'The microphone is blocked. Allow it for this page in your browser, or type instead.', 'service-not-allowed': 'Voice isn’t available in this browser. Type it, or use Chrome.', 'no-speech': 'I didn’t hear anything. Tap to try again.', network: 'Voice needs the internet. You can still type.', 'audio-capture': 'No microphone was found. You can type instead.' }[e.error] || 'Voice stopped. Tap to try again, or type.'; };
  r.onend = () => { rec = null; $('.mic.xl')?.classList.remove('live'); if (!$('#q2')) return; const t = final || $('#q2').value.trim(); if (t && !err) handle(t); else say(err || 'I didn’t hear anything. Tap to try again.'); };
  try { r.start(); $('.mic.xl').classList.add('live'); say('Listening… say “Chai 20 cash”.'); } catch { rec = null; say('Voice couldn’t start. Type it instead.'); }
}
function openEdit(e = {}, ruleOnly = false) {
  const isNew = !e.id, x = { name: '', amount: '', cat: '', pay: St.S.meta.pay, date: today, every: ruleOnly ? 1 : 0, times: null, ...e }; draft = { ...x, touched: !!x.cat, payTouched: !isNew || !!e.pay, ruleOnly };
  open(isNew ? ruleOnly ? 'Add a repeating payment' : 'Add an expense' : 'Edit expense', `<form data-form="edit"><label class="amt">₹<input name="amount" inputmode="decimal" value="${x.amount}" placeholder="0" aria-label="Amount" required></label><label class="fld">What was it?<input name="name" value="${esc(x.name)}" maxlength="60" required autocomplete="off"></label><p class="lb">Category</p>${chips(x.cat, 'cat', !x.est)}<p class="lb">Paid with</p>${pays(x.pay)}<div class="two2"><label class="fld">${ruleOnly ? 'First payment' : 'Date'}<input type="date" name="date" value="${x.date}" ${ruleOnly ? '' : `max="${today}"`} required></label>${x.ruleId ? '' : `<label class="fld">Repeats<select name="every">${ruleOnly ? '' : '<option value="0">No</option>'}${Object.entries(EVERY).map(([k, t]) => `<option value="${k}" ${+k === x.every ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}</div>${x.ruleId ? sub('This was added by a repeating payment. Changes here affect only this one.') : `<label class="fld" id="times" ${x.every ? '' : 'hidden'}>How many payments in all, including this one<input name="times" inputmode="numeric" value="${x.times ?? ''}" placeholder="Leave empty to continue until you stop it"></label>`}<label class="fld">Note (optional)<input name="note" value="${esc(x.note || '')}" maxlength="140"></label>${ruleOnly ? '' : backFields(x)}<p class="err" role="alert"></p><button class="btn full">Save</button>${isNew ? '' : `<div class="inl">${x.ruleId && St.S.rules[x.ruleId] ? `<button type="button" class="btn ghost" data-act="rule" data-id="${esc(x.ruleId)}">See the repeating payment</button>` : ''}<button type="button" class="btn ghost" data-act="del" data-id="${esc(x.id)}">Delete</button></div>`}</form>`);
  if (isNew && !x.amount) $('[name=amount]', sheet).focus();
}
/** "Someone is paying me back", inside the expense form. */
const backWhoField = who => { const names = [...new Map(['Mom', 'Dad', ...C.live(St.S.expenses).map(e => e.backWho).filter(Boolean)].map(n => [n.toLowerCase(), n])).values()].slice(0, 6); return `<label class="fld">Who?<input name="backWho" value="${esc(who)}" maxlength="40" autocomplete="off" placeholder="Mom"></label><div class="inl">${names.map(n => `<button type="button" class="btn ghost sm" data-act="back-who" data-w="${esc(n)}">${esc(n)}</button>`).join('')}</div>`; };
const backState = got => `<div class="chips" role="radiogroup" aria-label="Have you got the money?"><label><input type="radio" name="backGot" value="" ${got ? '' : 'checked'}><span>Still waiting</span></label><label><input type="radio" name="backGot" value="1" ${got ? 'checked' : ''}><span>Got it</span></label></div>`;
function backFields(x) {
  const on = !!(x.backWho || x.backOn), part = x.id && x.backAmt && x.backAmt !== x.amount;
  return `<div id="backbox" ${x.every ? 'hidden' : ''}><label class="chk"><input type="checkbox" name="back" ${on ? 'checked' : ''}>Someone is paying me back</label><div id="backin" ${on ? '' : 'hidden'}>${backWhoField(x.backWho || '')}${part ? `<label class="fld">How much?<input name="backAmt" inputmode="decimal" value="${x.backAmt}" placeholder="All of it"></label>` : ''}${backState(x.backGot)}${sub('It counts as your spending until you get the money.')}</div></div>`;
}
function openPaidBack() {
  const l = ticked(); if (!l.length) return; const fresh = l.filter(e => !e.backWho), old = l.length - fresh.length;
  open('Paid back', `<form data-form="paidback"><p class="num mid">${f(toCome(l))}</p>${sub(`${plural(l.length, 'expense')}: ${esc(l.slice(0, 4).map(e => e.name).join(', '))}${l.length > 4 ? ` and ${l.length - 4} more` : ''}.`)}${fresh.length ? backWhoField('') : ''}${backState(true)}${old && fresh.length ? sub(`${old} of these ${old === 1 ? 'is' : 'are'} already waiting for someone, and ${old === 1 ? 'keeps' : 'keep'} that name.`) : ''}<p class="err" role="alert"></p><button class="btn full">Save</button></form>`);
}
function openOwed(who) { const l = C.waiting(St.S).filter(e => !who || e.backWho.toLowerCase() === who.toLowerCase()); if (!l.length) return close(); open(who ? `${esc(who)} still has to pay you` : 'To get back', `<div data-owed="${esc(who || '')}"><p class="num mid">${f(C.owedBack(l))}</p>${l.map(backRow).join('')}</div>`); }
const KIND = { lent: 'I lent money', back: 'They paid me back', took: 'I borrowed money', paid: 'I paid it back' };
const openLoans = () => C.loans(St.S).open, without = id => id ? { loans: { ...St.S.loans, [id]: { ...St.S.loans[id], del: true } } } : St.S;
const balance = (kind, who, id) => C.loans(without(id)).all.find(x => x.key === C.loanKey(C.sideOf(kind), who));
function openLoan(e = {}) {
  const x = { kind: 'lent', who: '', amount: '', date: today, note: '', ...e }, people = [...new Map(C.loans(St.S).all.map(p => [p.who.toLowerCase(), p.who])).values()];
  open(e.id ? 'Edit this entry' : 'Lent or borrowed', `<form data-form="loan" data-id="${esc(e.id || '')}"><div class="chips" role="radiogroup" aria-label="What happened">${Object.entries(KIND).map(([k, t]) => `<label><input type="radio" name="kind" value="${k}" ${k === x.kind ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><label class="amt">₹<input name="amount" inputmode="decimal" value="${x.amount ?? ''}" placeholder="0" aria-label="Amount" required></label><label class="fld">Who?<input name="who" value="${esc(x.who)}" maxlength="40" required autocomplete="off" list="people" placeholder="Rahul"></label><datalist id="people">${people.map(p => `<option value="${esc(p)}">`).join('')}</datalist><div id="owing"></div><div class="two2"><label class="fld">Date<input type="date" name="date" value="${x.date}" max="${today}" required></label><label class="fld">Note (optional)<input name="note" value="${esc(x.note || '')}" maxlength="140"></label></div><p class="err" role="alert"></p><button class="btn full">Save</button>${e.id ? `<button type="button" class="btn ghost full" data-act="loan-del" data-id="${esc(e.id)}">Delete</button>` : ''}</form>`);
  owing(); if (!x.amount) $('[name=amount]', sheet).focus(); else if (!x.who) $('[name=who]', sheet).focus();
}
/** While paying back, shows what is still open: for the person typed, or a choice of people. */
function owing() {
  const form = $('form[data-form=loan]', sheet), k = form.elements.kind.value, who = val(form, 'who'), box = $('#owing'); if (k !== 'back' && k !== 'paid') { box.innerHTML = ''; return; }
  const b = who && balance(k, who, form.dataset.id), side = C.sideOf(k);
  if (b?.left > 0) { box.innerHTML = `<div class="inl"><span class="sub">${side === 'lent' ? `${esc(b.who)} still owes you` : `You still owe ${esc(b.who)}`} ${f(b.left)}.</span><button type="button" class="btn ghost sm" data-act="sug" data-a="${b.left}">All of it</button></div>`; return; }
  const l = openLoans().filter(p => p.side === side); box.innerHTML = l.length ? `<div class="inl">${l.map(p => `<button type="button" class="btn ghost sm" data-act="who" data-w="${esc(p.who)}">${esc(p.who)}, ${f(p.left)}</button>`).join('')}</div>` : '';
}
function openPerson(key) {
  const x = C.loans(St.S).all.find(p => p.key === key); if (!x) return close(); const mine = x.side === 'lent';
  open(x.left > 0 ? mine ? `${esc(x.who)} owes you` : `You owe ${esc(x.who)}` : esc(x.who), `<p class="num mid">${f(Math.max(0, x.left))}</p>${sub(loanNote(x))}${loanBar(x)}<div class="inl">${x.left > 0 ? `<button class="btn" data-act="loan" data-kind="${mine ? 'back' : 'paid'}" data-w="${esc(x.who)}">${mine ? 'Got money back' : 'I paid some back'}</button>` : ''}<button class="btn ghost" data-act="loan" data-kind="${x.side}" data-w="${esc(x.who)}">${mine ? 'Lent more' : 'Borrowed more'}</button></div><p class="lb">History</p>${x.list.map(e => `<button class="row" data-act="loan-edit" data-id="${esc(e.id)}"><span class="grow">${{ lent: 'You lent', back: 'Paid you back', took: 'You borrowed', paid: 'You paid back' }[e.kind]}<small>${D.dShort(e.date)} ${e.date.slice(0, 4)}${e.note ? `, ${esc(e.note)}` : ''}</small></span><b>${f(e.amount)}</b></button>`).join('')}`);
}
function openRule(id) {
  const r = St.S.rules[id]; if (!r || r.del) return; const paid = C.occurrences(r, today).length, on = C.occurrences(r, D.addDays(today, 800)).some(d => d > today);
  open(esc(r.name), `<form data-form="rule" data-id="${esc(id)}">${sub(`${EVERY[r.every]} since ${D.dShort(r.start)} ${r.start.slice(0, 4)}. ${plural(paid, 'payment')} so far.`)}<label class="fld">Name<input name="name" value="${esc(r.name)}" maxlength="60" required></label><label class="fld">Amount for future payments (₹)<input name="amount" inputmode="decimal" value="${r.amount}" required></label><p class="lb">Category</p>${chips(r.cat)}<p class="lb">Paid with</p>${pays(r.pay)}<label class="fld">How many payments in all<input name="times" inputmode="numeric" value="${r.times ?? ''}" placeholder="Until I stop it"></label><p class="err" role="alert"></p><button class="btn full">Save</button><div class="inl">${on ? `<button type="button" class="btn ghost" data-act="rule-stop" data-id="${esc(id)}">Stop from now on</button>` : ''}</div>${sub('Payments already recorded stay as they are.')}</form>`);
}
function openBudget(first) {
  const m = D.ym(today), cur = C.budgetOf(St.S, m), prev = C.budgetOf(St.S, D.addMonths(m, -1)), u = C.usual(St.S, today), nm = D.monthName(m), late = (!St.S.meta.start || D.ym(St.S.meta.start) === m) && D.dayNo(St.S.meta.start || today) > 1, sug = [...new Set([prev, u && Math.ceil(u / 500) * 500].filter(Boolean))];
  St.S.meta.asked = today; try { St.save(); } catch { /* only a reminder flag */ }
  open(first ? 'Welcome to your tracker' : cur === null ? `Set your limit for ${nm}` : `Your limit for ${nm}`, `<form data-form="budget">${sub(late ? `How much do you want to spend at most from ${D.dShort(St.S.meta.start || today)} to ${D.daysIn(m)} ${nm}? Include any bills and EMIs due in that time.` : 'The most you want to spend this month, including bills and EMIs. I’ll set those aside first.')}<label class="amt">₹<input name="amount" inputmode="decimal" value="${cur ?? prev ?? ''}" placeholder="20000" aria-label="Limit" required></label>${sug.length ? `<div class="inl">${sug.map(s => `<button type="button" class="btn ghost sm" data-act="sug" data-a="${s}">${f(s)}${s === prev ? ', same as last month' : ', your usual'}</button>`).join('')}</div>` : ''}<p class="err" role="alert"></p><button class="btn full">${first ? 'Start tracking' : 'Save limit'}</button>${first ? '<button type="button" class="btn ghost full" data-act="demo-on">Look around with sample data first</button>' : ''}${first && Sync && !Sync.on ? '<button type="button" class="btn ghost full" data-act="sign-in">I already use it on another device</button>' : ''}</form>`); $('[name=amount]', sheet).select();
}
function openCatch() {
  const all = C.emptyDays(St.S, today), days = all.slice(-14); if (!days.length) return close();
  open('Welcome back', `${sub(`${plural(all.length, 'day')} ${all.length === 1 ? 'has' : 'have'} nothing logged. A rough amount is fine, and you can skip any of them.${all.length > 14 ? ' Here are the latest 14.' : ''}`)}<div class="days">${days.map(d => `<form class="glass day" data-form="day" data-id="${d}"><h3>${D.dLong(d)}</h3><button type="button" class="btn ghost full" data-act="zero" data-id="${d}">Spent nothing</button><div class="inl nw"><input name="amount" inputmode="decimal" placeholder="Roughly ₹" aria-label="Rough amount for ${D.dLong(d)}" required><button class="btn sm">Save</button></div><button type="button" class="lnk" data-act="new" data-d="${d}">Add exact expenses</button><p class="err" role="alert"></p></form>`).join('')}</div><button class="btn full" data-act="skip">${days.length === 1 ? 'Skip this day' : 'Skip the rest'}</button>`, 'wide-sheet');
}

/* ---------- actions ---------- */
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const backToCatch = () => { if (C.emptyDays(St.S, today).length) openCatch(); else close(); };
const ACTS = {
  close, 'sign-in': () => openSignIn(), 'sign-out': async () => { await Sync.signOut(); render(); toast('Signed out. Your expenses are still on this device.'); }, sync: async () => { await Sync.run(); toast(syncText()); },
  mic: () => openLog(true), listen: () => rec ? rec.stop() : startVoice(), new: d => { stopVoice(); openEdit({ ...(d.d && { date: d.d }), ...(d.c && { cat: d.c }) }); }, 'new-rule': () => openEdit({}, true),
  edit: d => { const e = St.S.expenses[d.id]; if (e && !e.del) openEdit(e); }, rule: d => openRule(d.id), budget: () => openBudget(), catch: openCatch,
  undo: () => { const u = undo; if (u) { try { u(); toast('Undone'); } catch { toast('That couldn’t be undone.'); } render(); } },
  'pick-on': () => { sel = new Set(); render(); }, 'pick-off': () => { sel = null; render(); }, 'paid-back': () => openPaidBack(),
  pick: d => { const on = !sel.delete(d.id); if (on) sel.add(d.id); $(`.pick[data-id="${CSS.escape(d.id)}"]`)?.setAttribute('aria-checked', on); showBar(); },
  'pick-all': () => { const all = found().filter(e => !e.backGot), full = all.every(e => sel.has(e.id)); all.forEach(e => full ? sel.delete(e.id) : sel.add(e.id)); $('#res').innerHTML = results(); showBar(); },
  owed: () => openOwed(), 'back-who': d => { $('[name=backWho]', sheet).value = d.w; },
  got: d => { const e = St.S.expenses[d.id], o = $('[data-owed]', sheet), again = sheet.open && o; if (!e || e.del) return; act(() => St.put('expenses', d.id, { backGot: today }), `Got ${f(e.backAmt)} from ${e.backWho}. It’s off your spending.`); if (again) openOwed(o.dataset.owed); },
  del: d => { const e = St.S.expenses[d.id]; close(); act(() => St.drop('expenses', d.id), `${e.name} deleted`); },
  'rule-stop': d => { const r = St.S.rules[d.id]; close(); act(() => St.put('rules', d.id, { stopped: today }), `${r.name} won’t repeat any more`); },
  fav: d => { const e = { name: d.n, cat: d.c, amount: +d.a, pay: d.p || St.S.meta.pay, date: today }; if (d.ask) openEdit(e); else act(() => add(e), `${e.name}, ${f(e.amount)} added`); },
  zero: d => { if (act(() => { St.put('marks', d.id, { k: 'zero' }); started(d.id); })) backToCatch(); }, 'zero-today': () => act(() => { St.put('marks', today, { k: 'zero' }); started(today); }, 'Marked as a no-spend day'),
  skip: () => { const all = C.emptyDays(St.S, today); close(); act(() => all.forEach(d => St.put('marks', d, { k: 'skip' })), all.length === 1 ? 'Day skipped. It’s left out of your averages.' : 'Days skipped. They’re left out of your averages.'); },
  cat: d => { const { v, a } = route(); filter = { q: '', cat: d.id, pay: '', m: v === 'year' ? (a || today.slice(0, 4)) : v === 'month' ? (a || D.ym(today)) : D.ym(today) }; shown = 150; go('expenses'); },
  paid: d => { filter = { q: '', cat: '', pay: d.p, m: D.ym(today) }; shown = 150; go('expenses'); },
  loan: d => { stopVoice(); openLoan({ ...(d.kind && { kind: d.kind }), ...(d.w && { who: d.w }) }); }, person: d => openPerson(d.k), 'go-lent': () => go('lent'),
  'loan-draft': () => { const i = draft?.[0]; if (i) openLoan({ who: i.name, amount: i.amount, date: i.date }); }, 'loan-edit': d => { const e = St.S.loans[d.id]; if (e && !e.del) openLoan(e); },
  'loan-del': d => { close(); act(() => St.drop('loans', d.id), 'Entry deleted'); }, who: d => { $('[name=who]', sheet).value = d.w; owing(); },
  day: d => { if (d.id > today) return; const l = C.live(St.S.expenses).filter(e => e.date === d.id).sort(C.byDate); open(D.dLong(d.id), `${l.length ? `<p class="num mid">${f(C.total(l))}</p>${l.map(e => exRow(e)).join('')}` : sub(St.S.marks[d.id]?.k === 'zero' ? 'A no-spend day.' : 'Nothing logged.')}<button class="btn full" data-act="new" data-d="${d.id}">Add an expense for this day</button>`); },
  'open-month': d => { if (d.id <= D.ym(today)) go('month/' + d.id); }, 'pick-month': d => { picked = d.id; render(); }, 'open-year': d => go('year/' + d.id), more: () => { shown += 300; $('#res').innerHTML = results(); if (sel) showBar(); },
  menu: () => open('More', `<div class="menu"><a href="#expenses">All expenses</a><a href="#repeat">Repeating payments</a><a href="#lent">Lent and borrowed</a><a href="#settings">Settings and backup</a></div>`), sug: d => { $('[name=amount]', sheet).value = d.a; },
  'cat-del': d => { const used = C.live(St.S.expenses).some(e => e.cat === d.id) || C.live(St.S.rules).some(r => r.cat === d.id); if (used) toast('Some expenses still use this category. Move them first.'); else act(() => St.drop('cats', d.id), 'Category removed'); },
  backup: () => { download(`expense-backup-${today}.json`, St.exportJson(), 'application/json'); act(() => { St.S.meta.backupAt = today; }); toast('Backup saved to your downloads'); }, restore: () => $('#file').click(),
  csv: () => download(`expenses-${today}.csv`, St.csv(id => catOf(id).name), 'text/csv'),
  'demo-on': () => { close(); dropUndo(); St.setDemo(true); if (!C.live(St.S.expenses).length || St.S.meta.lastOpen !== today) { Object.assign(St.S, demoData(today)); St.save(); } history.replaceState(null, '', '#today'); render(); },
  'demo-off': () => { dropUndo(); St.setDemo(false); St.clearDemo(); history.replaceState(null, '', '#today'); render(); hello(); syncSoon(); },
};
const fail = (form, msg) => { $('.err', form).textContent = msg; return false; }, val = (form, n) => (form.elements[n]?.value ?? '').trim();
const count = s => { if (!s) return null; const n = Number(s); return Number.isInteger(n) && n >= 1 && n <= 600 ? n : NaN; };
const FORMS = {
  signin: async form => { const b = $('.btn', form); if (b.disabled) return; b.disabled = true; b.textContent = 'Signing in…'; try { await Sync.signIn(val(form, 'email'), form.elements.password.value); close(); render(); toast(Sync.status === 'ok' ? 'This device is now in sync' : syncText()); hello(); } catch (e) { fail(form, e.message); b.disabled = false; b.textContent = 'Sign in'; } },
  log: form => { const i = $('#q'), t = i.value.trim(); if (!t) return i.focus(); i.value = ''; if (!handle(t)) return; }, log2: () => { stopVoice(); const t = $('#q2').value.trim(); if (t) handle(t); else $('#q2').focus(); },
  review: form => { const out = draft.map((i, n) => ({ ...i, name: val(form, 'name' + n), amount: amt(val(form, 'amount' + n)), cat: form.elements['cat' + n].value, pay: form.elements['pay' + n]?.value ?? i.pay })); if (out.some(i => !i.amount)) return fail(form, 'Enter an amount above zero.'); if (out.some(i => !i.name)) return fail(form, 'Give it a name.'); close(); act(() => out.forEach(i => { add(i); learn(i.name, i.cat); }), out.length === 1 ? `${out[0].name}, ${f(out[0].amount)} added to ${catOf(out[0].cat).name}` : `${out.length} expenses added, ${f(C.total(out))}`); },
  edit: form => {
    const a = amt(val(form, 'amount')), name = val(form, 'name'), cat = form.elements.cat.value, pay = form.elements.pay.value, date = val(form, 'date'), every = +(form.elements.every?.value || 0), times = every ? count(val(form, 'times')) : null, note = val(form, 'note'), d = draft, hasBack = !every && form.elements.back?.checked, bw = hasBack ? person(val(form, 'backWho')) : '', ba = hasBack ? val(form, 'backAmt') ? amt(val(form, 'backAmt')) : a : null, got = hasBack && !!form.elements.backGot.value;
    const back = hasBack ? { backWho: bw, backAmt: ba, backGot: got ? d.backGot || today : undefined } : { backWho: undefined, backAmt: undefined, backGot: undefined };
    if (!a) return fail(form, 'Enter an amount above zero.'); if (!name) return fail(form, 'Say what it was.'); if (!cat) return fail(form, 'Pick a category.'); if (!D.isDate(date)) return fail(form, 'Pick a date.'); if (!every && date > today) return fail(form, 'Pick today or an earlier date. Only repeating payments can start later.'); if (Number.isNaN(times)) return fail(form, 'Enter a whole number of payments, or leave it empty.');
    if (hasBack && !bw) return fail(form, 'Say who is paying you back.'); if (hasBack && !ba) return fail(form, 'Enter how much you’ll get back, or leave it empty for all of it.'); if (hasBack && ba > a) return fail(form, `They can’t pay back more than the ${f(a)} you spent.`);
    close();
    act(() => { learn(name, cat); if (every) { if (d.id) St.drop('expenses', d.id); const id = St.uid(); St.put('rules', id, { name, amount: a, cat, pay, start: date, every, times }); started(date < today ? date : today); } else if (d.id) { St.put('expenses', d.id, { name, amount: a, cat, pay, date, note, est: d.est && cat === 'est' ? true : undefined, ...back }); started(date); } else add({ name, amount: a, cat, pay, date, note, ...back }); }, every ? `${name} will repeat${times ? ` for ${plural(times, 'payment')}` : ''}` : d.id ? 'Changes saved' : `${name}, ${f(a)} added`);
  },
  paidback: form => {
    const l = ticked(), got = !!form.elements.backGot.value, fresh = l.filter(e => !e.backWho), who = fresh.length ? person(val(form, 'backWho')) : ''; if (!l.length) { sel = null; close(); return render(); }
    if (fresh.length && !who) return fail(form, 'Say who is paying you back.'); close(); const was = sel; sel = null;
    if (!act(() => l.forEach(e => { if (!e.backWho) St.put('expenses', e.id, { backWho: who, backAmt: e.amount, backGot: got ? today : undefined }); else if (got) St.put('expenses', e.id, { backGot: today }); }), got ? `${plural(l.length, 'expense')} paid back. ${l.length === 1 ? 'It’s' : 'They’re'} off your spending.` : `${plural(l.length, 'expense')} waiting to be paid back`)) { sel = was; render(); }
  },
  loan: form => {
    const a = amt(val(form, 'amount')), kind = form.elements.kind.value, typed = val(form, 'who').replace(/\s+/g, ' '), date = val(form, 'date'), id = form.dataset.id, b = typed && balance(kind, typed, id), who = b ? b.who : typed, side = C.sideOf(kind);
    if (!a) return fail(form, 'Enter an amount above zero.'); if (!who) return fail(form, 'Say who it was.'); if (!D.isDate(date) || date > today) return fail(form, 'Pick today or an earlier date.');
    if (kind !== side && !(b?.left > 0)) return fail(form, side === 'lent' ? `There’s no open loan to ${who}. Add the money you lent first.` : `There’s nothing open that you borrowed from ${who}. Add that first.`);
    if (kind !== side && a > b.left) return fail(form, side === 'lent' ? `${who} only owes you ${f(b.left)}.` : `You only owe ${who} ${f(b.left)}.`);
    close(); const left = kind === side ? 0 : C.r2(b.left - a);
    act(() => St.put('loans', id || St.uid(), { kind, who, amount: a, date, note: val(form, 'note'), at: St.S.loans[id]?.at ?? Date.now() }), id ? 'Changes saved' : kind === 'lent' ? `${f(a)} lent to ${who}` : kind === 'took' ? `${f(a)} borrowed from ${who}` : left ? `${f(a)} paid back, ${f(left)} still to go` : side === 'lent' ? `${who} has paid you back in full` : `You’ve paid ${who} back in full`);
  },
  rule: form => { const id = form.dataset.id, a = amt(val(form, 'amount')), name = val(form, 'name'), times = count(val(form, 'times')), paid = C.occurrences(St.S.rules[id], today).length; if (!a) return fail(form, 'Enter an amount above zero.'); if (!name) return fail(form, 'Give it a name.'); if (Number.isNaN(times)) return fail(form, 'Enter a whole number of payments, or leave it empty.'); if (times && times < paid) return fail(form, `${plural(paid, 'payment')} already happened, so it can’t be fewer.`); close(); act(() => St.put('rules', id, { name, amount: a, cat: form.elements.cat.value, pay: form.elements.pay.value, times }), 'Changes saved'); },
  budget: form => { const a = amt(val(form, 'amount')); if (!a) return fail(form, 'Enter an amount above zero.'); close(); act(() => { St.put('budgets', D.ym(today), { amount: a }); started(today); }); toast(`Limit set to ${f(a)}`); navigator.storage?.persist?.(); },
  day: form => { const a = amt(val(form, 'amount')), d = form.dataset.id; if (!a) return fail(form, 'Enter an amount above zero.'); if (act(() => add({ date: d, name: 'Rough estimate', amount: a, cat: 'est', pay: '', est: true }))) backToCatch(); },
  cat: form => { const name = val(form, 'name'); if (!name) return; if (list().some(c => c.name.toLowerCase() === name.toLowerCase())) return toast('You already have that category.'); act(() => St.put('cats', 'c' + St.uid(), { name, short: name, color: form.elements.color.value }), `${name} added`); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { ACTS[b.dataset.act]?.(b.dataset); return; } if (e.target === sheet) { const r = sheet.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } if (e.target.closest('.menu a')) close(); });
document.addEventListener('submit', e => { const k = e.target.dataset.form; if (k) { e.preventDefault(); FORMS[k](e.target); } });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'fq') { filter.q = t.value; shown = 150; $('#res').innerHTML = results(); if (sel) showBar(); }
  if (t.closest('form[data-form=loan]') && ['who', 'kind'].includes(t.name)) owing();
  const form = t.closest('form[data-form=edit]'); if (!form) return;
  if (t.name === 'pay') draft.payTouched = true; if (t.name === 'name' && !draft.payTouched) { const p = payFor(t.value); form.querySelectorAll('[name=pay]').forEach(r => { r.checked = r.value === p; }); }
  if (t.name === 'cat') draft.touched = true; if (t.name === 'every') { $('#times').hidden = t.value === '0'; if ($('#backbox')) $('#backbox').hidden = t.value !== '0'; } if (t.name === 'back') { $('#backin').hidden = !t.checked; if (t.checked) $('[name=backWho]', sheet).focus(); }
  if (t.name === 'name' && !draft.touched) { const g = guess(keyOf(t.value), St.S.learned); form.querySelectorAll('[name=cat]').forEach(r => { r.checked = g.cat !== 'other' && r.value === g.cat; }); }
});
document.addEventListener('change', async e => {
  const t = e.target, k = { fm: 'm', fc: 'cat', fp: 'pay' }[t.id]; if (k) { filter[k] = t.value; shown = 150; $('#res').innerHTML = results(); if (sel) showBar(); return; }
  if (t.id === 'file' && t.files[0]) { const txt = await t.files[0].text(); try { const n = St.importJson(txt); render(); toast(n ? `Restored ${plural(n, 'record')}` : 'Everything in that backup is already here'); } catch (x) { toast(x.message); } t.value = ''; return; }
  if (t.dataset.set) { let v = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.set === 'remind' && v) { if (!('Notification' in window) || await Notification.requestPermission() !== 'granted') { v = false; toast('Notifications weren’t allowed, so reminders stay off.'); } } if (t.dataset.set === 'remindAt' && !v) return; act(() => { if (['pay', 'subPay'].includes(t.dataset.set)) St.pref(t.dataset.set, v); else St.S.meta[t.dataset.set] = v; }); }
});
// The browser reports a close a moment later, when another form may already be open.
sheet.addEventListener('close', () => { if (!sheet.open) { stopVoice(); draft = null; } });
const tip = $('#tip'); document.addEventListener('pointermove', e => { const t = e.pointerType === 'mouse' && e.target.closest?.('[data-t]'); tip.style.display = t ? 'block' : 'none'; if (t) { tip.textContent = t.dataset.t; tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = Math.min(e.clientY + 18, innerHeight - 50) + 'px'; } });
addEventListener('hashchange', () => { close(); sel = null; render(); });
// Press and hold an expense on the Expenses page to start selecting.
let hold, held = false; const stopHold = () => clearTimeout(hold);
document.addEventListener('pointerdown', e => { held = false; stopHold(); const b = e.button === 0 && !sel && e.target.closest?.('#res [data-act=edit]'); if (!b) return; const x = e.clientX, y = e.clientY; hold = setTimeout(() => { held = true; sel = new Set(St.S.expenses[b.dataset.id]?.backGot ? [] : [b.dataset.id]); navigator.vibrate?.(15); render(); }, 500); const move = m => { if (Math.hypot(m.clientX - x, m.clientY - y) > 10) stopHold(); }; document.addEventListener('pointermove', move); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { stopHold(); document.removeEventListener('pointermove', move); }, { once: true }); });
document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest?.('#res .row') && (sel || held)) e.preventDefault(); });
addEventListener('storage', () => { if (St.changedElsewhere()) { St.load(); render(); } });

/* ---------- start, new day, reminders ---------- */
function hello() {
  const m = St.S.meta, first = !m.start, away = m.lastOpen && D.diffDays(m.lastOpen, today) > 1; let n = [];
  try { n = St.settle(today); m.lastOpen = today; St.save(); } catch { toast('This browser won’t let the app save. Check its storage or private mode.'); }
  if (n.length) { render(); toast(n.length === 1 ? `${n[0].name}, ${f(n[0].amount)} was added automatically` : `${n.length} repeating payments were added automatically`); }
  if (sheet.open || moved) return; if (first) openBudget(true); else if (away && C.emptyDays(St.S, today).length) openCatch(); else if (C.budgetOf(St.S, D.ym(today)) === null && m.asked !== today) openBudget();
}
async function tick() {
  const n = D.iso(new Date()); if (n !== today) { today = n; if (St.changedElsewhere()) St.load(); render(); await caughtUp(); hello(); }
  const m = St.S.meta, now = new Date().toTimeString().slice(0, 5); if (St.demo || !m.remind || !('Notification' in window) || Notification.permission !== 'granted') return;
  const say = async (flag, title, body) => { if (m[flag] === today) return; m[flag] = today; St.save(); const r = await navigator.serviceWorker?.getRegistration(); if (r) r.showNotification(title, { body, icon: 'icon-192.png', tag: flag }); else new Notification(title, { body }); };
  if (D.dayNo(today) === 1 && C.budgetOf(St.S, D.ym(today)) === null) await say('saidLimit', 'It’s the first of the month', 'Set your monthly limit.');
  if (now >= m.remindAt && !C.live(St.S.expenses).some(e => e.date === today && !e.ruleId) && St.S.marks[today]?.k !== 'zero') await say('saidLog', 'Spent anything today?', 'It takes a few seconds to log.');
}
St.load(); render(); if (Sync) St.hooks.saved = syncSoon; if (Sync?.on && !St.demo) caughtUp().then(hello); else hello(); if (St.broken) toast('Your saved data couldn’t be read. A copy was kept, and you can restore a backup in Settings.');
if (new URLSearchParams(location.search).has('mic')) openLog(true);
setInterval(tick, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); syncSoon(); } });
if (Sync) { addEventListener('online', syncSoon); setInterval(() => { if (!document.hidden) Sync.run(); }, 60000); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
