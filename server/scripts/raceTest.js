// Race test: 5 parallel POST /loans (qty 1) against an item with 3 units.
// Expected: exactly 3 x 201 and 2 x 409.
const API = process.env.API || 'http://localhost:4000';

async function json(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}
const login = async (email, password) => (await json('POST', '/auth/login', null, { email, password })).body.token;

(async () => {
  const staff = await login('staff@cui.edu.pk', 'staff123');
  const student = await login('studentA@cui.edu.pk', 'student123');

  const item = (await json('POST', '/equipment', staff, { name: `Race item ${Date.now()}`, totalQty: 3 })).body;
  console.log(`Created equipment #${item.id} with ${item.total_qty} units`);

  const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const results = await Promise.all(
    Array.from({ length: 5 }, () => json('POST', '/loans', student, { equipmentId: item.id, quantity: 1, dueDate: due }))
  );
  const codes = results.map((r) => r.status);
  console.log('Status codes:', codes.join(', '));

  const after = (await json('GET', `/equipment/${item.id}`, staff)).body;
  const ok = codes.filter((c) => c === 201).length === 3 && codes.filter((c) => c === 409).length === 2 && after.available_qty === 0;
  console.log(`available_qty after race: ${after.available_qty}`);
  console.log(ok ? 'PASS: exactly 3 x 201 and 2 x 409' : 'FAIL');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
