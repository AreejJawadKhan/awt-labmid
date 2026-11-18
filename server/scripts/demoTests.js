// Runs every demo check from the brief against a running API:
//   auth (401/403), transition (409), cache (HIT/MISS), privacy (socket rooms), race (201x3, 409x2)
// Usage: node scripts/demoTests.js   (server must be running and seeded)
const { io } = require('socket.io-client');
const API = process.env.API || 'http://localhost:4000';

let failures = 0;
const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`);
  if (!cond) failures++;
};

async function call(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, cache: res.headers.get('x-cache'), body: text ? JSON.parse(text) : null };
}
const login = async (email, password) => (await call('POST', '/auth/login', null, { email, password })).body.token;
const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connect(token) {
  return new Promise((resolve, reject) => {
    const s = io(API, { auth: { token }, transports: ['websocket'] });
    s.events = [];
    s.onAny((event, payload) => s.events.push({ event, payload }));
    s.on('ready', () => resolve(s));
    s.on('connect_error', reject);
  });
}

(async () => {
  const staff = await login('staff@cui.edu.pk', 'staff123');
  const a = await login('studentA@cui.edu.pk', 'student123');
  const b = await login('studentB@cui.edu.pk', 'student123');

  console.log('\n== Auth ==');
  let r = await call('GET', '/equipment');
  check('No token -> 401', r.status === 401, String(r.status));
  r = await call('POST', '/equipment', a, { name: 'Hack', totalQty: 1 });
  check('Student POST /equipment -> 403', r.status === 403, String(r.status));
  check('Student GET /equipment/1/loans -> 403', (await call('GET', '/equipment/1/loans', a)).status === 403);
  r = await call('GET', '/equipment', a);
  check('Student can read equipment -> 200', r.status === 200);

  console.log('\n== Cache ==');
  const item = (await call('POST', '/equipment', staff, { name: `Cache item ${Date.now()}`, totalQty: 4 })).body;
  const first = await call('GET', '/equipment', a);
  const second = await call('GET', '/equipment', a);
  check('1st GET /equipment is MISS', first.cache === 'MISS', first.cache);
  check('2nd GET /equipment is HIT', second.cache === 'HIT', second.cache + (second.cache === 'MISS' ? ' (is Redis running?)' : ''));

  console.log('\n== Privacy (sockets) ==');
  const sa = await connect(a);
  const sb = await connect(b);
  const ss = await connect(staff);
  const loanRes = await call('POST', '/loans', a, { equipmentId: item.id, quantity: 1, dueDate: due });
  check('Student A creates loan -> 201', loanRes.status === 201, String(loanRes.status));
  await sleep(300);
  const has = (s, ev) => s.events.some((e) => e.event === ev);
  check('Student A gets loan:changed', has(sa, 'loan:changed'));
  check('Student B does NOT get loan:changed', !has(sb, 'loan:changed'));
  check('Staff gets loan:changed', has(ss, 'loan:changed'));
  check('Student B gets availability:changed', has(sb, 'availability:changed'));
  [sa, sb, ss].forEach((s) => s.close());

  const third = await call('GET', '/equipment', a);
  const updated = third.body.find((e) => e.id === item.id);
  check('GET after loan is MISS (invalidated)', third.cache === 'MISS', third.cache);
  check('...and shows new count 3', updated && updated.available_qty === 3, String(updated?.available_qty));

  console.log('\n== Scoping ==');
  const loan = loanRes.body.loan;
  check('Student B GET /loans/:id of A -> 404', (await call('GET', `/loans/${loan.id}`, b)).status === 404);
  const bList = (await call('GET', '/loans', b)).body;
  check('Student B list has no A loans', bList.every((l) => l.user_id !== loan.user_id));
  check('Staff nested GET /equipment/:id/loans -> 1 loan',
    (await call('GET', `/equipment/${item.id}/loans`, staff)).body.length === 1);
  check('Student B cannot cancel A loan -> 404',
    (await call('PATCH', `/loans/${loan.id}/status`, b, { status: 'cancelled' })).status === 404);

  console.log('\n== Transitions ==');
  check('Student cannot confirm -> 403',
    (await call('PATCH', `/loans/${loan.id}/status`, a, { status: 'confirmed' })).status === 403);
  check('pending -> confirmed 200', (await call('PATCH', `/loans/${loan.id}/status`, staff, { status: 'confirmed' })).status === 200);
  check('confirmed -> completed 200', (await call('PATCH', `/loans/${loan.id}/status`, staff, { status: 'completed' })).status === 200);
  r = await call('PATCH', `/loans/${loan.id}/status`, staff, { status: 'pending' });
  check('completed -> pending 409', r.status === 409, `${r.status} ${r.body?.error?.code}`);
  const afterComplete = (await call('GET', `/equipment/${item.id}`, staff)).body;
  check('Units released on completed (back to 4)', afterComplete.available_qty === 4, String(afterComplete.available_qty));

  console.log('\n== Race ==');
  const race = (await call('POST', '/equipment', staff, { name: `Race item ${Date.now()}`, totalQty: 3 })).body;
  const codes = (await Promise.all(Array.from({ length: 5 }, () =>
    call('POST', '/loans', a, { equipmentId: race.id, quantity: 1, dueDate: due })))).map((x) => x.status);
  check('5 parallel loans on 3 units -> 3x201, 2x409',
    codes.filter((c) => c === 201).length === 3 && codes.filter((c) => c === 409).length === 2, codes.join(','));

  console.log(`\n${failures === 0 ? 'ALL TESTS PASSED' : failures + ' FAILURE(S)'}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
