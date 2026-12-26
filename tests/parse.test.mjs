import test from 'node:test'; import assert from 'node:assert/strict';
import { parse } from '../app/js/parse.js';
const today = '2026-12-26'; // Saturday
const P = (t, learned) => parse(t, { today, learned });
const one = (text, name, amount, cat, pay = null, date = today) => test(text, () => {
  const r = P(text); assert.equal(r.items.length, 1, JSON.stringify(r)); const i = r.items[0];
  assert.deepEqual([i.name, i.amount, i.cat, i.pay, i.date, i.sure], [name, amount, cat, pay, date, true]); assert.equal(r.split, false);
});
one('Apple 150', 'Apple', 150, 'groc'); one('Apple 150 by cash', 'Apple', 150, 'groc', 'cash'); one('apple 150 cash', 'Apple', 150, 'groc', 'cash');
one('Sabzi 200', 'Sabzi', 200, 'groc'); one('Chai pe 30 rupaye kharch kiye', 'Chai', 30, 'eat'); one('chai ka kharcha 30 rupees', 'Chai', 30, 'eat');
one('I spent 220 rupees on lunch with upi', 'Lunch', 220, 'eat', 'upi'); one('₹1,500 petrol by credit card', 'Petrol', 1500, 'trav', 'card'); one('petrol 1,25,000', 'Petrol', 125000, 'trav');
one('auto ke liye dedh sau diye', 'Auto', 150, 'trav'); one('sabzi dhai sau', 'Sabzi', 250, 'groc'); one('kirana sadhe teen sau cash se', 'Kirana', 350, 'groc', 'cash');
one('shoes do hazaar paanch sau', 'Shoes', 2500, 'shop'); one('dinner one hundred and fifty', 'Dinner', 150, 'eat'); one('chai tees rupaye', 'Chai', 30, 'eat'); one('shirt 1.5k', 'Shirt', 1500, 'shop'); one('laptop 2 hazaar', 'Laptop', 2000, 'shop');
one('2 kg apples 300', '2 kg apples', 300, 'groc'); one('milk 500ml 35', 'Milk 500 ml', 35, 'groc'); one('do samose 40', 'Do samose', 40, 'eat'); one('bread and butter 90', 'Bread and butter', 90, 'groc');
one('iphone 15 cover 499', 'Iphone 15 cover', 499, 'shop'); one('movie ticket 350 gpay', 'Movie ticket', 350, 'fun', 'upi'); one('phone recharge 299', 'Phone recharge', 299, 'bill'); one('metro card recharge 200', 'Metro card recharge', 200, 'trav');
one('kal petrol 500', 'Petrol', 500, 'trav', null, '2026-12-25'); one('yesterday dinner 800 by card', 'Dinner', 800, 'eat', 'card', '2026-12-25'); one('parso auto 90', 'Auto', 90, 'trav', null, '2026-12-24');
one('lunch 250 on monday', 'Lunch', 250, 'eat', null, '2026-12-21'); one('lunch 250 on 5th', 'Lunch', 250, 'eat', null, '2026-12-05'); one('5 dec lunch 250', 'Lunch', 250, 'eat', null, '2026-12-05'); one('lunch 250 on 30th december', 'Lunch', 250, 'eat', null, '2025-12-30');
one('सब्ज़ी 200 रुपये कैश', 'सब्जी', 200, 'groc', 'cash'); one('चाय पे ३० रुपये खर्च किए', 'चाय', 30, 'eat'); one('ऑटो डेढ़ सौ', 'ऑटो', 150, 'trav'); one('coffee 99.50', 'Coffee', 99.5, 'eat'); one('2 chai 40', '2 chai', 40, 'eat'); one('12 eggs 84', '12 eggs', 84, 'groc'); one('Bought 3 shirts for 1500 using debit card', '3 shirts', 1500, 'shop', 'card'); one('150 apple', 'Apple', 150, 'groc'); one('milk 35 rs.', 'Milk', 35, 'groc'); one('chai 20/-', 'Chai', 20, 'eat');
const many = (text, want, split = false) => test(text, () => { const r = P(text); assert.deepEqual(r.items.map(i => [i.name, i.amount, i.pay]), want); assert.equal(r.split, split); });
many('Auto 80 and lunch 220', [['Auto', 80, null], ['Lunch', 220, null]]); many('chai 20, samosa 30 aur auto 100 by cash', [['Chai', 20, 'cash'], ['Samosa', 30, 'cash'], ['Auto', 100, 'cash']]);
many('apple 150 cash and milk 60 upi', [['Apple', 150, 'cash'], ['Milk', 60, 'upi']]); many('apple 150 banana 60', [['Apple', 150, null], ['Banana', 60, null]], true); many('150 apple 60 milk', [['Apple', 150, null], ['Milk', 60, null]], true);
many('150 for apple and 60 for milk', [['Apple', 150, null], ['Milk', 60, null]]); many('bread and butter 90 and eggs 84', [['Bread and butter', 90, null], ['Eggs', 84, null]]);
many('aaj maine 2 samosa 30 aur ek chai 10 li', [['2 samosa', 30, null], ['Ek chai', 10, null]]); many('movie 2 tickets 600', [['Movie 2 tickets', 600, null]], true); many('chai 10 samosa 15', [['Chai', 10, null], ['Samosa', 15, null]], true); many('20 chai 15 samosa', [['Chai', 20, null], ['Samosa', 15, null]], true);
test('unknown names are not guessed silently', () => { const i = P('zorbix 400').items[0]; assert.equal(i.sure, false); assert.equal(i.amount, 400); });
test('learned names win', () => { const i = P('zorbix 400', { zorbix: { cat: 'fun' } }).items[0]; assert.deepEqual([i.cat, i.sure], ['fun', true]); assert.equal(P('Apple 50000', { apple: { cat: 'shop' } }).items[0].cat, 'shop'); });
test('typos get a suggestion but still ask', () => { const i = P('pertol 500').items[0]; assert.deepEqual([i.cat, i.sure], ['trav', false]); });
test('no amount', () => { assert.equal(P('apple by cash').items[0].amount, null); assert.deepEqual(P('').items, []); });
test('only an amount asks for the rest', () => { const i = P('200 cash').items[0]; assert.deepEqual([i.name, i.amount, i.pay, i.sure], ['', 200, 'cash', false]); });
test('repeats', () => {
  let r = P('phone EMI 2400 for 3 months'); assert.deepEqual(r.repeat, { every: 1, times: 3 }); assert.deepEqual([r.items[0].name, r.items[0].amount, r.items[0].cat], ['Phone EMI', 2400, 'home']);
  r = P('Netflix 199 every month by card'); assert.deepEqual(r.repeat, { every: 1, times: null }); assert.deepEqual([r.items[0].name, r.items[0].pay], ['Netflix', 'card']);
  r = P('rent 8000 har mahine'); assert.deepEqual(r.repeat, { every: 1, times: null }); assert.equal(r.items[0].amount, 8000);
});
