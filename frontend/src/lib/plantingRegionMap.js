import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_MAP_CENTER = [16, 107.8];

export function isMapPoint(point) {
  return Number.isFinite(point?.lat) && Number.isFinite(point?.lng)
    && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}

export function getRegionBounds(region) {
  const boundary = region.boundary;
  return Array.isArray(boundary) && boundary.length >= 3 && boundary.every(isMapPoint) ? boundary : [];
}

export function addRegionLayer(region, style) {
  const boundary = getRegionBounds(region);
  if (boundary.length) return L.polygon(boundary, style);
  if (isMapPoint(region.center)) return L.circleMarker(region.center, { radius: 7, ...style });
  return null;
}

export function createMap(element, { onTileStatus } = {}) {
  const map = L.map(element).setView(DEFAULT_MAP_CENTER, 6);
  const streets = L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri',
  });
  let streetErrors = 0;
  let satelliteErrors = 0;
  let switched = false;
  const onStreetError = () => {
    streetErrors += 1;
    if (streetErrors >= 3 && !switched && map.hasLayer(streets)) {
      switched = true;
      map.removeLayer(streets);
      satellite.addTo(map);
      onTileStatus?.('fallback');
    }
  };
  const onSatelliteError = () => {
    satelliteErrors += 1;
    if (satelliteErrors >= 3 && map.hasLayer(satellite)) onTileStatus?.('error');
  };
  streets.on('tileerror', onStreetError);
  satellite.on('tileerror', onSatelliteError);
  streets.on('tileload', () => { streetErrors = 0; if (map.hasLayer(streets)) onTileStatus?.('loaded'); });
  satellite.on('tileload', () => { satelliteErrors = 0; if (map.hasLayer(satellite)) onTileStatus?.('loaded'); });
  L.control.layers({ 'Bản đồ đường': streets, 'Vệ tinh': satellite }).addTo(map);
  const resize = new ResizeObserver(() => map.invalidateSize({ pan: false }));
  resize.observe(element);
  return { map, destroy: () => { resize.disconnect(); map.remove(); } };
}

export function fitRegionLayers(map, group) {
  const bounds = group.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 17 });
  else map.setView(DEFAULT_MAP_CENTER, 6);
}

export default L;
