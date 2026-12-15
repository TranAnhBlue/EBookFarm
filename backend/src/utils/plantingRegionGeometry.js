const { area } = require('@turf/area');
const { featureCollection, polygon } = require('@turf/helpers');
const { intersect } = require('@turf/intersect');
const { kinks } = require('@turf/kinks');

function toPolygon(boundary) {
  if (!Array.isArray(boundary) || boundary.some(point => (
    !Number.isFinite(point?.lat) || !Number.isFinite(point?.lng)
    || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180
  ))) return null;

  const ring = boundary.map(({ lat, lng }) => [lng, lat]);
  const first = ring[0];
  const last = ring.at(-1);
  if (first && first[0] === last[0] && first[1] === last[1]) ring.pop();
  if (ring.length < 3 || new Set(ring.map(String)).size !== ring.length) return null;

  const shape = polygon([[...ring, first]]);
  return kinks(shape).features.length || area(shape) < 0.01 ? null : shape;
}

function readBoundary(boundary) {
  if (Array.isArray(boundary) && !boundary.length) return { boundary: [] };
  const shape = toPolygon(boundary);
  if (!shape) return null;

  const points = shape.geometry.coordinates[0].slice(0, -1).map(([lng, lat]) => ({ lat, lng }));
  const sums = points.reduce((total, point) => ({ lat: total.lat + point.lat, lng: total.lng + point.lng }), { lat: 0, lng: 0 });
  return {
    shape,
    boundary: points,
    areaM2: Math.round(area(shape) * 100) / 100,
    center: { lat: sums.lat / points.length, lng: sums.lng / points.length },
  };
}

function overlapsBoundary(shape, boundary) {
  const other = toPolygon(boundary);
  if (!other) return false;

  const overlap = intersect(featureCollection([shape, other]));
  return Boolean(overlap && area(overlap) > 0);
}

module.exports = { readBoundary, overlapsBoundary };
