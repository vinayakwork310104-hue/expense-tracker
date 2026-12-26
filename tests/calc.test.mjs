import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../app/js/calc.js'; import * as D from '../app/js/dates.js';
let n = 0; const mk = (o = {}) => ({ expenses: {}, rules: {}, budgets: {}, marks: {}, learned: {}, cats: {}, meta: { start: '2026-01-01' }, ...o });
const add = (S, date, amount, o = {}) => { const id = 'e' + n++; S.expenses[id] = { id, date, amount, name: 'X', cat: 'eat', pay: 'upi', at: n, ...o }; return id; };
const fill = (S, today) => C.due(S, today).forEach(e => { S.expenses[e.id] = { ...e, at: 0 }; });
test('dates', () => { assert.equal(D.sameDay('2026-01-31', 1), '2026-02-28'); assert.equal(D.sameDay('2028-01-31', 1), '2028-02-29'); assert.equal(D.sameDay('2026-11-15', 2), '2027-01-15'); assert.equal(D.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(D.isDate('2026-02-30'), false); assert.equal(D.diffDays('2026-02-27', '2026-03-01'), 2); });
test('an EMI for 3 months is recorded three times and then ends', () => {
  const S = mk(); S.rules.a = { id: 'a', name: 'EMI', amount: 2400, cat: 'home', pay: 'upi', start: '2026-12-01', every: 1, times: 3 };
  fill(S, '2026-12-26'); assert.equal(C.live(S.expenses).length, 1); fill(S, '2026-12-27'); assert.equal(C.live(S.expenses).length, 1);
  fill(S, '2027-06-01'); assert.deepEqual(C.live(S.expenses).map(e => e.date).sort(), ['2026-12-01', '2027-01-01', '2027-02-01']);
});
test('deleted occurrences do not come back, stopped rules stop', () => {
  const S = mk(); S.rules.a = { id: 'a', name: 'N', amount: 199, cat: 'bill', pay: 'upi', start: '2026-10-31', every: 1, times: null, stopped: '2026-12-01' };
  fill(S, '2026-12-26'); assert.deepEqual(Object.values(S.expenses).map(e => e.date), ['2026-10-31', '2026-11-30']);
  S.expenses['r_a_2026-11'].del = true; fill(S, '2026-12-26'); assert.equal(C.live(S.expenses).length, 1);
});
test('upcoming bills are set aside from the limit', () => {
  const S = mk({ budgets: { '2026-12': { amount: 30000 } } }); S.rules.a = { id: 'a', name: 'Rent', amount: 8000, cat: 'home', pay: 'bank', start: '2026-12-28', every: 1, times: null };
  add(S, '2026-12-05', 10000); add(S, '2026-12-26', 500);
  const x = C.month(S, '2026-12', '2026-12-26'); assert.equal(x.held, 8000); assert.equal(x.left, 11500); assert.equal(x.leftDays, 6); assert.equal(x.safe, 2000); assert.equal(x.safeLeft, 1500);
  fill(S, '2026-12-28'); const y = C.month(S, '2026-12', '2026-12-28'); assert.equal(y.held, 0); assert.equal(y.left, 11500); assert.equal(y.today, 0);
});
test('advice after overspending today only uses what is left', () => { const S = mk({ budgets: { '2026-12': { amount: 1000 } } }); add(S, '2026-12-26', 750); const x = C.month(S, '2026-12', '2026-12-26'); assert.equal(x.safe, 166.67); assert.equal(x.later, 50); });
test('last day, over limit and no limit', () => {
  const S = mk({ budgets: { '2026-12': { amount: 1000 } } }); add(S, '2026-12-31', 400); let x = C.month(S, '2026-12', '2026-12-31'); assert.equal(x.safe, 1000); assert.equal(x.safeLeft, 600);
  add(S, '2026-12-30', 900); x = C.month(S, '2026-12', '2026-12-31'); assert.equal(x.state, 'over'); assert.equal(x.left, -300); assert.equal(x.safe, 100);
  assert.equal(C.month(mk(), '2026-12', '2026-12-31').limit, null); assert.equal(C.month(mk(), '2026-12', '2026-12-31').left, undefined);
});
test('starting mid-month paces over the remaining days only', () => {
  const S = mk({ meta: { start: '2026-12-22' }, budgets: { '2026-12': { amount: 10000 } } }); for (let d = 22; d <= 26; d++) add(S, `2026-12-${d}`, 1000);
  const x = C.month(S, '2026-12', '2026-12-26'); assert.equal(x.pace, 0); assert.equal(x.forecast, 10000); assert.equal(x.state, 'ok'); assert.equal(x.full, false); assert.equal(x.days[0].state, 'before');
});
test('overspending pace is noticed', () => { const S = mk({ budgets: { '2026-12': { amount: 10000 } } }); for (let d = 1; d <= 6; d++) add(S, `2026-12-0${d}`, 1000); const x = C.month(S, '2026-12', '2026-12-06'); assert.equal(x.state, 'fast'); assert.equal(x.forecast, 31000); });
test('unknown days are left out of averages, no-spend days count', () => {
  const S = mk({ marks: { '2026-12-02': { k: 'zero' }, '2026-12-03': { k: 'skip' } } }); add(S, '2026-12-01', 300); const x = C.month(S, '2026-12', '2026-12-05');
  assert.equal(x.perDay, 150); assert.equal(x.quiet, 1); assert.deepEqual(x.blanks.map(d => d.date), ['2026-12-03', '2026-12-04']);
});
test('empty days for the welcome back cards', () => { const S = mk({ meta: { start: '2026-12-20' }, marks: { '2026-12-21': { k: 'zero' } } }); add(S, '2026-12-20', 10); add(S, '2026-12-23', 10); assert.deepEqual(C.emptyDays(S, '2026-12-26'), ['2026-12-22', '2026-12-24', '2026-12-25']); });
test('a day with only an automatic payment is still asked about', () => { const S = mk({ meta: { start: '2026-12-24' } }); S.rules.n = { id: 'n', name: 'N', amount: 9, cat: 'bill', pay: 'upi', start: '2026-11-25', every: 1, times: null }; add(S, '2026-12-24', 5); fill(S, '2026-12-26'); assert.deepEqual(C.emptyDays(S, '2026-12-26'), ['2026-12-25']); });
test('comparison uses the same days for a month in progress', () => {
  const S = mk(); add(S, '2026-11-05', 100); add(S, '2026-11-28', 900); add(S, '2026-12-05', 250); let c = C.compare(S, '2026-12', '2026-12-10'); assert.equal(c.total, 100); assert.equal(c.diff, 150);
  c = C.compare(S, '2026-12', '2027-01-02'); assert.equal(c.total, 1000); assert.equal(c.diff, -750); S.meta.start = '2026-11-03'; assert.equal(C.compare(S, '2026-12', '2026-12-10'), null);
});
test('year', () => {
  const S = mk({ budgets: { '2026-01': { amount: 500 }, '2026-02': { amount: 500 } } }); add(S, '2026-01-05', 400); add(S, '2026-02-05', 700); add(S, '2026-03-02', 50.1); add(S, '2026-03-02', 50.2);
  const y = C.year(S, 2026, '2026-03-10'); assert.equal(y.spent, 1200.3); assert.equal(y.kept, 1); assert.equal(y.limited.length, 2); assert.equal(y.over.length, 1); assert.equal(y.avg, 550); assert.equal(y.low.m, '2026-01'); assert.equal(y.high.m, '2026-02'); assert.equal(C.usual(S, '2026-03-10'), 550);
});
test('favourites need two uses', () => { const S = mk(); add(S, '2026-12-01', 20, { name: 'Chai' }); add(S, '2026-12-02', 25, { name: 'chai' }); add(S, '2026-12-02', 25, { name: 'Tie' }); const f = C.favourites(S, '2026-12-26'); assert.equal(f.length, 1); assert.equal(f[0].amount, 25); });
test('gems sleep until three categories have spending', () => {
  const cats = ['groc', 'eat', 'trav', 'est'].map(id => ({ id })), lit = (...l) => l.map(id => ({ id, amount: 150 }));
  const none = C.sleepers(cats, []); assert.deepEqual(none.map(c => c.id), ['groc', 'eat', 'trav']); assert.ok(none.every(c => c.off && c.amount === 0));
  const one = C.sleepers(cats, lit('eat')); assert.deepEqual(one.filter(c => !c.off).map(c => [c.id, c.amount]), [['eat', 150]]); assert.ok(one.filter(c => c.off).every(c => c.size < one[1].size));
  assert.ok(C.sleepers(cats, lit('est')).some(c => c.id === 'est' && !c.off));
  const three = lit('groc', 'eat', 'trav'); assert.equal(C.sleepers(cats, three), three);
});

const loan = (S, date, kind, amount, who = 'Rahul') => { const id = 'l' + n++; (S.loans ||= {})[id] = { id, date, kind, who, amount, at: n }; return id; };
test('part payments bring a loan down until it is paid back', () => {
  const S = mk(); loan(S, '2026-12-01', 'lent', 2000); loan(S, '2026-12-05', 'back', 500); let x = C.loans(S); assert.deepEqual([x.lent, x.took, x.open.length, x.open[0].back, x.open[0].left], [1500, 0, 1, 500, 1500]);
  loan(S, '2026-12-09', 'back', 1500, ' rahul '); x = C.loans(S); assert.deepEqual([x.lent, x.open.length, x.done.length, x.done[0].left], [0, 0, 1, 0]);
  loan(S, '2026-12-20', 'lent', 300); x = C.loans(S); assert.deepEqual([x.open[0].total, x.open[0].back, x.open[0].left, x.open[0].list.length], [300, 0, 300, 4]);
});
test('lending and borrowing with one person stay separate, and neither is spending', () => {
  const S = mk({ budgets: { '2026-12': { amount: 1000 } } }); loan(S, '2026-12-01', 'lent', 100.1); loan(S, '2026-12-01', 'took', 700); loan(S, '2026-12-02', 'paid', 200); loan(S, '2026-12-02', 'back', 100.1); const x = C.loans(S);
  assert.deepEqual([x.lent, x.took], [0, 500]); const m = C.month(S, '2026-12', '2026-12-26'); assert.equal(m.spent, 0); assert.equal(m.left, 1000);
});
test('deleting a repayment opens the loan again, and old data without loans works', () => { const S = mk(); loan(S, '2026-12-01', 'lent', 100); const id = loan(S, '2026-12-02', 'back', 100); S.loans[id].del = true; assert.equal(C.loans(S).lent, 100); assert.deepEqual(C.loans(mk()).all, []); });
test('favourites follow what is bought most often', () => { const S = mk(); for (let i = 1; i <= 3; i++) add(S, `2026-12-0${i}`, 60, { name: 'Milk' }); for (let i = 1; i <= 2; i++) add(S, `2026-12-1${i}`, 20, { name: 'Tea' }); assert.deepEqual(C.favourites(S, '2026-12-26').map(x => x.name), ['Milk', 'Tea']); for (let i = 3; i <= 5; i++) add(S, `2026-12-1${i}`, 20, { name: 'Tea' }); assert.deepEqual(C.favourites(S, '2026-12-26').map(x => x.name), ['Tea', 'Milk']); });
