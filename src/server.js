// 시흥도원초 3D 서버: 방(실시간 위치 나누기)과 선생님 설정 보관
// 방은 아무것도 저장하지 않는다. 모두 나가면 사라진다.
import { DurableObject } from 'cloudflare:workers';

const CAP = 30, MAX = 4096, TICK = 120;          // 한 방 인원, 한 사람 상태 크기, 모아 보내는 간격(ms)
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const sha = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, same = req.headers.get('origin') === url.origin;
    const room = /^\/room\/(dowon-\d{4})$/.exec(p);
    if (room) {
      if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'websocket' }, 426);
      if (!same) return json({ error: 'origin' }, 403);
      return env.ROOM.get(env.ROOM.idFromName(room[1])).fetch(req);
    }
    if (p === '/api/config' || p === '/api/login' || p === '/api/art' || p.startsWith('/_blob/')) {
      if (req.method !== 'GET' && !same) return json({ error: 'origin' }, 403);
      return env.STORE.get(env.STORE.idFromName('main')).fetch(req);
    }
    return new Response('없는 주소예요.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.people = new Map(); this.changed = new Map(); this.gone = new Set(); this.timer = null; this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a?.id) this.people.set(a.id, { ws, s: a.s || {} }); }   // 잠들었다 깬 경우
  }
  async fetch(req) {
    const token = new URL(req.url).searchParams.get('t') || '';
    if (!/^[\w-]{16,64}$/.test(token)) return json({ error: 'token' }, 400);
    const id = hex(await sha(token)).slice(0, 12), [client, ws] = Object.values(new WebSocketPair());
    const old = this.people.get(id);
    this.ctx.acceptWebSocket(ws);
    if (!old && this.people.size >= CAP) { ws.send('{"full":1}'); ws.close(4001, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    this.people.set(id, { ws, s: old?.s || {} }); this.gone.delete(id); this.save(id);
    if (old) try { old.ws.close(4002, 'replaced'); } catch {}
    ws.send(JSON.stringify({ me: id, all: Object.fromEntries([...this.people].map(([k, v]) => [k, v.s])) }));
    this.touch(id, {});
    return new Response(null, { status: 101, webSocket: client });
  }
  save(id) { const o = this.people.get(id); if (!o) return; try { o.ws.serializeAttachment({ id, s: o.s }); } catch { try { o.ws.serializeAttachment({ id, s: {} }); } catch {} } }
  who(ws) { const id = ws.deserializeAttachment()?.id; return id && this.people.get(id)?.ws === ws ? id : null; }
  webSocketMessage(ws, m) {
    const id = this.who(ws); if (!id || typeof m !== 'string' || m.length > MAX * 2) return;
    const now = Date.now(), r = this.rate.get(id) || { t: now, n: 0 }; if (now - r.t > 1000) { r.t = now; r.n = 0; } this.rate.set(id, r); if (++r.n > 25) return;
    let q; try { q = JSON.parse(m); } catch { return; } if (!q || typeof q !== 'object' || Array.isArray(q)) return;
    const o = this.people.get(id), s = { ...o.s, ...q }; for (const k in s) if (s[k] === null) delete s[k];
    if (JSON.stringify(s).length > MAX) return;
    o.s = s; this.touch(id, q);
  }
  touch(id, q) { this.changed.set(id, { ...this.changed.get(id), ...q }); this.timer ??= setTimeout(() => this.flush(), TICK); }
  flush() {
    this.timer = null; const u = Object.fromEntries(this.changed), x = [...this.gone], text = JSON.stringify({ u, ...(x.length ? { x } : {}) });
    for (const id of this.changed.keys()) this.save(id);
    this.changed.clear(); this.gone.clear();
    for (const { ws } of this.people.values()) try { ws.send(text); } catch {}
  }
  webSocketClose(ws) { this.bye(ws); }
  webSocketError(ws) { this.bye(ws); }
  bye(ws) { const id = this.who(ws); try { ws.close(); } catch {} if (!id) return; this.people.delete(id); this.changed.delete(id); this.rate.delete(id); this.gone.add(id); this.timer ??= setTimeout(() => this.flush(), TICK); }
}

export class Store extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.bad = { t: 0, n: 0 }; }
  async teacher(req) {                                                     // 선생님 암호 확인. 10분에 열 번 틀리면 잠시 막는다.
    if (!this.env.TEACHER_KEY) return json({ error: 'unset' }, 503);
    const now = Date.now(); if (now - this.bad.t > 6e5) this.bad = { t: now, n: 0 };
    if (this.bad.n >= 10) return json({ error: 'wait' }, 429);
    let given = ''; try { given = decodeURIComponent(req.headers.get('x-teacher') || ''); } catch {}
    if (hex(await sha(given)) !== hex(await sha(this.env.TEACHER_KEY))) { this.bad.n++; return json({ error: 'wrong' }, 401); }
    return null;
  }
  async fetch(req) {
    const p = new URL(req.url).pathname, m = req.method, st = this.ctx.storage;
    if (p === '/api/config' && m === 'GET') return json({ config: await st.get('config') ?? null });
    if (p.startsWith('/_blob/') && m === 'GET') {
      const b = await st.get('art:' + p.slice(7)); if (!b) return json({ error: 'none' }, 404);
      return new Response(b, { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable' } });
    }
    const no = await this.teacher(req); if (no) return no;
    if (p === '/api/login' && m === 'POST') return json({ ok: 1 });
    if (p === '/api/config' && m === 'PUT') {
      const t = await req.text(); if (t.length > 6e4) return json({ error: 'big' }, 413);
      let c; try { c = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
      await st.put('config', c);
      const used = new Set((Array.isArray(c?.arts) ? c.arts : []).map(a => 'art:' + a?.id));            // 하루 지난, 안 쓰는 그림 치우기
      for (const [k, at] of await st.list({ prefix: 'at:' })) { const a = 'art:' + k.slice(3); if (!used.has(a) && Date.now() - at > 864e5) await st.delete([a, k]); }
      return json({ ok: 1 });
    }
    if (p === '/api/art' && m === 'POST') {
      const b = new Uint8Array(await req.arrayBuffer()); if (b.length > 1.5e6 || b[0] !== 0xff || b[1] !== 0xd8) return json({ error: 'image' }, 400);
      if ((await st.list({ prefix: 'at:' })).size >= 200) return json({ error: 'many' }, 507);
      const id = crypto.randomUUID(); await st.put({ ['art:' + id]: b, ['at:' + id]: Date.now() }); return json({ id });
    }
    return json({ error: 'method' }, 405);
  }
}
