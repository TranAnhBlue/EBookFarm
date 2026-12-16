const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRegionPolicy } = require('../src/utils/plantingRegionPolicy');
const { readBoundary } = require('../src/utils/plantingRegionGeometry');

const boundary = [{ lat: 21, lng: 105 }, { lat: 21, lng: 105.001 }, { lat: 21.001, lng: 105.001 }];
const draft = { code: 'VT-1', name: 'Vùng 1', status: 'Draft', boundary: [], areaM2: 0 };
const active = { ...draft, status: 'Active', address: 'Hà Nội', areaM2: 100, boundary };

test('incomplete draft is allowed but blank name is not', () => {
  assert.equal(validateRegionPolicy(null, draft, false), null);
  assert.match(validateRegionPolicy(null, { ...draft, name: '  ' }, false), /Tên/);
});

test('new region starts as draft', () => {
  assert.match(validateRegionPolicy(null, active, true), /bản nháp/);
});

test('activation requires address, positive area and boundary', () => {
  assert.match(validateRegionPolicy(draft, { ...active, address: ' ' }, true), /địa chỉ/);
  assert.match(validateRegionPolicy(draft, { ...active, areaM2: 0 }, true), /Diện tích/);
  assert.match(validateRegionPolicy(draft, { ...active, boundary: [] }, true), /ranh giới/);
  assert.equal(validateRegionPolicy(draft, active, true), null);
});

test('only authorized roles may change state; archived regions restore to draft', () => {
  assert.match(validateRegionPolicy(draft, active, false), /giám đốc/);
  const archived = { ...draft, status: 'Archived' };
  assert.match(validateRegionPolicy(archived, active, true), /khôi phục/);
  assert.match(validateRegionPolicy(archived, archived, true), /chỉ được xem/);
  assert.equal(validateRegionPolicy(archived, draft, true), null);
});

test('boundary area is computed and self-intersecting polygons are rejected', () => {
  assert.ok(readBoundary(boundary).areaM2 > 0);
  assert.equal(readBoundary([{lat: 0, lng: 0}, {lat: 1, lng: 1}, {lat: 1, lng: 0}, {lat: 0, lng: 1}]), null);
});
