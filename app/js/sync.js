// Keeps this device and the online copy the same. Everything is saved in the browser first, then synced here.
// Each record is compared by the time it changed (`u`): the newest change wins, on this device and in the database.
const AUTH = 'aet.auth', STATE = 'aet.sync', PAGE = 1000, BATCH = 400, OVERLAP = 5 * 60e3;
class Stop extends Error { constructor(status, msg) { super(msg || status); this.status = status; } }
export function makeSync({ St, url, key, fetch: get = (...a) => fetch(...a), store = localStorage, now = Date.now, lock = fn => globalThis.navigator?.locks ? navigator.locks.request('aet.sync', fn) : fn(), onStatus = () => {}, onData = () => {} }) {
  const read = k => { try { return JSON.parse(store.getItem(k)) || null; } catch { return null; } }, write = (k, v) => store.setItem(k, JSON.stringify(v));
  let status = read(AUTH) ? 'idle' : 'off', running = null, again = false, skipped = 0;
  const set = s => { if (s !== status) { status = s; onStatus(s); } };
  async function call(path, { method = 'GET', body, token, headers = {} } = {}) {
    let r; try { r = await get(url + path, { method, headers: { apikey: key, ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) }); } catch { throw new Stop('offline'); }
    const t = await r.text().catch(() => { throw new Stop('offline'); }); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* not JSON */ } return { ok: r.ok, code: r.status, j };
  }
  const keepAuth = (j, email) => { const a = { access: j.access_token, refresh: j.refresh_token, exp: now() + (j.expires_in || 3600) * 1000, uid: j.user.id, email: j.user.email || email }; write(AUTH, a); return a; };
  async function auth(force) {
    const a = read(AUTH); if (!a) throw new Stop('off'); if (!force && a.exp - now() > 60e3) return a;
    const r = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: a.refresh } });
    if (r.ok && r.j?.access_token) return keepAuth({ user: { id: a.uid, email: a.email }, ...r.j }, a.email);
    throw new Stop([400, 401, 403].includes(r.code) ? 'expired' : 'error');
  }
  /** A database request. An expired pass is renewed once. */
  async function db(path, o = {}) { let r = await call('/rest/v1/records' + path, { ...o, token: (await auth()).access }); if (r.code === 401) r = await call('/rest/v1/records' + path, { ...o, token: (await auth(true)).access }); return r; }
  const mine = () => { const a = read(AUTH), s = read(STATE); return s && s.uid === a?.uid ? s : { uid: a?.uid, cursor: null, seen: {}, last: null }; };
  const real = () => { if (St.demo) throw new Stop('idle'); if (!read(AUTH)) throw new Stop('off'); };
  async function pull() {
    const s = mine(), from = s.cursor && new Date(Date.parse(s.cursor) - OVERLAP).toISOString(), rows = [];
    for (let at = 0; ; at += PAGE) {
      const r = await db(`?select=part,id,data,u,at&order=at.asc,part.asc,id.asc&limit=${PAGE}&offset=${at}${from ? `&at=gte.${encodeURIComponent(from)}` : ''}`);
      if (!r.ok || !Array.isArray(r.j)) throw new Stop('error'); rows.push(...r.j); if (r.j.length < PAGE) break;
    }
    real(); if (!rows.length) return; const n = St.merge(rows), t = mine();
    for (const x of rows) { t.seen[`${x.part}/${x.id}`] = x.u; if (!t.cursor || Date.parse(x.at) > Date.parse(t.cursor)) t.cursor = x.at; }
    write(STATE, t); if (n) onData(n);
  }
  async function push() {
    real(); const s = mine(), rows = St.records().filter(r => s.seen[`${r.part}/${r.id}`] !== r.u); skipped = 0;
    const send = list => db('?on_conflict=user_id,part,id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: list.map(r => ({ user_id: s.uid, ...r })) });
    const done = list => { real(); const t = mine(); for (const r of list) t.seen[`${r.part}/${r.id}`] = r.u; write(STATE, t); };
    for (let i = 0; i < rows.length; i += BATCH) {
      const list = rows.slice(i, i + BATCH), r = await send(list); if (r.ok) { done(list); continue; }
      if (r.code !== 400 && r.code !== 422) throw new Stop('error');
      for (const x of list) { const q = await send([x]); if (q.ok) done([x]); else if (q.code === 400 || q.code === 422) skipped++; else throw new Stop('error'); } // one bad record must not hold up the rest
    }
  }
  /** Brings in changes, then sends this device's. Never throws: look at `status`. */
  function run() {
    if (running) { again = true; return running; } if (!read(AUTH) || St.demo) return Promise.resolve();
    running = (async () => {
      set('busy');
      try { await lock(async () => { do { again = false; await pull(); await push(); } while (again); const s = mine(); s.last = now(); write(STATE, s); }); set(skipped ? 'skipped' : 'ok'); }
      catch (e) { if (!(e instanceof Stop)) console.error(e); set(e instanceof Stop ? e.status : 'error'); }
      finally { running = null; again = false; }
    })(); return running;
  }
  async function signIn(email, password) {
    const r = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }).catch(() => { throw new Error('You seem to be offline. Try again when you’re connected.'); });
    if (r.ok && r.j?.access_token && r.j.user?.id) { keepAuth(r.j, email); status = 'idle'; return run(); }
    throw new Error(r.code === 400 || r.code === 401 ? 'That email or password isn’t right.' : r.code === 429 ? 'Too many tries. Wait a few minutes, then try again.' : 'Signing in isn’t working right now. Try again in a little while.');
  }
  async function signOut() { const a = read(AUTH); store.removeItem(AUTH); set('off'); if (a) await call('/auth/v1/logout?scope=local', { method: 'POST', token: a.access }).catch(() => {}); }
  return { run, signIn, signOut, get status() { return status; }, get email() { return read(AUTH)?.email || ''; }, get on() { return !!read(AUTH); }, get last() { return read(STATE)?.last || null; } };
}
