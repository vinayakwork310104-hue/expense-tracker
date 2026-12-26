// Made-up expenses for looking around. Kept apart from the user's own data.
import { blank } from './store.js'; import { addDays, addMonths, ym, isWeekend, dayNo } from './dates.js'; import { due } from './calc.js';
export function demoData(today) {
  const S = blank(), start = addMonths(ym(today), -13) + '-01'; let seed = 7, n = 0; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(R() * a.length)];
  S.meta.start = start; S.meta.lastOpen = today;
  const items = { small: [['Tea', 'eat', 20, 30], ['Auto', 'trav', 60, 140], ['Milk', 'groc', 34, 68], ['Metro', 'trav', 40, 60], ['Bread and eggs', 'groc', 90, 130]], mid: [['Lunch', 'eat', 160, 290], ['Vegetables', 'groc', 150, 340], ['Fruits', 'groc', 120, 260], ['Petrol', 'trav', 300, 600], ['Medicines', 'health', 120, 450], ['Snacks', 'eat', 80, 200], ['Milk and eggs from Blinkit', 'quick', 140, 380], ['Detergent', 'house', 90, 260]], big: [['Dinner', 'eat', 500, 1250], ['Movie tickets', 'fun', 350, 900], ['Clothes', 'shop', 900, 2600], ['Groceries', 'groc', 700, 1500], ['Cab', 'trav', 250, 600], ['Haircut', 'health', 200, 400], ['Gift', 'shop', 500, 1600]] };
  const add = (date, [name, cat, lo, hi], pay = pick(['upi', 'upi', 'upi', 'cash', 'card'])) => { const id = 'd' + n++; S.expenses[id] = { id, date, name, cat, amount: Math.round((lo + R() * (hi - lo)) / 10) * 10, pay, at: n, u: 1 }; };
  const festive = addMonths(ym(today), -1), trip = addMonths(ym(today), -7);
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (d !== today && R() < .09) { S.marks[d] = { k: 'zero', u: 1 }; continue; }
    if (d !== today && R() < .03) { S.expenses['d' + n] = { id: 'd' + n++, date: d, name: 'Rough estimate', cat: 'est', est: true, amount: pick([300, 400, 500]), pay: '', at: n, u: 1 }; continue; }
    add(d, pick(items.small)); if (R() < .75) add(d, pick(items.mid)); if (R() < (isWeekend(d) ? .75 : .13)) add(d, pick(items.big));
    if (ym(d) === festive && dayNo(d) > 3 && dayNo(d) < 9) add(d, ['Festival shopping', 'shop', 900, 2400], 'card');
    if (ym(d) === trip && dayNo(d) > 11 && dayNo(d) < 16) add(d, ['Trip', 'trav', 1500, 2900], 'card');
  }
  S.rules.emi = { id: 'emi', name: 'Phone EMI', amount: 2400, cat: 'home', pay: 'bank', start: addMonths(ym(today), -1) + '-28', every: 1, times: 3, u: 1 };
  S.rules.nf = { id: 'nf', name: 'Netflix', amount: 199, cat: 'bill', pay: 'card', start: start.slice(0, 8) + '10', every: 1, times: null, u: 1 };
  S.rules.wifi = { id: 'wifi', name: 'WiFi', amount: 599, cat: 'bill', pay: 'upi', start: start.slice(0, 8) + '05', every: 1, times: null, u: 1 };
  for (const e of due(S, today)) S.expenses[e.id] = { ...e, at: 0, u: 1 };
  const loan = (days, kind, who, amount, note) => { const id = 'l' + n++, date = addDays(today, -days); S.loans[id] = { id, kind, who, amount, date, at: n, u: 1, ...(note && { note }) }; };
  loan(24, 'lent', 'Rahul', 2000, 'Concert tickets'); loan(9, 'back', 'Rahul', 500); loan(40, 'lent', 'Priya', 800, 'Dinner'); loan(31, 'back', 'Priya', 800); loan(15, 'took', 'Aman', 1500, 'Train tickets'); loan(4, 'paid', 'Aman', 1000);
  for (let i = -13; i <= 0; i++) S.budgets[addMonths(ym(today), i)] = { amount: 28000, u: 1 };
  return S;
}
