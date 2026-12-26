// Dates are plain local "YYYY-MM-DD" strings everywhere, so time zones can never shift a day.
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const ym = s => s.slice(0, 7);
export const dayNo = s => Number(s.slice(8, 10));
export const daysIn = m => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
export const addMonths = (m, n) => { const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1, 12); return iso(d).slice(0, 7); };
/** Same day of the month n months later; the 31st becomes the last day of shorter months. */
export const sameDay = (s, n) => { const m = addMonths(ym(s), n); return `${m}-${p2(Math.min(dayNo(s), daysIn(m)))}`; };
export const dates = m => Array.from({ length: daysIn(m) }, (_, i) => `${m}-${p2(i + 1)}`);
export const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const weekday = s => toDate(s).getDay();
export const isWeekend = s => [0, 6].includes(weekday(s));
export const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && iso(toDate(s)) === s;
export const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const monthName = m => MON[Number(m.slice(5, 7)) - 1];
export const dLong = s => `${WD[weekday(s)]}, ${dayNo(s)} ${monthName(ym(s))}`;
export const dShort = s => `${dayNo(s)} ${monthName(ym(s)).slice(0, 3)}`;
