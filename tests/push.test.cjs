// Runs the message-notification function against a fake database and fake messaging.
const Module = require('module');
const assert = require('assert/strict');
const path = require('path');
const handlers = {};
let store = {}, sent = [];
const get = p => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), store);
const setv = (p, v) => { const ks = p.split('/').filter(Boolean); let o = store; ks.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; }); o[ks[ks.length - 1]] = v; };
const ref = p => ({
  get: async () => ({ val: () => get(p) ?? null, exists: () => get(p) != null }),
  transaction: async fn => { const nv = fn(get(p)); if (nv === undefined) return { committed: false }; setv(p, nv); return { committed: true }; },
  update: async w => Object.entries(w).forEach(([k, v]) => setv(k, v)),
});
const fakes = {
  'firebase-functions/v2/database': { onValueWritten: (o, f) => f, onValueCreated: (o, f) => { handlers[o.ref] = f; return f; } },
  'firebase-functions/v2/tasks': { onTaskDispatched: (o, f) => f },
  'firebase-functions/v2': { setGlobalOptions: () => {} },
  'firebase-functions/logger': { warn: () => {}, info: () => {} },
  'firebase-admin/app': { initializeApp: () => {} },
  'firebase-admin/database': { getDatabase: () => ({ ref: p => (p ? ref(p) : ref('')) }) },
  'firebase-admin/messaging': { getMessaging: () => ({ sendEach: async msgs => { sent.push(...msgs); return { successCount: msgs.length, responses: msgs.map(() => ({ success: true })) }; } }) },
  'firebase-admin/functions': { getFunctions: () => ({ taskQueue: () => ({ enqueue: async () => {} }) }) },
};
const orig = Module._load;
Module._load = function (req, ...a) { return fakes[req] || orig.call(this, req, ...a); };
require(path.join(__dirname, '../server/functions/index.js'));
const chat = handlers['/chats/{cid}/msgs/{mid}'];
assert.ok(chat, 'chatPush is registered on new messages');
const A = 'aaaaaaaaaaaa', B = 'bbbbbbbbbbbb', cid = A + '_' + B;
const fire = (m, mid = 'm' + Math.random()) => chat({ params: { cid, mid }, data: { val: () => m } });
const reset = () => { store = { users: { [B]: { push: { tok: { k1: { t: 'TOKEN_B' } } } } }, inbox: { [B]: { [cid]: { n: 'Al' } } } }; sent = []; };
let n = 0; const t = async (name, fn) => { reset(); await fn(); n++; console.log('ok -', name); };
(async () => {
  await t('a message reaches the other person with sender name and text', async () => {
    await fire({ u: A, t: 'see you at 6', ts: Date.now() });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].token, 'TOKEN_B');
    assert.equal(sent[0].data.title, 'Al');
    assert.equal(sent[0].data.body, 'see you at 6');
    assert.equal(sent[0].data.url, './#chat-' + A);
    assert.equal(sent[0].data.tag, 'chat-' + cid);
  });
  await t('no alert when Messages notifications are switched off', async () => {
    setv(`users/${B}/push/prefs/chat`, false);
    await fire({ u: A, t: 'hi' });
    assert.equal(sent.length, 0);
  });
  await t('no alert from someone they blocked', async () => {
    setv(`users/${B}/blocked/${A}`, { ts: 1 });
    await fire({ u: A, t: 'hi' });
    assert.equal(sent.length, 0);
  });
  await t('no alert while they are looking at the chat', async () => {
    setv(`chats/${cid}/read/${B}`, Date.now() - 3000);
    await fire({ u: A, t: 'hi' });
    assert.equal(sent.length, 0);
  });
  await t('a burst of messages buzzes once', async () => {
    await fire({ u: A, t: '1' }); await fire({ u: A, t: '2' }); await fire({ u: A, t: '3' });
    assert.equal(sent.length, 1);
  });
  await t('a sender who is not part of the chat is ignored', async () => {
    await fire({ u: 'cccccccccccc', t: 'hi' });
    assert.equal(sent.length, 0);
  });
  await t('long messages are shortened on the lock screen', async () => {
    await fire({ u: A, t: 'x'.repeat(500) });
    assert.equal(sent[0].data.body.length, 120);
  });
  console.log(`\n${n} tests passed`);
})().catch(e => { console.error(e); process.exit(1); });
