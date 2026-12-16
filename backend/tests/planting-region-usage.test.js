const test = require('node:test');
const assert = require('node:assert/strict');
const PlantingRegion = require('../src/models/PlantingRegion');
const User = require('../src/models/User');
const FarmJournal = require('../src/models/FarmJournal');
const HtxJournal = require('../src/models/HtxJournal');
const DailyJournalEntry = require('../src/models/DailyJournalEntry');
const { deletePlantingRegion, savePlantingRegion } = require('../src/controllers/plantingRegionController');

function response() { return { statusCode: 200, status(n) { this.statusCode = n; return this; }, json(value) { this.body = value; return this; } }; }

test('linked region cannot be deleted or suspended while a journal is active', async () => {
  const originals = [PlantingRegion.findOne, PlantingRegion.findOneAndDelete, User.find, FarmJournal.exists, HtxJournal.exists, DailyJournalEntry.exists];
  const region = { _id: 'region', htxId: 'htx', code: 'VT-1', name: 'Vùng 1', status: 'Active', address: 'Hà Nội', areaM2: 100, boundary: [], farmerIds: ['farmer'] };
  let deleted = false;
  PlantingRegion.findOne = async () => region;
  PlantingRegion.findOneAndDelete = async () => { deleted = true; };
  User.find = () => ({ select: async () => [{ _id: 'farmer' }] });
  FarmJournal.exists = async () => ({ _id: 'journal' });
  HtxJournal.exists = async () => null;
  DailyJournalEntry.exists = async () => null;
  const req = { user: { _id: 'htx', role: 'HTX_DIRECTOR' }, params: { id: 'region' }, body: { status: 'Suspended' } };
  try {
    const deleteRes = response();
    await deletePlantingRegion(req, deleteRes);
    assert.equal(deleteRes.statusCode, 409);
    assert.equal(deleted, false);
    const saveRes = response();
    await savePlantingRegion(req, saveRes);
    assert.equal(saveRes.statusCode, 409);
  } finally {
    [PlantingRegion.findOne, PlantingRegion.findOneAndDelete, User.find, FarmJournal.exists, HtxJournal.exists, DailyJournalEntry.exists] = originals;
  }
});
