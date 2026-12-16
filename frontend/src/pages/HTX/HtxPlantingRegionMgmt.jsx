import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Table, Card, Row, Col, Button, Input, Select, Tag, Space, Typography,
  Form, Popconfirm, message, Tooltip, Divider, AutoComplete, Descriptions, InputNumber, Modal, List, Upload
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, ArrowLeftOutlined,
  SearchOutlined, ReloadOutlined, EnvironmentOutlined, CloudOutlined,
  SaveOutlined, AimOutlined, StopOutlined
} from '@ant-design/icons';
import api from '../../services/api';
import PlantingRegionMapEditor from '../../components/PlantingRegionMapEditor';
import { getRegionBounds, isMapPoint } from '../../lib/plantingRegionMap';
import { searchAddress, getPlaceDetail, isExternalAbortError, reverseGeocode } from '../../utils/geocodingUtils';
import { useAuthStore } from '../../store/authStore';
import './HtxPlantingRegionMgmt.css';

const { Title, Text } = Typography;
const { TextArea } = Input;
const STATUS_OPTIONS = [
  { label: 'Bản nháp', value: 'Draft', color: 'blue' },
  { label: 'Hoạt động', value: 'Active', color: 'success' },
  { label: 'Tạm dừng', value: 'Suspended', color: 'warning' },
  { label: 'Lưu trữ', value: 'Archived', color: 'default' },
];
const STATUS_TRANSITIONS = { Draft: ['Draft', 'Active', 'Archived'], Active: ['Active', 'Suspended', 'Archived'], Suspended: ['Suspended', 'Active', 'Archived'], Archived: ['Archived', 'Draft'] };

const WEATHER_CONDITIONS = {
  0: 'Trời quang', 1: 'Phần lớn quang đãng', 2: 'Nhiều mây', 3: 'U ám',
  45: 'Sương mù', 48: 'Sương mù lạnh', 51: 'Mưa phùn nhẹ', 53: 'Mưa phùn vừa',
  55: 'Mưa phùn dày', 56: 'Mưa phùn lạnh nhẹ', 57: 'Mưa phùn lạnh dày',
  61: 'Mưa nhẹ', 63: 'Mưa vừa', 65: 'Mưa to', 66: 'Mưa lạnh nhẹ', 67: 'Mưa lạnh to',
  71: 'Tuyết rơi nhẹ', 73: 'Tuyết rơi vừa', 75: 'Tuyết rơi dày', 77: 'Hạt tuyết',
  80: 'Mưa rào nhẹ', 81: 'Mưa rào vừa', 82: 'Mưa rào to', 85: 'Mưa tuyết nhẹ',
  86: 'Mưa tuyết to', 95: 'Dông bão', 96: 'Dông bão kèm mưa đá nhẹ', 99: 'Dông bão kèm mưa đá to',
};

const COORDINATES = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*[,;]\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*$/;

function formatWeatherTime(value, timezone) {
  if (!value) return 'Chưa có dữ liệu';
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  const [, year, month, day, hour, minute] = match;
  const zone = timezone === 'Asia/Bangkok' || timezone === 'Asia/Ho_Chi_Minh' ? 'giờ Việt Nam' : timezone;
  return `${hour}:${minute} ${day}/${month}/${year}${zone ? ` (${zone})` : ''}`;
}

function RegionStatus({ status }) {
  const option = STATUS_OPTIONS.find(item => item.value === status);
  return <Tag color={option?.color}>{option?.label || 'Chưa cập nhật'}</Tag>;
}

// Calculate area in m2 from GPS polygon coordinates
const calculatePolygonAreaM2 = (coords = []) => {
  if (!coords || coords.length < 3) return 0;
  let area = 0;
  const radius = 6371008.8; // Earth radius in meters
  const rad = Math.PI / 180;

  for (let i = 0; i < coords.length; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];
    area += (p2.lng - p1.lng) * rad * (2 + Math.sin(p1.lat * rad) + Math.sin(p2.lat * rad));
  }
  area = Math.abs((area * radius * radius) / 2);
  return Math.round(area * 100) / 100;
};

export default function HtxPlantingRegionMgmt() {
  const user = useAuthStore(state => state.user);
  const canChangeStatus = ['ADMIN', 'HTX', 'HTX_DIRECTOR'].includes(String(user?.role || '').toUpperCase());
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST', 'DETAIL', 'CREATE', 'EDIT'
  const [regions, setRegions] = useState([]);
  const [regionsReady, setRegionsReady] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [farmersLoaded, setFarmersLoaded] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [dossier, setDossier] = useState(null);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(20);

  const [selectedRegion, setSelectedRegion] = useState(null);
  const [boundaryPoints, setBoundaryPoints] = useState([]);
  const [boundaryChanged, setBoundaryChanged] = useState(false);
  const [addressSearchQuery, setAddressSearchQuery] = useState('');
  const [addressResults, setAddressResults] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [mapLocation, setMapLocation] = useState(null);
  const detailRequest = useRef(null);
  const reverseRequest = useRef(null);
  const isEditing = viewMode === 'CREATE' || viewMode === 'EDIT';

  const [liveWeather, setLiveWeather] = useState(null);
  const [weatherError, setWeatherError] = useState('');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherRefresh, setWeatherRefresh] = useState(0);

  const fetchLiveWeather = useCallback(async (regionId, signal) => {
    if (!regionId) return;
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const { data } = await api.get(`/htx/planting-regions/${regionId}/weather`, { signal, skipGlobalErrorMessage: true });
      if (!signal?.aborted) setLiveWeather(data.data);
    } catch (error) {
      if (!signal?.aborted) {
        setLiveWeather(null);
        setWeatherError(error.response?.data?.message || (error.response?.status === 404
          ? 'Backend chưa có API thời tiết. Hãy khởi động lại backend rồi thử lại.'
          : 'Không tải được thời tiết. Kiểm tra kết nối backend rồi thử lại.'));
      }
    } finally {
      if (!signal?.aborted) setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    setLiveWeather(null);
    setWeatherError('');
    if (viewMode === 'LIST' || !selectedRegion?._id) { setWeatherLoading(false); return undefined; }
    const controller = new AbortController();
    fetchLiveWeather(selectedRegion._id, controller.signal);
    return () => controller.abort();
  }, [viewMode, selectedRegion?._id, fetchLiveWeather, weatherRefresh]);

  useEffect(() => {
    if (viewMode === 'LIST' || !selectedRegion?._id) return undefined;
    const timer = window.setInterval(() => setWeatherRefresh(value => value + 1), 15 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [viewMode, selectedRegion?._id]);

  const [form] = Form.useForm();

  const fetchRegions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/htx/planting-regions', { skipGlobalErrorMessage: true });
      if (!data.success || !Array.isArray(data.data)) throw new Error();
      setRegions(data.data);
      setRegionsReady(true);
    } catch (error) {
      setRegionsReady(false);
      message.error(error.response?.data?.message || 'Không tải được danh sách vùng trồng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRegions(); }, [fetchRegions]);

  useEffect(() => {
    api.get('/htx/journals/farmers', { skipGlobalErrorMessage: true }).then(({ data }) => {
      setFarmers(data.data || []);
      setFarmersLoaded(true);
    }).catch(() => message.error('Không tải được danh sách hộ nông dân.'));
  }, []);

  useEffect(() => {
    if (!isEditing || !dirty) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, isEditing]);

  useEffect(() => () => { detailRequest.current?.abort(); reverseRequest.current?.abort(); }, []);

  const handleBoundaryChange = useCallback((points, changed = true) => {
    setBoundaryPoints(points);
    setBoundaryChanged(changed);
    if (changed) setDirty(true);
    form.setFieldValue('areaM2', changed ? (points.length ? calculatePolygonAreaM2(points) : 0) : selectedRegion?.areaM2);
    reverseRequest.current?.abort();
    reverseRequest.current = null;
    setResolvingAddress(false);
    if (changed && points.length >= 3) {
      const controller = new AbortController();
      reverseRequest.current = controller;
      setResolvingAddress(true);
      const originalAddress = form.getFieldValue('address');
      const lat = (Math.min(...points.map(point => point.lat)) + Math.max(...points.map(point => point.lat))) / 2;
      const lng = (Math.min(...points.map(point => point.lng)) + Math.max(...points.map(point => point.lng))) / 2;
      reverseGeocode(lat, lng, { signal: controller.signal }).then(address => {
        if (!controller.signal.aborted && address && form.getFieldValue('address') === originalAddress) form.setFieldValue('address', address);
      }).catch(() => {}).finally(() => {
        if (reverseRequest.current === controller) {
          reverseRequest.current = null;
          setResolvingAddress(false);
        }
      });
    }
  }, [form, selectedRegion]);

  useEffect(() => {
    const query = searchTerm.trim();
    setAddressResults([]);
    setSearchError('');
    if (viewMode === 'LIST' || query.length < 2 || /^[\d+.,;\-\s]+$/.test(query)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchAddress(query, { signal: controller.signal });
        if (!controller.signal.aborted) setAddressResults(results);
      } catch (error) {
        if (!controller.signal.aborted && !isExternalAbortError(error)) setSearchError(error.message || 'Không thể tìm địa chỉ.');
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); setSearching(false); };
  }, [searchTerm, viewMode]);

  const handleSelectSearchOption = async (value, option) => {
    setAddressSearchQuery(value);
    setSearchTerm('');
    setAddressResults([]);
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    setSearching(true);
    try {
      const detail = await getPlaceDetail(option.placeId, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setMapLocation({ lat: detail.latitude, lng: detail.longitude });
        if (isEditing && !form.getFieldValue('address')) {
          form.setFieldValue('address', detail.label || value);
          setDirty(true);
        }
      }
    } catch (error) {
      if (!isExternalAbortError(error)) message.error(error.message || 'Không thể lấy tọa độ địa chỉ.');
    } finally {
      if (detailRequest.current === controller) { detailRequest.current = null; setSearching(false); }
    }
  };

  const handleAddressSearch = async () => {
    const query = addressSearchQuery.trim();
    if (!query) return;
    const coordinates = query.match(COORDINATES);
    if (coordinates) {
      const point = { lat: Number(coordinates[1]), lng: Number(coordinates[2]) };
      if (!isMapPoint(point)) {
        message.warning('Tọa độ không hợp lệ: vĩ độ từ -90 đến 90, kinh độ từ -180 đến 180.');
        return;
      }
      detailRequest.current?.abort();
      setSearchTerm('');
      setAddressResults([]);
      setMapLocation(point);
      return;
    }
    if (/^[\d+.,;\-\s]+$/.test(query)) {
      message.warning('Nhập tọa độ theo dạng vĩ độ, kinh độ; ví dụ: 21.0285, 105.8542.');
      return;
    }
    if (query.length < 2) {
      message.info('Nhập ít nhất 2 ký tự địa chỉ.');
      return;
    }
    try {
      const [result] = await searchAddress(query, { limit: 1 });
      if (result) await handleSelectSearchOption(result.label, { placeId: result.place_id });
      else message.info('Không tìm thấy địa chỉ.');
    } catch (error) {
      message.error(error.message || 'Không kết nối được dịch vụ tìm địa chỉ OpenMap.');
    }
  };

  const handleLocateGPS = () => {
    if (!navigator.geolocation) {
      message.warning('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setMapLocation({ lat: coords.latitude, lng: coords.longitude }),
      () => message.warning('Không lấy được vị trí GPS. Hãy kiểm tra quyền vị trí của trình duyệt.'),
    );
  };

  const openRegion = (mode, region = null) => {
    detailRequest.current?.abort();
    reverseRequest.current?.abort();
    reverseRequest.current = null;
    setResolvingAddress(false);
    form.resetFields();
    setSelectedRegion(region);
    setBoundaryPoints(region ? getRegionBounds(region) : []);
    setBoundaryChanged(false);
    setDirty(false);
    setAttachments((region?.attachments || []).map((attachment, index) => ({ uid: attachment._id || `existing-${index}`, name: attachment.name || 'Tài liệu', status: 'done', url: attachment.url, attachment })));
    setAddressSearchQuery('');
    setSearchTerm('');
    setMapLocation(null);
    form.setFieldsValue(region ? {
      code: region.code,
      name: region.name,
      address: region.address,
      areaM2: region.areaM2,
      cropName: region.cropName,
      standard: region.standard,
      farmerIds: (region.farmerIds || []).map(farmer => farmer._id || farmer),
      status: region.status,
      description: region.description,
    } : { status: 'Draft', standard: 'VietGAP', farmerIds: [] });
    setViewMode(mode);
  };

  const handleOpenCreate = () => openRegion('CREATE');
  const handleOpenDetail = (region) => openRegion('DETAIL', region);
  const handleOpenEdit = (region) => openRegion('EDIT', region);

  const handleSaveRegion = async (values) => {
    if (viewMode !== 'CREATE' && (viewMode !== 'EDIT' || !selectedRegion)) return;
    if (resolvingAddress) { message.info('Đang xác định địa chỉ từ ranh giới, vui lòng chờ.'); return; }
    if (values.status === 'Active' && (!values.address?.trim() || !(values.areaM2 > 0) || boundaryPoints.length < 3)) {
      message.warning('Để hoạt động, vùng cần có địa chỉ, ranh giới hợp lệ và diện tích lớn hơn 0.');
      return;
    }
    if (!regionsReady) { message.error('Không thể kiểm tra chồng lấn vì chưa tải được danh sách vùng trồng.'); return; }
    if (attachments.some(file => file.status === 'uploading' || file.status === 'error')) {
      message.warning('Hãy chờ tệp tải xong hoặc xóa tệp tải lỗi trước khi lưu.');
      return;
    }
    const payload = { ...values, areaM2: values.areaM2 ?? undefined };
    payload.attachments = attachments.map(file => file.attachment || file.response?.attachment).filter(Boolean);
    if (!farmersLoaded) delete payload.farmerIds;
    if (boundaryChanged) payload.boundary = boundaryPoints;
    try {
      setLoading(true);
      const { data } = viewMode === 'CREATE'
        ? await api.post('/htx/planting-regions', payload, { skipGlobalErrorMessage: true })
        : await api.put(`/htx/planting-regions/${selectedRegion._id}`, payload, { skipGlobalErrorMessage: true });
      message.success(viewMode === 'CREATE' ? 'Đã tạo vùng trồng.' : 'Đã cập nhật vùng trồng.');
      setDirty(false);
      if (viewMode === 'EDIT') {
        const savedRegion = data.data;
        const knownFarmers = [...farmers, ...(selectedRegion.farmerIds || []).filter(item => typeof item === 'object')];
        setSelectedRegion({
          ...savedRegion,
          farmerIds: (savedRegion.farmerIds || []).map(item => {
            if (typeof item === 'object') return item;
            return knownFarmers.find(farmer => String(farmer._id) === String(item)) || { _id: item };
          }),
        });
        setBoundaryChanged(false);
        setBoundaryPoints(getRegionBounds(savedRegion));
        setViewMode('DETAIL');
      } else setViewMode('LIST');
      await fetchRegions();
    } catch (error) {
      message.error(error.response?.data?.message || 'Không lưu được vùng trồng.');
    } finally {
      setLoading(false);
    }
  };

  const uploadAttachment = async ({ file, onSuccess, onError }) => {
    try {
      const image = file.type?.startsWith('image/');
      const data = new FormData();
      data.append('file', file);
      const response = await api.post(image ? '/upload/image' : '/upload/document', data, { skipGlobalErrorMessage: true });
      const url = image ? response.data.url : response.data.data?.url;
      if (!url) throw new Error('Không nhận được đường dẫn tài liệu.');
      onSuccess({ attachment: { url, name: file.name, type: image ? 'image' : 'document', mimeType: file.type, size: file.size } });
    } catch (error) {
      message.error(error.response?.data?.message || 'Không thể tải tài liệu.');
      onError(error);
    }
  };

  const openDossier = async () => {
    setDossierLoading(true);
    try {
      const { data } = await api.get(`/htx/planting-regions/${selectedRegion._id}/dossier`);
      setDossier(data.data);
    } catch (error) {
      message.error(error.response?.data?.message || 'Không tải được hồ sơ kiểm tra.');
    } finally { setDossierLoading(false); }
  };

  const handleBack = () => {
    if (isEditing && dirty) {
      Modal.confirm({ title: 'Thay đổi chưa được lưu', content: 'Bạn có muốn rời trang và bỏ các thay đổi?', okText: 'Bỏ thay đổi', cancelText: 'Tiếp tục chỉnh sửa', onOk: () => { setDirty(false); setViewMode('LIST'); } });
    } else setViewMode('LIST');
  };

  const handleDeleteRegion = async (id) => {
    try {
      await api.delete(`/htx/planting-regions/${id}`);
      setRegions(previous => previous.filter(region => region._id !== id));
      message.success('Đã xóa vùng trồng.');
    } catch (error) {
      message.error(error.response?.data?.message || 'Không xóa được vùng trồng.');
    }
  };

  // Filtered Regions List
  const filteredRegions = regions.filter(r => {
    const matchKey = !searchKeyword || 
      (r.code && r.code.toLowerCase().includes(searchKeyword.toLowerCase())) ||
      (r.name && r.name.toLowerCase().includes(searchKeyword.toLowerCase())) ||
      (r.address && r.address.toLowerCase().includes(searchKeyword.toLowerCase()));
    
    const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchKey && matchStatus;
  });

  // Table Columns
  const columns = [
    {
      title: 'STT',
      key: 'stt',
      width: 60,
      align: 'center',
      render: (_, __, idx) => (tablePage - 1) * tablePageSize + idx + 1
    },
    {
      title: 'Mã vùng trồng',
      dataIndex: 'code',
      key: 'code',
      width: 140,
      render: (text) => <Text strong style={{ color: '#047857' }}>{text}</Text>
    },
    {
      title: 'Tên vùng trồng',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <span style={{ fontWeight: 600, color: '#0f172a' }}>{text}</span>
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address',
      render: (text) => text || 'Chưa cập nhật'
    },
    {
      title: 'Thời tiết',
      key: 'weather',
      width: 170,
      render: () => <Text type="secondary">Xem chi tiết vùng</Text>
    },
    {
      title: 'Diện tích',
      dataIndex: 'areaM2',
      key: 'areaM2',
      width: 120,
      render: (m2) => m2 == null ? 'Chưa cập nhật' : `${(m2 / 10000).toFixed(2)} ha`
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => <RegionStatus status={status} />
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 110,
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết & Bản đồ GIS">
            <Button 
              type="text" 
              icon={<EyeOutlined style={{ color: '#16a34a', fontSize: 16 }} />} 
              onClick={() => handleOpenDetail(record)} 
            />
          </Tooltip>
          <Tooltip title="Chỉnh sửa ranh giới GIS">
            <Button 
              type="text" 
              icon={<EditOutlined style={{ color: '#1677ff', fontSize: 16 }} />} 
              onClick={() => handleOpenEdit(record)} 
            />
          </Tooltip>
          <Popconfirm title="Xóa vùng đất này?" description="Vùng đã gắn hộ hoặc nhật ký không thể xóa. Có thể lưu trữ để giữ hồ sơ." onConfirm={() => handleDeleteRegion(record._id)} okText="Xóa" cancelText="Hủy">
            <Button type="text" danger icon={<StopOutlined style={{ fontSize: 16 }} />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div className="planting-region-page">
      {/* VIEW MODE 1: TABLE LIST VIEW */}
      {viewMode === 'LIST' && (
        <div>
          <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col>
              <Title level={3} style={{ margin: 0, color: '#15803d', display: 'flex', alignItems: 'center', gap: 10 }}>
                <EnvironmentOutlined /> Quản lý vùng trồng
              </Title>
            </Col>
            <Col>
              <Button 
                type="primary" 
                icon={<PlusOutlined />} 
                onClick={handleOpenCreate}
                style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', borderRadius: 8, height: 40, fontWeight: 600 }}
              >
                Tạo mới vùng đất
              </Button>
            </Col>
          </Row>

          <Card bordered={false} style={{ borderRadius: 12, marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} sm={10} md={8}>
                <Input
                  placeholder="Tìm theo mã, tên, địa chỉ..."
                  prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                  value={searchKeyword}
                  onChange={(e) => { setSearchKeyword(e.target.value); setTablePage(1); }}
                  allowClear
                  style={{ borderRadius: 8, height: 38 }}
                />
              </Col>
              <Col xs={16} sm={8} md={6}>
                <Select
                  value={statusFilter}
                  onChange={(value) => { setStatusFilter(value); setTablePage(1); }}
                  style={{ width: '100%', borderRadius: 8, height: 38 }}
                  options={[
                    { label: 'Tất cả trạng thái', value: 'ALL' },
                    ...STATUS_OPTIONS,
                  ]}
                />
              </Col>
              <Col xs={24} sm={24} md={10}>
                <Space wrap>
                <Button icon={<SearchOutlined />} onClick={fetchRegions} style={{ borderRadius: 8, height: 38 }}>
                  Tìm kiếm
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchRegions} aria-label="Làm mới danh sách" style={{ borderRadius: 8, height: 38 }} />
                </Space>
              </Col>
            </Row>
          </Card>

          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}>
            <Table
              columns={columns}
              dataSource={filteredRegions}
              rowKey="_id"
              loading={loading}
              scroll={{ x: 920 }}
              pagination={{ current: tablePage, pageSize: tablePageSize, showSizeChanger: true, onChange: (page, size) => { setTablePage(page); setTablePageSize(size); } }}
            />
          </Card>
        </div>
      )}

      {/* VIEW MODE 2: DETAIL / CREATE / EDIT GIS VIEW (Match Screenshot Exactly) */}
      {viewMode !== 'LIST' && (
        <div>
          {/* Top Header Navigation */}
          <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col>
              <Space size="middle" wrap>
                <Button icon={<ArrowLeftOutlined />} onClick={handleBack} style={{ borderRadius: 8 }}>
                  Quay lại
                </Button>
                <Title level={3} style={{ margin: 0, color: '#15803d' }}>
                  {viewMode === 'CREATE' ? 'Tạo mới vùng đất' : viewMode === 'EDIT' ? 'Chỉnh sửa bản đồ ranh giới' : 'Chi tiết vùng trồng'}
                </Title>
              </Space>
            </Col>
            <Col>
              <Space>
                {viewMode === 'DETAIL' ? (
                  <><Button onClick={openDossier} loading={dossierLoading}>Hồ sơ kiểm tra</Button><Button
                    type="primary" 
                    icon={<EditOutlined />} 
                    onClick={() => handleOpenEdit(selectedRegion)}
                    style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', borderRadius: 8 }}
                  >
                    Chỉnh sửa
                  </Button></>
                ) : (
                  <Button 
                    type="primary" 
                    icon={<SaveOutlined />} 
                    onClick={() => form.submit()}
                    loading={loading}
                    style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', borderRadius: 8 }}
                  >
                    Lưu vùng trồng & Ranh giới GIS
                  </Button>
                )}
              </Space>
            </Col>
          </Row>

          {/* Form & GIS Map Content */}
          <div className="planting-region-content">
            {/* Left Column: Form & Weather Card */}
            <div className="planting-region-details">
              {viewMode === 'DETAIL' ? (
                <Card 
                  title={<span style={{ fontWeight: 'bold', fontSize: 16 }}>Thông tin vùng trồng</span>} 
                  bordered={false} 
                  style={{ borderRadius: 12, marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                >
                  <Descriptions column={1} bordered size="middle" labelStyle={{ width: '130px', fontWeight: '500', color: '#64748b' }}>
                    <Descriptions.Item label="Mã vùng trồng"><Text strong>{selectedRegion?.code || '--'}</Text></Descriptions.Item>
                    <Descriptions.Item label="Tên vùng trồng">
                      <Text strong>{selectedRegion?.name || '--'}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Diện tích">
                      <Text strong style={{ color: '#16a34a' }}>
                        {selectedRegion?.areaM2 == null ? 'Chưa cập nhật' : `${(selectedRegion.areaM2 / 10000).toFixed(3)} ha`}
                      </Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Địa chỉ">
                      {selectedRegion?.address || 'Chưa cập nhật'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Cây trồng">{selectedRegion?.cropName || 'Chưa cập nhật'}</Descriptions.Item>
                    <Descriptions.Item label="Tiêu chuẩn">{selectedRegion?.standard || 'Chưa cập nhật'}</Descriptions.Item>
                    <Descriptions.Item label="Hộ canh tác">{selectedRegion?.farmerIds?.map(f => f.fullname || f.username).filter(Boolean).join(', ') || 'Chưa gán hộ'}</Descriptions.Item>
                    <Descriptions.Item label="Tài liệu">{selectedRegion?.attachments?.length ? <Space direction="vertical">{selectedRegion.attachments.map((file, index) => <a key={file._id || index} href={file.url} target="_blank" rel="noreferrer">{file.name || 'Tài liệu'}</a>)}</Space> : 'Chưa có tài liệu'}</Descriptions.Item>
                    <Descriptions.Item label="Trạng thái"><RegionStatus status={selectedRegion?.status} /></Descriptions.Item>
                    <Descriptions.Item label="Mô tả">
                      {selectedRegion?.description || 'Chưa cập nhật'}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              ) : (
                <Form form={form} layout="vertical" onFinish={handleSaveRegion} onValuesChange={() => setDirty(true)}>
                  <Card 
                    title={<span style={{ fontWeight: 'bold', fontSize: 16 }}>Thông tin vùng trồng</span>} 
                    bordered={false} 
                    style={{ borderRadius: 12, marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                  >
                    <Form.Item name="code" label="Mã vùng trồng" rules={[{ required: true, whitespace: true, message: 'Nhập mã vùng trồng!' }]}>
                      <Input placeholder="e.g. MSVT-TQ-001" style={{ borderRadius: 8 }} />
                    </Form.Item>
                    <Form.Item name="name" label="Tên vùng trồng" rules={[{ required: true, whitespace: true, message: 'Nhập tên vùng trồng!' }]}>
                      <Input placeholder="e.g. Lô Sầu Riêng Nguyễn Văn Mạnh" style={{ borderRadius: 8 }} />
                    </Form.Item>

                    <Form.Item name="address" label="Địa chỉ" extra={resolvingAddress ? 'Đang xác định địa chỉ từ ranh giới...' : undefined}>
                      <Input placeholder="e.g. Thôn Tân Tiến, Xã Đam Rông 3" style={{ borderRadius: 8 }} />
                    </Form.Item>

                    <Form.Item name="areaM2" label="Diện tích (m²)" extra={boundaryPoints.length ? 'Tính theo ranh giới trên bản đồ.' : undefined}>
                      <InputNumber min={0} precision={2} readOnly={Boolean(boundaryPoints.length)} style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="status" label="Trạng thái" extra="Bản nháp có thể thiếu thông tin. Hoạt động cần địa chỉ và ranh giới; vùng lưu trữ phải khôi phục về bản nháp để chỉnh sửa. Chỉ giám đốc HTX hoặc quản trị viên đổi trạng thái.">
                      <Select disabled={viewMode === 'CREATE' || !canChangeStatus} options={STATUS_OPTIONS.filter(option => (STATUS_TRANSITIONS[selectedRegion?.status || 'Draft'] || ['Draft']).includes(option.value))} />
                    </Form.Item>
                    <Form.Item name="cropName" label="Cây trồng"><Input /></Form.Item>
                    <Form.Item name="standard" label="Tiêu chuẩn"><Input placeholder="Ví dụ: VietGAP" /></Form.Item>
                    <Form.Item name="farmerIds" label="Hộ canh tác" extra={!farmersLoaded ? 'Không tải được danh sách hộ; liên kết hiện có sẽ được giữ nguyên.' : 'Mỗi hộ chỉ được gán một vùng trồng.'}>
                      <Select mode="multiple" showSearch optionFilterProp="label" disabled={!farmersLoaded} placeholder="Chọn hộ nông dân" options={farmers.map(f => ({ value: f._id, label: `${f.fullname || f.username}${f.farmCode ? ` (${f.farmCode})` : ''}` }))} />
                    </Form.Item>

                    <Form.Item name="description" label="Mô tả">
                      <TextArea rows={3} placeholder="Ghi chú thêm về thổ nhưỡng, giống sầu riêng..." style={{ borderRadius: 8 }} />
                    </Form.Item>
                    <Form.Item label="Tài liệu đính kèm" extra="Tối đa 20 tệp, mỗi tệp không quá 10 MB.">
                      <Upload fileList={attachments} maxCount={20} customRequest={uploadAttachment} beforeUpload={file => { if (file.size > 10 * 1024 * 1024) { message.error('Tệp vượt quá 10 MB.'); return Upload.LIST_IGNORE; } return true; }} onChange={({ fileList }) => { setAttachments(fileList); setDirty(true); }}>
                        <Button>Thêm tài liệu</Button>
                      </Upload>
                    </Form.Item>
                  </Card>
                </Form>
              )}

              <Card 
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 'bold' }}>Thời tiết theo vị trí vùng trồng</span>
                    {selectedRegion?._id && <Button type="text" icon={<ReloadOutlined />} loading={weatherLoading} onClick={() => setWeatherRefresh(value => value + 1)} aria-label="Tải lại thời tiết" />}
                  </div>
                } 
                bordered={false} 
                style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
              >
                {weatherError || !selectedRegion?._id ? <Text type="secondary">{weatherError || 'Lưu vùng có ranh giới để xem thời tiết.'}</Text> : <Row align="middle" gutter={16}>
                  <Col span={10}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CloudOutlined style={{ fontSize: 42, color: '#3b82f6' }} />
                      <div>
                        <div style={{ fontSize: 28, fontWeight: 'bold', color: '#0f172a' }}>{liveWeather?.temperature == null ? '--' : `${liveWeather.temperature}°C`}</div>
                        <Text type="secondary">{weatherLoading ? 'Đang tải...' : (WEATHER_CONDITIONS[liveWeather?.weatherCode] || 'Chưa có mô tả')}</Text>
                      </div>
                    </div>
                  </Col>
                  <Col span={14}>
                    <Row gutter={[12, 12]}>
                      <Col span={12}>
                        <Text type="secondary" style={{ fontSize: 12 }}>💧 Độ ẩm</Text>
                        <div style={{ fontWeight: 'bold' }}>{liveWeather?.humidity == null ? '--' : `${liveWeather.humidity} %`}</div>
                      </Col>
                      <Col span={12}>
                        <Text type="secondary" style={{ fontSize: 12 }}>💨 Gió</Text>
                        <div style={{ fontWeight: 'bold' }}>{liveWeather?.wind == null ? '--' : `${liveWeather.wind} km/h`}</div>
                      </Col>
                      <Col span={12}>
                        <Text type="secondary" style={{ fontSize: 12 }}>🌡️ Cảm giác</Text>
                        <div style={{ fontWeight: 'bold' }}>{liveWeather?.feelsLike == null ? '--' : `${liveWeather.feelsLike}°C`}</div>
                      </Col>
                    </Row>
                  </Col>
                </Row>}
                <Divider style={{ margin: '12px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text type="secondary" style={{ fontSize: 11 }}>Thời điểm dữ liệu: {formatWeatherTime(liveWeather?.measuredAt, liveWeather?.timezone)}</Text>
                  <Tag color="default">Open-Meteo</Tag>
                </div>
              </Card>
            </div>

            <div className="planting-region-map">
              <Card 
                title={<span style={{ fontWeight: 'bold', fontSize: 16 }}>Chỉnh sửa bản đồ ranh giới</span>}
                bordered={false}
                style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
              >
                <div style={{ marginBottom: 12 }}>
                  <Row gutter={[8, 8]} align="middle">
                    <Col flex="auto" style={{ minWidth: 200 }}>
                      <AutoComplete
                        options={addressResults.map(result => ({ value: result.label, label: result.label, placeId: result.place_id }))}
                        onSelect={handleSelectSearchOption}
                        value={addressSearchQuery}
                        onChange={setAddressSearchQuery}
                        onSearch={value => { detailRequest.current?.abort(); setSearchTerm(value); }}
                        style={{ width: '100%' }}
                      >
                        <Input
                          prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                          placeholder="Tìm địa chỉ hoặc nhập tọa độ: 21.0285, 105.8542"
                          onPressEnter={handleAddressSearch}
                          style={{ borderRadius: 8, height: 38 }}
                        />
                      </AutoComplete>
                    </Col>
                    <Col>
                      <Button 
                        type="primary" 
                        onClick={handleAddressSearch}
                        loading={searching}
                        style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', borderRadius: 8, height: 38, fontWeight: 600 }}
                      >
                        Tìm
                      </Button>
                    </Col>
                    <Col>
                      <Button 
                        icon={<AimOutlined />} 
                        onClick={handleLocateGPS}
                        style={{ borderRadius: 8, height: 38 }}
                      >
                        📍 GPS
                      </Button>
                    </Col>
                  </Row>

                  {searchError && <Text type="danger">{searchError}</Text>}

                  <div style={{ marginTop: 6, fontSize: 12, color: '#64748b', background: '#f1f5f9', padding: '6px 12px', borderRadius: 6 }}>
                    {boundaryPoints.length ? 'Kéo các điểm trên đường ranh giới để chỉnh sửa; kéo điểm giữa cạnh để thêm đỉnh. Dùng nút Xóa ranh giới nếu muốn vẽ lại.' : 'Tìm địa chỉ hoặc dùng GPS để di chuyển bản đồ; nhấp công cụ vẽ và nhấp lại đỉnh đầu để khép kín vùng.'}
                  </div>
                </div>

                <PlantingRegionMapEditor
                  key={viewMode}
                  region={selectedRegion}
                  regions={regions}
                  editable={isEditing && regionsReady}
                  onBoundaryChange={handleBoundaryChange}
                  location={mapLocation}
                />
              </Card>
            </div>
          </div>
        </div>
      )}
      <Modal title="Hồ sơ kiểm tra vùng trồng" open={Boolean(dossier)} onCancel={() => setDossier(null)} footer={<Button onClick={() => setDossier(null)}>Đóng</Button>}>
        <Text type="secondary">Thông tin tổng hợp để rà soát, không thay thế việc kiểm tra hồ sơ thực tế.</Text>
        <List dataSource={dossier?.checks || []} renderItem={item => <List.Item><Space><Tag color={item.ok ? 'green' : 'orange'}>{item.ok ? 'Có dữ liệu' : 'Cần kiểm tra'}</Tag><span>{item.label}: {item.evidence}</span></Space></List.Item>} />
      </Modal>
    </div>
  );
}
