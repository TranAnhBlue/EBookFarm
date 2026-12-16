import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Space } from 'antd';
import L from '../lib/plantingRegionGeoman';
import geomanVi from '../lib/geomanVi';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import { addRegionLayer, createMap, fitRegionLayers, getRegionBounds, isMapPoint } from '../lib/plantingRegionMap';
import { findRegionOverlap } from '../lib/plantingRegionOverlap';

const EDIT_EVENTS = 'pm:edit pm:update pm:vertexadded pm:vertexremoved pm:markerdragend';
const EDIT_STYLE = { color: '#15803d', weight: 3, fillOpacity: 0.2 };

export default function PlantingRegionMapEditor({ region, regions, editable, onBoundaryChange, location }) {
  const element = useRef(null);
  const editor = useRef(null);
  const [tileStatus, setTileStatus] = useState('loading');
  const [overlapError, setOverlapError] = useState('');

  useEffect(() => {
    const { map, destroy } = createMap(element.current, { onTileStatus: setTileStatus });
    const neighbors = L.featureGroup().addTo(map);
    const current = L.featureGroup().addTo(map);
    let polygon;
    let locationMarker;
    let initializedViewport = false;
    const initialBoundary = region ? getRegionBounds(region) : [];
    let neighborsData = regions;
    let lastValid = initialBoundary.map(({ lat, lng }) => ({ lat, lng }));
    let reverting = false;

    const reportBoundary = () => {
      if (reverting) return;
      const points = polygon ? polygon.getLatLngs()[0].map(({ lat, lng }) => ({ lat, lng })) : [];
      try {
        const conflict = findRegionOverlap(points, neighborsData, region?._id);
        if (conflict) {
          setOverlapError(`Ranh giới chồng lấn vùng ${conflict.name || conflict.code}. Hãy chỉnh lại đường ranh giới.`);
          reverting = true;
          if (lastValid.length) {
            polygon.pm.disable();
            polygon.setLatLngs(lastValid);
            polygon.pm.enable({ allowSelfIntersection: false, snappable: true });
          } else {
            current.clearLayers();
            polygon = null;
          }
          reverting = false;
          return;
        }
      } catch {
        setOverlapError('Không kiểm tra được ranh giới. Hãy vẽ hoặc chỉnh lại vùng.');
        if (polygon && lastValid.length) {
          reverting = true;
          polygon.pm.disable();
          polygon.setLatLngs(lastValid);
          polygon.pm.enable({ allowSelfIntersection: false, snappable: true });
          reverting = false;
        } else { current.clearLayers(); polygon = null; }
        return;
      }
      setOverlapError('');
      lastValid = points;
      onBoundaryChange(points);
    };

    const installPolygon = (layer) => {
      current.clearLayers();
      polygon = layer;
      current.addLayer(layer);
      if (editable) {
        polygon.on(EDIT_EVENTS, reportBoundary);
        polygon.pm.enable({ allowSelfIntersection: false, snappable: true });
      }
    };

    if (region) {
      const initialLayer = addRegionLayer(region, { ...EDIT_STYLE, pmIgnore: !initialBoundary.length });
      if (initialBoundary.length) installPolygon(initialLayer);
      else if (initialLayer) current.addLayer(initialLayer);
    }

    if (editable) {
      map.pm.setLang('vi', geomanVi, 'en');
      map.pm.setGlobalOptions({ allowSelfIntersection: false, removeLayerBelowMinVertexCount: false, snappable: true, snapDistance: 20 });
      map.pm.addControls({
        position: 'topleft', drawPolygon: true, editMode: false,
        drawMarker: false, drawCircleMarker: false, drawPolyline: false,
        drawRectangle: false, drawCircle: false, drawText: false, dragMode: false,
        cutPolygon: false, removalMode: false, rotateMode: false,
      });
      map.pm.setPathOptions(EDIT_STYLE);
      map.pm.Toolbar.setButtonDisabled('drawPolygon', Boolean(polygon));
      map.on('pm:create', ({ layer }) => {
        installPolygon(layer);
        reportBoundary();
        map.pm.Toolbar.setButtonDisabled('drawPolygon', Boolean(polygon));
      });
    }

    editor.current = {
      updateNeighbors(items) {
        neighborsData = items;
        neighbors.clearLayers();
        for (const item of items) {
          if (item._id === region?._id || !getRegionBounds(item).length) continue;
          addRegionLayer(item, { color: '#64748b', dashArray: '6 5', fill: false, interactive: false, pmIgnore: true }).addTo(neighbors);
        }
        if (!initializedViewport || (!current.getLayers().length && !polygon && map.getZoom() === 6)) {
          fitRegionLayers(map, current.getLayers().length ? current : neighbors);
          initializedViewport = true;
        }
      },
      reset(restore) {
        map.pm.disableDraw();
        map.pm.disableGlobalEditMode();
        reverting = true;
        polygon?.pm?.disable();
        current.clearLayers();
        polygon = null;
        reverting = false;
        lastValid = restore ? initialBoundary.map(({ lat, lng }) => ({ lat, lng })) : [];
        setOverlapError('');
        if (restore && region) {
          const restored = addRegionLayer(region, { ...EDIT_STYLE, pmIgnore: !initialBoundary.length });
          if (initialBoundary.length) installPolygon(restored);
          else if (restored) current.addLayer(restored);
          if (restored) fitRegionLayers(map, current);
          map.pm.Toolbar.setButtonDisabled('drawPolygon', Boolean(polygon));
          onBoundaryChange(initialBoundary, false);
        } else {
          map.pm.Toolbar.setButtonDisabled('drawPolygon', false);
          reportBoundary();
        }
      },
      locate(point) {
        if (isMapPoint(point)) {
          if (locationMarker) map.removeLayer(locationMarker);
          locationMarker = L.circleMarker(point, { radius: 8, color: '#fff', weight: 2, fillColor: '#1677ff', fillOpacity: 1, pmIgnore: true }).addTo(map);
          locationMarker.bindTooltip('Vị trí tìm được');
          map.flyTo(point, 17);
        }
      },
    };

    return () => {
      editor.current = null;
      destroy();
    };
  }, [editable, onBoundaryChange, region]);

  useEffect(() => { editor.current?.updateNeighbors(regions); }, [regions, region, editable, onBoundaryChange]);
  useEffect(() => { editor.current?.locate(location); }, [location]);

  return (
    <>
      {tileStatus === 'fallback' && <Alert type="warning" showIcon message="Không tải được bản đồ đường, đang thử ảnh vệ tinh." style={{ marginBottom: 12 }} />}
      {tileStatus === 'error' && <Alert type="error" showIcon message="Không tải được nền bản đồ" description="Kiểm tra kết nối đến OpenStreetMap và Esri, sau đó tải lại trang. Các ranh giới vẫn có thể được hiển thị nếu đã có dữ liệu." style={{ marginBottom: 12 }} />}
      {overlapError && <Alert type="error" showIcon message={overlapError} style={{ marginBottom: 12 }} />}
      <div ref={element} aria-label="Bản đồ ranh giới vùng trồng" style={{ height: 'clamp(340px, 52vh, 480px)', borderRadius: 8, zIndex: 0 }} />
      {editable && (
        <Space wrap style={{ marginTop: 12 }}>
          <Button danger onClick={() => editor.current?.reset(false)}>Xóa ranh giới</Button>
          {region && <Button onClick={() => editor.current?.reset(true)}>Khôi phục ranh giới</Button>}
        </Space>
      )}
    </>
  );
}
