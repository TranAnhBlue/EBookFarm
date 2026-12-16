const test = require('node:test');
const assert = require('node:assert/strict');
const FarmJournal = require('../src/models/FarmJournal');
const { createJournal } = require('../src/controllers/journalController');

function response() { return { statusCode: 200, status(n) { this.statusCode = n; return this; }, json(value) { this.body = value; return this; } }; }

test('repeat import returns the existing journal for the current user', async () => {
  const originalInit = FarmJournal.init;
  const originalFind = FarmJournal.findOne;
  let filter;
  FarmJournal.init = async () => {};
  FarmJournal.findOne = async query => { filter = query; return { _id: 'saved' }; };
  try {
    const res = response();
    await createJournal({ body: { status: 'Draft', legacyImportKey: 'browser:book-1' }, user: { _id: 'user-1' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.alreadyImported, true);
    assert.deepEqual(filter, { userId: 'user-1', legacyImportKey: 'browser:book-1' });
  } finally { FarmJournal.init = originalInit; FarmJournal.findOne = originalFind; }
});

test('legacy import cannot create an already approved journal', async () => {
  const res = response();
  await createJournal({ body: { status: 'Verified', legacyImportKey: 'browser:book-1' }, user: { _id: 'user-1' } }, res);
  assert.equal(res.statusCode, 400);
});
