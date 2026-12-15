import { intersection } from 'polyclip-ts';

function asPolygon(points) {
  if (!Array.isArray(points) || points.length < 3) return null;
  const ring = points.map(({ lat, lng }) => [lng, lat]);
  ring.push([...ring[0]]);
  return [ring];
}

export function findRegionOverlap(points, regions, excludedId) {
  const polygon = asPolygon(points);
  if (!polygon) return null;
  for (const region of regions) {
    if (String(region._id) === String(excludedId)) continue;
    const other = asPolygon(region.boundary);
    if (!other) continue;
    if (intersection(polygon, other).length > 0) return region;
  }
  return null;
}
