// A stand-in for the online database that follows the same rules as supabase/setup.sql. For tests only.
export function fakeServer() {
  const F = { rows: new Map(), down: false, broken: 0, calls: 0, clock: Date.parse('2026-12-28T06:00:00Z'), access: 'a0', refresh: 'r0', n: 0, reject: null, dead: false };
  const reply = (code, j) => new Response(j === undefined ? '' : JSON.stringify(j), { status: code });
  F.fetch = async (url, o = {}) => {
    F.calls++; if (F.down) throw new TypeError('Failed to fetch'); if (F.broken > 0) { F.broken--; return reply(500, {}); }
    const x = new URL(url), h = o.headers || {}, b = o.body ? JSON.parse(o.body) : null; if (h.apikey !== 'pub') return reply(401, {});
    const pass = () => { F.n++; F.access = 'a' + F.n; F.refresh = 'r' + F.n; return { access_token: F.access, refresh_token: F.refresh, expires_in: 3600, user: { id: 'me', email: 'me@test' } }; };
    if (x.pathname === '/auth/v1/logout') return reply(200, {});
    if (x.pathname === '/auth/v1/token') {
      if (x.searchParams.get('grant_type') === 'password') return b.password === 'right' ? reply(200, pass()) : reply(400, { error_code: 'invalid_credentials' });
      return !F.dead && /^r\d+$/.test(b.refresh_token) ? reply(200, pass()) : reply(400, { error_code: 'refresh_token_not_found' });
    }
    if (F.dead || !/^Bearer a\d+$/.test(h.authorization || '')) return reply(401, {});
    if (o.method === 'POST') {
      if (F.reject && b.some(F.reject)) return reply(400, {});
      for (const r of b) { const k = r.part + '/' + r.id, old = F.rows.get(k); if (old && r.u <= old.u) continue; F.rows.set(k, { part: r.part, id: r.id, data: structuredClone(r.data), u: r.u, at: new Date(F.clock += 1000).toISOString() }); }
      return reply(201);
    }
    const from = x.searchParams.get('at')?.slice(4), l = +x.searchParams.get('limit'), s = +x.searchParams.get('offset');
    return reply(200, [...F.rows.values()].filter(r => !from || Date.parse(r.at) >= Date.parse(from)).sort((p, q) => p.at.localeCompare(q.at)).slice(s, s + l));
  };
  return F;
}
