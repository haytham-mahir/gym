// Tests for the messenger logic in chat.js, with Firebase and the page stubbed out.
import fs from 'fs';
import vm from 'vm';
import assert from 'assert/strict';

const src = (() => { const h = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'); const a = h.indexOf('/* ═══════════════════════════════════════════════════════════\n   MESSAGES'); const b = h.indexOf('Object.assign(window,{openChat'); return h.slice(a, b); })();
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('ok -', name); };

function makeEnv(opts = {}) {
  const store = {};
  const db = { msgs: new Set(opts.existing || []), writes: [] };
  const ctx = {
    console, Date, Math, JSON, String, Number, Array, Map, Set, Object, Promise, setTimeout, clearTimeout,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: { getElementById: () => null, addEventListener: () => {}, hidden: false },
    matchMedia: () => ({ matches: false }),
    user: { uid: 'aaaaaaaaaaaa' }, friends: { bbbbbbbbbbbb: { n: 'Bea', u: 'bea' } }, BLOCKED: {},
    pubCache: new Map(), db: {}, tab: 'train', hubTab: 'feed', online: true,
    esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    num: v => { const n = parseFloat(v); return isFinite(n) ? n : 0; },
    myCard: () => ({ n: 'Al', u: 'al' }),
    serverTimestamp: () => ({ '.sv': 'timestamp' }),
    hubRef: p => ({ p }), rootRef: () => ({ p: '/' }),
    push: r => ({ key: 'm' + Math.random().toString(36).slice(2, 8) }),
    update: async (r, w) => {
      db.writes.push(w);
      const key = Object.keys(w).find(k => k.includes('/msgs/'));
      const mid = key.split('/msgs/')[1];
      if (opts.fail === 'network') throw new Error('Timed out');
      if (opts.fail === 'refused' || db.msgs.has(mid)) throw new Error('PERMISSION_DENIED');
      db.msgs.add(mid);
    },
    get: async r => ({ exists: () => db.msgs.has(String(r.p).split('/msgs/')[1]) }),
    withTimeout: p => p,
    classifyErr: e => (/PERMISSION/.test(e.message) ? 'blocked' : 'offline'),
    toast: () => {}, buzz: () => {}, paintHubBadges: () => {}, paintHubList: () => {}, paintAvatars: () => {},
    hubListen: () => {}, navPush: () => {}, navPopIf: () => {}, detach: () => {},
    window: { addEventListener: () => {}, innerWidth: 390, innerHeight: 844 },
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { ctx, db, store };
}

await test('chat id is the same from both sides', () => {
  const { ctx } = makeEnv();
  assert.equal(ctx.cidFor('zz1', 'aa2'), ctx.cidFor('aa2', 'zz1'));
  assert.equal(ctx.cidFor('aa2', 'zz1'), 'aa2_zz1');
});

await test('message text cannot inject HTML or script links', () => {
  const { ctx } = makeEnv();
  const out = ctx.linkify('<img src=x onerror=alert(1)> javascript:alert(1) https://ok.example/a?b=1&c=2.\nline2');
  assert.ok(!out.includes('<img'));
  assert.ok(out.includes('&lt;img'));
  assert.ok(!/href="javascript/i.test(out));
  assert.ok(out.includes('<a href="https://ok.example/a?b=1&amp;c=2"'));
  assert.ok(out.includes('<br>line2'));
  assert.ok(out.includes('rel="noopener noreferrer nofollow"'));
});

await test('outbox keeps one copy per message', () => {
  const { ctx } = makeEnv();
  ctx.outboxPut({ mid: 'm1', t: 'a' });
  ctx.outboxPut({ mid: 'm1', t: 'a' });
  ctx.outboxPut({ mid: 'm2', t: 'b' });
  assert.equal(ctx.outbox().length, 2);
  ctx.outboxDrop('m1');
  assert.deepEqual(ctx.outbox().map(x => x.mid), ['m2']);
});

await test('a delivered message leaves the outbox and writes both inbox rows', async () => {
  const { ctx, db } = makeEnv();
  const e = { cid: 'aaaaaaaaaaaa_bbbbbbbbbbbb', mid: 'm1', to: 'bbbbbbbbbbbb', t: '  hello  ', at: 1 };
  ctx.outboxPut(e);
  await ctx.deliverChat(e);
  assert.equal(ctx.outbox().length, 0);
  const w = db.writes[0];
  assert.equal(w['chats/aaaaaaaaaaaa_bbbbbbbbbbbb/msgs/m1'].u, 'aaaaaaaaaaaa');
  assert.equal(w['inbox/bbbbbbbbbbbb/aaaaaaaaaaaa_bbbbbbbbbbbb/by'], 'aaaaaaaaaaaa');
  assert.equal(w['inbox/bbbbbbbbbbbb/aaaaaaaaaaaa_bbbbbbbbbbbb/n'], 'Al');
  assert.equal(w['inbox/aaaaaaaaaaaa/aaaaaaaaaaaa_bbbbbbbbbbbb/n'], 'Bea');
  assert.ok(!('inbox/bbbbbbbbbbbb/aaaaaaaaaaaa_bbbbbbbbbbbb/r' in w), 'never touches the other person’s read time');
});

await test('re-sending a message that already landed counts as sent, not as an error', async () => {
  const { ctx, db } = makeEnv({ existing: ['m9'] });
  const e = { cid: 'aaaaaaaaaaaa_bbbbbbbbbbbb', mid: 'm9', to: 'bbbbbbbbbbbb', t: 'hi', at: 1 };
  ctx.outboxPut(e);
  await ctx.deliverChat(e);
  assert.equal(ctx.outbox().length, 0);
  assert.equal(db.msgs.size, 1, 'no duplicate');
});

await test('a refused message is marked so the user can see it was not sent', async () => {
  const { ctx } = makeEnv({ fail: 'refused' });
  const e = { cid: 'aaaaaaaaaaaa_bbbbbbbbbbbb', mid: 'm2', to: 'bbbbbbbbbbbb', t: 'hi', at: 1 };
  ctx.outboxPut(e);
  await ctx.deliverChat(e);
  assert.equal(ctx.outbox()[0].failed, 'refused');
});

await test('no signal: the message stays queued and is retried on reconnect, refused ones are not', async () => {
  const env = makeEnv({ fail: 'network' });
  const { ctx } = env;
  const a = { cid: 'aaaaaaaaaaaa_bbbbbbbbbbbb', mid: 'm3', to: 'bbbbbbbbbbbb', t: 'one', at: 1 };
  const b = { cid: 'aaaaaaaaaaaa_bbbbbbbbbbbb', mid: 'm4', to: 'bbbbbbbbbbbb', t: 'two', at: 2, failed: 'refused' };
  ctx.outboxPut(a); ctx.outboxPut(b);
  await ctx.deliverChat(a);
  assert.equal(ctx.outbox().find(x => x.mid === 'm3').failed, 'network');
  // connection comes back
  ctx.update = async (r, w) => { env.db.writes.push(w); env.db.msgs.add(Object.keys(w).find(k => k.includes('/msgs/')).split('/msgs/')[1]); };
  ctx.flushOutbox();
  await new Promise(r => setTimeout(r, 20));
  assert.deepEqual(ctx.outbox().map(x => x.mid), ['m4'], 'queued one sent, refused one left for the user to retry');
});

await test('the same message is never sent twice at the same time', async () => {
  const { ctx, db } = makeEnv();
  const e = { cid: 'aaaaaaaaaaaa_bbbbbbbbbbbb', mid: 'm5', to: 'bbbbbbbbbbbb', t: 'hi', at: 1 };
  ctx.outboxPut(e);
  await Promise.all([ctx.deliverChat(e), ctx.deliverChat(e), ctx.deliverChat(e)]);
  assert.equal(db.writes.length, 1);
});

await test('unread count ignores my own last message, read chats and blocked people', () => {
  const { ctx } = makeEnv();
  vm.runInContext(`inbox={
    aaaaaaaaaaaa_bbbbbbbbbbbb:{w:'ignored',by:'bbbbbbbbbbbb',ts:10,r:5},
    aaaaaaaaaaaa_yyyyyyyyyyyy:{by:'aaaaaaaaaaaa',ts:10,r:5},
    aaaaaaaaaaaa_zzzzzzzzzzzz:{by:'zzzzzzzzzzzz',ts:10,r:12},
    aaaaaaaaaaaa_qqqqqqqqqqqq:{by:'qqqqqqqqqqqq',ts:10,r:0}};`, ctx);
  ctx.BLOCKED.qqqqqqqqqqqq = true;
  assert.equal(ctx.chatUnread(), 1);
});

await test('day labels', () => {
  const { ctx } = makeEnv();
  assert.equal(ctx.dayLabel(Date.now()), 'Today');
  assert.equal(ctx.dayLabel(Date.now() - 864e5), 'Yesterday');
});

await test('the chat partner comes from the chat id, never from a field the other person wrote', () => {
  const { ctx } = makeEnv();
  assert.equal(ctx.chatOther('aaaaaaaaaaaa_bbbbbbbbbbbb'), 'bbbbbbbbbbbb');
  assert.equal(ctx.chatOther('bbbbbbbbbbbb_aaaaaaaaaaaa'), 'bbbbbbbbbbbb');
});

console.log(`\n${passed} tests passed`);
