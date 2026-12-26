// Turns "Apple 150 by cash" or "chai pe tees rupaye aur auto 80" into expenses.
import { addDays, iso, weekday, toDate, WD, MON } from './dates.js';
import { guess } from './categories.js';

const DEV = Object.fromEntries('चाय chai|कॉफी coffee|सब्जी sabzi|सब्जियां sabzi|दूध doodh|दही dahi|सेब apple|केला kela|केले kela|आम aam|फल fruit|अंडे ande|अंडा anda|ब्रेड bread|आटा atta|चावल chawal|दाल dal|तेल tel|चीनी cheeni|पनीर paneer|पानी paani|किराना kirana|राशन ration|आलू aloo|प्याज pyaz|टमाटर tamatar|समोसा samosa|समोसे samose|नाश्ता nashta|खाना khana|लंच lunch|डिनर dinner|पिज्जा pizza|बर्गर burger|मोमोज momos|मिठाई mithai|ऑटो auto|रिक्शा riksha|बस bus|मेट्रो metro|ट्रेन train|टैक्सी taxi|कैब cab|ओला ola|उबर uber|पेट्रोल petrol|डीजल diesel|पार्किंग parking|कपड़े kapde|कपडे kapde|जूते joote|शर्ट shirt|किताब book|बिजली bijli|बिल bill|रिचार्ज recharge|गैस gas|किराया kiraya|फिल्म film|मूवी movie|दवाई dawai|दवा dawa|डॉक्टर doctor|ईएमआई emi|रुपये rs|रुपए rs|रूपये rs|रुपया rs|रूपए rs|और aur|फिर phir|कैश cash|नकद cash|यूपीआई upi|कार्ड card|पेटीएम paytm|पे pe|पर par|में mein|का ka|के ke|की ki|को ko|से se|आज aaj|कल kal|परसों parso|खर्च kharch|खर्चा kharcha|किए kiye|किये kiye|किया kiya|दिए diye|दिये diye|दिया diya|लिया liya|लिए liye|मैंने maine|हर har|महीने mahine|महीना mahina|सौ sau|हजार hazaar|लाख lakh|डेढ़ dedh|ढाई dhai|साढ़े sadhe|एक ek|दो do|तीन teen|चार char|पांच paanch|पाँच paanch|छह chhe|सात saat|आठ aath|नौ nau|दस das|बीस bees|तीस tees|चालीस chalis|पचास pachas|साठ saath|सत्तर sattar|अस्सी assi|नब्बे nabbe'.split('|').map(x => x.split(' ')));
const strip = s => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC');
for (const k of Object.keys(DEV)) DEV[strip(k)] = DEV[k];

const NUM = { ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4, paanch: 5, panch: 5, five: 5, chhe: 6, chhah: 6, che: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8, nau: 9, nine: 9, das: 10, ten: 10, eleven: 11, gyarah: 11, twelve: 12, barah: 12, thirteen: 13, terah: 13, fourteen: 14, chaudah: 14, fifteen: 15, pandrah: 15, sixteen: 16, solah: 16, seventeen: 17, satrah: 17, eighteen: 18, atharah: 18, nineteen: 19, unnis: 19, twenty: 20, bees: 20, pachees: 25, pachis: 25, thirty: 30, tees: 30, paintees: 35, forty: 40, chalis: 40, chaalis: 40, paintalis: 45, fifty: 50, pachas: 50, pachaas: 50, pachpan: 55, sixty: 60, saath: 60, sixtyfive: 65, seventy: 70, sattar: 70, pachhattar: 75, eighty: 80, assi: 80, ninety: 90, nabbe: 90, dedh: 1.5, dhai: 2.5, adhai: 2.5 };
const MUL = { hundred: 100, sau: 100, so: 0, thousand: 1000, hazaar: 1000, hazar: 1000, hajar: 1000, k: 1000, lakh: 1e5, lac: 1e5 };
delete MUL.so;
const set = s => new Set(s.split(' '));
const RS = set('rs rupees rupee rupaye rupay rupaiye rupaya rupaiya rupye inr bucks');
const UNIT = set('kg kgs kilo kilos g gm gms gram grams l ltr litre litres liter liters ml packet packets pack packs pc pcs piece pieces dozen darjan plate plates cup cups glass bottle bottles box boxes km kms x month months mahine mahina mahino year years day days din people log percent');
const SEP = set(', and aur or + & then phir plus');
const DROP = set('i spent spend spending paid pay bought buy purchased got rs rupees rupee rupaye rupay rupaiye rupaya rupaiya rupye inr bucks kharch kharcha kharche kiye kiya kiyaa diye diya liya liye liye laga lage maine mene li gave given hua hue hui gaya gaye add worth ordered');
const EDGE = set('for on of the to a an at in my me main mein pe par ka ke ki ko se from by via with using through hai the tha it was is');
const PREP = set('by in via with using through from on');
const PAY1 = { cash: 'cash', nakad: 'cash', naqad: 'cash', upi: 'upi', gpay: 'upi', googlepay: 'upi', phonepe: 'upi', paytm: 'upi', bhim: 'upi', netbanking: 'bank', neft: 'bank', imps: 'bank', rtgs: 'bank', creditcard: 'card', debitcard: 'card', kreditcard: 'card' };
const BRAND = set('iphone galaxy oneplus redmi realme pixel ps windows section sector route platform gate terminal class phase nord note');
const WDAY = Object.fromEntries(WD.map((d, i) => [d.toLowerCase(), i]));
Object.assign(WDAY, { somvar: 1, somwar: 1, mangalvar: 2, mangalwar: 2, budhvar: 3, budhwar: 3, guruvar: 4, guruwar: 4, shukravar: 5, shukrawar: 5, shanivar: 6, shaniwar: 6, ravivar: 0, raviwar: 0, itwar: 0 });
const MONTHS = {}; MON.forEach((m, i) => { MONTHS[m.toLowerCase()] = i; MONTHS[m.slice(0, 3).toLowerCase()] = i; }); MONTHS.sept = 8;

for (const o of [DEV, NUM, MUL, PAY1, WDAY, MONTHS]) Object.setPrototypeOf(o, null); // so a word like "constructor" is just a word
const isNum = t => /^\d+(\.\d+)?$/.test(t);

function tokens(text) {
  let s = strip(String(text)).replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966);
  s = s.replace(/₹/g, ' rs ').replace(/\brs\./gi, ' rs ').replace(/\/-/g, ' rs ').replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1');
  s = s.replace(/(\d),(?=\d{2},\d{3})/g, '$1').replace(/["“”‘’!?;:()।]/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/([,+&])/g, ' $1 ');
  s = s.replace(/\bgoogle pay\b/gi, 'gpay').replace(/\b(by|via|through|using|from|with) phone pe\b/gi, '$1 phonepe').replace(/\bphone pe se\b/gi, 'phonepe').replace(/\bnet banking\b/gi, 'netbanking').replace(/\b(by|via|through) bank( transfer)?\b/gi, 'by netbanking').replace(/\bbank transfer\b/gi, 'netbanking').replace(/\b(credit|debit) card\b(?! bill)/gi, '$1card').replace(/\bday before yesterday\b/gi, 'parso').replace(/\b7 up\b/gi, '7up');
  s = s.replace(/\b(\d+(?:\.\d+)?)(k|rs|kg|g|gm|ml|l|ltr|km|x)\b/gi, '$1 $2').replace(/\brs(\d)/gi, 'rs $1');
  return s.split(/\s+/).filter(Boolean).map(raw => ({ raw, t: DEV[raw] || raw.toLowerCase().replace(/^[-–]+|[-–]+$/g, '') })).filter(x => x.t);
}

function takeDate(tk, today) {
  let date = null;
  const cut = (i, n) => { tk.splice(i, n); while (i > 0 && ['on', 'last', 'pichle', 'ko'].includes(tk[i - 1].t)) { tk.splice(i - 1, 1); i--; } if (tk[i] && tk[i].t === 'ko') tk.splice(i, 1); };
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i].t, a = tk[i - 1]?.t, b = tk[i + 1]?.t;
    if (t === 'today' || t === 'aaj') { date = today; cut(i, 1); break; }
    if (t === 'yesterday' || t === 'kal') { date = addDays(today, -1); cut(i, 1); break; }
    if (t === 'parso' || t === 'parson') { date = addDays(today, -2); cut(i, 1); break; }
    if (t in WDAY && (['on', 'last', 'pichle'].includes(a) || b === 'ko')) {
      const back = (weekday(today) - WDAY[t] + 7) % 7; date = addDays(today, -(back === 0 && a !== 'on' ? 7 : back)); cut(i, 1); break;
    }
    const o = /^(\d{1,2})(st|nd|rd|th)?$/.exec(t);
    if (o && +o[1] >= 1 && +o[1] <= 31) {
      const now = toDate(today); let d = null, n = 1;
      if (b in MONTHS) { d = new Date(now.getFullYear(), MONTHS[b], +o[1], 12); n = 2; if (d.getMonth() !== MONTHS[b]) d = null; else if (iso(d) > today) d.setFullYear(d.getFullYear() - 1); }
      else if (o[2] && a === 'on') { d = new Date(now.getFullYear(), now.getMonth(), +o[1], 12); if (iso(d) > today) d = new Date(now.getFullYear(), now.getMonth() - 1, +o[1], 12); if (d.getDate() !== +o[1]) d = null; }
      if (d) { date = iso(d); cut(i, n); break; }
    }
  }
  return date;
}
function takeRepeat(tk) {
  for (let i = 0; i < tk.length; i++) {
    const [a, b, c] = [tk[i]?.t, tk[i + 1]?.t, tk[i + 2]?.t], N = x => isNum(x || '') ? +x : NUM[x];
    const mon = x => ['month', 'months', 'mahine', 'mahina', 'mahino'].includes(x);
    if (['every', 'each', 'har', 'per'].includes(a) && mon(b)) { tk.splice(i, 2); return { every: 1, times: null }; }
    if (a === 'monthly') { tk.splice(i, 1); return { every: 1, times: null }; }
    if (['every', 'har'].includes(a) && ['year', 'saal'].includes(b)) { tk.splice(i, 2); return { every: 12, times: null }; }
    if (a === 'for' && Number.isInteger(N(b)) && mon(c)) { tk.splice(i, 3); return { every: 1, times: N(b) }; }
    if (Number.isInteger(N(a)) && mon(b) && ['tak', 'ke'].includes(c)) { tk.splice(i, tk[i + 3]?.t === 'liye' ? 4 : 3); return { every: 1, times: N(a) }; }
  }
  return null;
}
/** Marks number runs, e.g. "do sau", "2 hazaar", "one hundred and fifty". */
function group(tk) {
  const out = [];
  for (let i = 0; i < tk.length;) {
    let j = i, total = 0, cur = null, word = false, mult = false, half = 0;
    if ((tk[i].t === 'sadhe' || tk[i].t === 'saadhe') && NUM[tk[i + 1]?.t]) { half = .5; j++; word = true; }
    const from = j;
    while (j < tk.length) {
      const t = tk[j].t;
      if (isNum(t)) { if (j > from && !(mult && cur === null)) break; cur = +t; j++; continue; }
      if (t in MUL && (cur !== null || j === from) && !(t === 'k' && cur === null)) { total += ((cur ?? 1) + half) * MUL[t]; half = 0; cur = null; mult = true; if (j === from) word = true; j++; continue; }
      if (t in NUM && !(cur !== null && !(cur >= 20 && cur % 10 === 0 && NUM[t] < 10 && word))) { cur = (cur ?? 0) + NUM[t]; word = true; j++; continue; }
      if (t === 'and' && mult && cur === null && tk[j + 1] && tk[j + 1].t in NUM && !(tk[j + 2] && isNum(tk[j + 2].t)) && NUM[tk[j + 1].t] >= 10) { j++; continue; }
      break;
    }
    if (j === from) { out.push(tk[i]); i++; continue; }
    const n = Math.round((total + (cur ?? 0) + (mult ? 0 : half)) * 100) / 100, nx = tk[j]?.t, pv = tk[i - 1]?.t;
    const money = RS.has(nx) || RS.has(pv), unit = UNIT.has(nx);
    const ok = n > 0 && !unit && (money || !word || mult || n >= 10) && !(BRAND.has(pv) && !money);
    out.push({ raw: tk.slice(i, j).map(x => x.raw).join(' '), t: tk.slice(i, j).map(x => x.t).join(' '), amt: ok ? n : null, money });
    i = j;
  }
  return out;
}
function takePay(seg) {
  for (let i = 0; i < seg.length; i++) {
    const t = seg[i].t, a = seg[i - 1]?.t, after = seg.slice(0, i).some(x => x.amt);
    let p = PAY1[t];
    if (!p && t === 'card' && (PREP.has(a) || after || seg[i + 1]?.t === 'se')) p = 'card';
    if (!p && t === 'online' && (PREP.has(a) || after)) p = 'upi';
    if (!p) continue;
    let s = i, n = 1; if (PREP.has(a)) { s--; n++; } if (['se', 'pe', 'mein', 'payment'].includes(seg[i + 1]?.t)) n++;
    seg.splice(s, n); return p;
  }
  return null;
}
export const keyOf = s => tokens(s).map(x => x.t).join(' ').trim();

function build(seg, learned) {
  const pay = takePay(seg), A = seg.filter(x => x.amt), amt = (A.find(x => x.money) || A[A.length - 1])?.amt ?? null;
  let w = seg.filter(x => !(x.amt && (x.amt === amt || x.money)) && !DROP.has(x.t) && !SEP.has(x.t) || (x.t === 'and' && !x.amt));
  const edge = x => x && (EDGE.has(x.t) || SEP.has(x.t));
  while (edge(w[0])) w.shift(); while (edge(w[w.length - 1])) w.pop();
  const name = w.map(x => x.raw).join(' ').replace(/^./, c => c.toUpperCase()).slice(0, 60);
  const g = guess(w.map(x => x.t).join(' '), learned);
  return { name, amount: amt, pay, cat: g.cat, sure: g.sure && !!name && !!amt };
}
/** Returns { items, repeat, split }. `split` means the app separated items by itself and should double check. */
export function parse(text, { today, learned = {} }) {
  const tk = tokens(text), date = takeDate(tk, today), repeat = takeRepeat(tk), g = group(tk);
  let chunks = [[]];
  for (const x of g) { if (SEP.has(x.t) && !x.amt) { chunks.push([x]); } else chunks[chunks.length - 1].push(x); }
  const has = c => c.some(x => x.amt), merged = [];
  for (const c of chunks) { const p = merged[merged.length - 1]; if (p && (!has(p) || !has(c))) p.push(...c); else merged.push(c); }
  const segs = []; let split = false;
  for (const c of merged) {
    // "2 chai 40": a small number before a word is a quantity when the price comes at the end.
    const core = c.filter(x => !SEP.has(x.t) && !DROP.has(x.t) && !EDGE.has(x.t) && !PAY1[x.t] && x.t !== 'card');
    if (core.length > 2 && core[core.length - 1].amt) core.slice(0, -1).forEach((x, i) => {
      if (!x.amt || x.money || !Number.isInteger(x.amt) || core[i + 1].amt) return;
      if (i === 0 && x.amt <= 12) x.amt = null; else if (i > 0 && x.amt < 10) { x.amt = null; split = true; }
    });
    const idx = c.map((x, i) => x.amt ? i : -1).filter(i => i >= 0);
    if (idx.length < 2) { segs.push(c); continue; }
    const real = c.filter(x => !SEP.has(x.t)), first = !!real[0].amt; let cur = [], n = 0; const parts = [];
    for (const x of c) {
      const word = !x.amt && !DROP.has(x.t) && !EDGE.has(x.t) && !PAY1[x.t] && x.t !== 'card' && !SEP.has(x.t);
      if (n && (first ? x.amt : word)) { parts.push(cur); cur = []; n = 0; }
      if (x.amt) n++; cur.push(x);
    }
    if (n) parts.push(cur); else if (parts.length) parts[parts.length - 1].push(...cur);
    if (parts.length > 1) split = true; segs.push(...parts);
    if (parts.length === 1 && idx.length > 1 && c.filter(x => x.amt && x.money).length !== 1) split = true;
  }
  const items = segs.map(s => build(s, learned)).filter(x => x.amount || x.name);
  const said = items.filter(x => x.pay); if (said.length === 1 && items[items.length - 1].pay) items.forEach(x => { x.pay = said[0].pay; });
  items.forEach(x => { x.date = date || today; });
  return { items, repeat, split };
}
