const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../src/models/User');
const FarmJournal = require('../src/models/FarmJournal');
const { registerUser } = require('../src/controllers/authController');
const { checkEditPermission } = require('../src/middlewares/journalHistoryMiddleware');
const { addItem, distributeItem, consumeItem } = require('../src/controllers/inventoryController');

function response() {
  return { statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.body = data; return this; } };
}

test('public registration cannot grant an administrator role', async () => {
  const old = { findOne: User.findOne, create: User.create, find: User.find };
  let created;
  User.findOne = async () => null;
  User.find = async () => [];
  User.create = async data => { created = data; return { ...data, id: 'u1', _id: 'u1', toJSON() { return { role: this.role }; } }; };
  try {
    const res = response();
    await registerUser({ body: { email: 'farmer@example.test', password: 'test-password', role: 'ADMIN' } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(created.role, 'Farmer');
  } finally { Object.assign(User, old); }
});

test('inventory rejects invalid amounts and unauthorized distribution', async () => {
  for (const handler of [addItem, distributeItem, consumeItem]) {
    for (const quantity of [-1, 0, 'invalid']) {
      const res = response();
      await handler({ body: { quantity }, user: { _id: 'u1', role: 'Farmer' } }, res);
      assert.equal(res.statusCode, 400);
    }
  }
  const res = response();
  await distributeItem({ body: { quantity: 1 }, user: { _id: 'u1', role: 'Farmer' } }, res);
  assert.equal(res.statusCode, 403);
});

test('journal owners cannot verify their own draft', async () => {
  const original = FarmJournal.findById;
  FarmJournal.findById = async () => ({ userId: 'u1', status: 'Draft' });
  try {
    const res = response();
    let nextCalled = false;
    await checkEditPermission({ params: { id: 'j1' }, user: { id: 'u1', role: 'Farmer' }, body: { status: 'Verified' } }, res, () => { nextCalled = true; });
    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);
  } finally { FarmJournal.findById = original; }
});

test('serialized users do not expose credentials or reset tokens', () => {
  const user = new User({ username: 'test', email: 'test@example.test', password: 'secret', resetPasswordToken: 'token', portalCredentials: { apiKey: 'key', apiSecret: 'secret' } });
  const data = user.toJSON();
  assert.equal(data.password, undefined);
  assert.equal(data.resetPasswordToken, undefined);
  assert.equal(data.portalCredentials?.apiKey, undefined);
  assert.equal(data.portalCredentials?.apiSecret, undefined);
});
