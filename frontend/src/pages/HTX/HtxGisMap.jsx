import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Descriptions, Drawer, Empty, List, Row, Select, Space, Statistic, Tag, Typography } from 'antd';
import { SyncOutlined } from '@ant-design/icons';
import api from '../../services/api';
import L, { addRegionLayer, createMap, fitRegionLayers, getRegionBounds } from '../../lib/plantingRegionMap';

const STATUS = {
  Active: { label: 'Hoạt động', color: 'green', stroke: '#15803d' },
  Draft: { label: 'Bản nháp', color: 'blue', stroke: '#2563eb' },
  Suspended: { label: 'Tạm dừng', color: 'orange', stroke: '#b45309' },
  Archived: { label: 'Lưu trữ', color: 'default', stroke: '#64748b' },
};

function RegionStatus({ status }) {
  return STATUS[status] ? <Tag color={STATUS[status].color}>{STATUS[status].label}</Tag> : null;
}

export default function HtxGisMap() {
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tileStatus, setTileStatus] = useState('loading');
  const [selected, setSelected] = useState(null);
  const [crop, setCrop] = useState(null);
  const element = useRef(null);
  const mapState = useRef(null);

  const loadRegions = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/htx/planting-regions', { signal });
      if (!data.success || !Array.isArray(data.data)) throw new Error();
      setRegions(data.data);
      setSelected(null);
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.response?.data?.message || 'Không tải được dữ liệu bản đồ vùng trồng.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const request = new AbortController();
    loadRegions(request.signal);
    const { map, destroy } = createMap(element.current, { onTileStatus: setTileStatus });
    mapState.current = { map, layers: L.featureGroup().addTo(map), byId: new Map() };
    return () => { request.abort(); destroy(); };
  }, []);

  const filtered = useMemo(() => regions.filter(region => !crop || region.cropName === crop), [regions, crop]);

  useEffect(() => {
    const { map, layers, byId } = mapState.current;
    layers.clearLayers();
    byId.clear();
    for (const region of filtered) {
      const color = STATUS[region.status]?.stroke || '#64748b';
      const layer = addRegionLayer(region, { color, fillOpacity: 0.25, weight: 2 });
      if (!layer) continue;
      const label = document.createElement('span');
      label.textContent = `${region.code} · ${region.name}`;
      layer.bindTooltip(label);
      layer.on('click', () => setSelected(region));
      layers.addLayer(layer);
      byId.set(region._id, layer);
    }
    fitRegionLayers(map, layers);
  }, [filtered]);

  const openRegion = (region) => {
    setSelected(region);
    const { map, byId } = mapState.current;
    const layer = byId.get(region._id);
    if (layer instanceof L.Polygon) map.fitBounds(layer.getBounds(), { padding: [30, 30], maxZoom: 17 });
    else if (layer) map.flyTo(layer.getLatLng(), 17);
  };

  const crops = [...new Set(regions.map(region => region.cropName).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const totalHa = regions.reduce((sum, region) => sum + (region.areaM2 || 0), 0) / 10000;

  return (
    <div style={{ padding: 'clamp(0px, 1vw, 12px)', background: '#f8fafc', minHeight: 'calc(100vh - 144px)' }}>
      <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col><Typography.Title level={2} style={{ margin: 0 }}>Bản đồ vùng trồng</Typography.Title></Col>
        <Col><Button icon={<SyncOutlined />} loading={loading} onClick={() => loadRegions()}>Làm mới</Button></Col>
      </Row>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      {tileStatus === 'fallback' && <Alert type="warning" showIcon message="Không tải được bản đồ đường, đang thử ảnh vệ tinh." style={{ marginBottom: 16 }} />}
      {tileStatus === 'error' && <Alert type="error" showIcon message="Không tải được nền bản đồ. Kiểm tra kết nối đến OpenStreetMap và Esri, sau đó tải lại trang." style={{ marginBottom: 16 }} />}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={8}><Card><Statistic title="Vùng trồng" value={regions.length} /></Card></Col>
        <Col xs={24} sm={8}><Card><Statistic title="Tổng diện tích" value={totalHa} precision={2} suffix="ha" /></Card></Col>
        <Col xs={24} sm={8}><Card><Statistic title="Vùng đã vẽ ranh giới" value={regions.filter(region => getRegionBounds(region).length).length} /></Card></Col>
      </Row>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={17}>
          <Card title="Ranh giới và vị trí">
            <div ref={element} aria-label="Bản đồ các vùng trồng" style={{ height: 'clamp(340px, 55vh, 520px)', borderRadius: 8, zIndex: 0 }} />
          </Card>
        </Col>
        <Col xs={24} lg={7}>
          <Card title="Danh sách vùng trồng">
            <Select allowClear value={crop} onChange={setCrop} placeholder="Tất cả cây trồng" options={crops.map(value => ({ value, label: value }))} style={{ width: '100%', marginBottom: 12 }} />
            <List
              loading={loading}
              dataSource={filtered}
              rowKey="_id"
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có vùng trồng" /> }}
              style={{ maxHeight: 460, overflowY: 'auto' }}
              renderItem={region => (
                <List.Item>
                  <Button type="link" onClick={() => openRegion(region)} style={{ padding: 0, whiteSpace: 'normal', height: 'auto', textAlign: 'left' }}>
                    <span>{region.code} · {region.name}</span>
                  </Button>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
      <Drawer title={selected?.name} open={Boolean(selected)} onClose={() => setSelected(null)}>
        {selected && (
          <Descriptions column={1}>
            <Descriptions.Item label="Mã vùng">{selected.code}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái"><RegionStatus status={selected.status} /></Descriptions.Item>
            <Descriptions.Item label="Cây trồng">{selected.cropName || 'Chưa cập nhật'}</Descriptions.Item>
            <Descriptions.Item label="Địa chỉ">{[selected.address, selected.ward, selected.province].filter(Boolean).join(', ') || 'Chưa cập nhật'}</Descriptions.Item>
            <Descriptions.Item label="Diện tích">{selected.areaM2 == null ? 'Chưa cập nhật' : `${selected.areaM2.toLocaleString('vi-VN')} m²`}</Descriptions.Item>
            <Descriptions.Item label="Hộ canh tác"><Space wrap>{selected.farmerIds?.map(farmer => farmer.fullname || farmer.username).filter(Boolean).join(', ') || 'Chưa gán hộ'}</Space></Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
