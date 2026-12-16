import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Modal, Select, Space, Table, Tag, Typography, message } from 'antd';
import api from '../../../services/api';

const INFO_FIELDS = ['maNongHo', 'hoTen', 'loaiSo', 'dienTich', 'ngayBatDau', 'matDo', 'tongTuiPhoi', 'ngayBatDauDatTui', 'diaChi', 'diaChiSanXuat', 'loSanXuat', 'tenCoSo', 'maSoThua'];
const DEMO_IDS = new Set(['book-cn-1', 'book-cn-2', 'book-ts-1', 'book-ts-2', 'book-tt-1', 'book-tt-2']);

export default function LegacyJournalImport({ open, onClose, storageKey, schemas, books, onImported }) {
  const [selected, setSelected] = useState([]);
  const [schemaIds, setSchemaIds] = useState({});
  const [outcomes, setOutcomes] = useState({});
  const [saving, setSaving] = useState(false);
  const [raw, setRaw] = useState(null);
  useEffect(() => { if (open) { setRaw(localStorage.getItem(storageKey)); setSelected([]); setSchemaIds({}); setOutcomes({}); } }, [open, storageKey]);

  const parsed = useMemo(() => {
    try { const data = JSON.parse(raw); return Array.isArray(data) ? data : null; } catch { return null; }
  }, [raw]);
  const rows = useMemo(() => (parsed || []).map((book, index) => {
    const originalId = String(book?.id || book?.backendId || `index-${index}`);
    const key = `${storageKey}:${originalId}`;
    const serverId = String(book?.backendId || book?.id || '');
    return { book, key, index, demo: DEMO_IDS.has(originalId), alreadyOnServer: books.some(item => item.backendId === serverId || item.legacyImportKey === key) };
  }), [parsed, storageKey, books]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([raw || ''], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `${storageKey}.json`; link.click(); URL.revokeObjectURL(url);
  };

  const importSelected = async () => {
    const chosen = rows.filter(row => selected.includes(row.key) && !row.alreadyOnServer && !outcomes[row.key]?.success);
    if (!chosen.length) return;
    if (chosen.some(row => !schemaIds[row.key])) { message.warning('Hãy chọn biểu mẫu cho từng sổ cần đồng bộ.'); return; }
    setSaving(true);
    const results = {};
    for (const row of chosen) {
      try {
        const info = Object.fromEntries(INFO_FIELDS.filter(field => row.book?.[field] !== undefined).map(field => [field, row.book[field]]));
        let image = row.book?.soDoVuon || null;
        if (typeof image === 'string' && image.startsWith('data:image/')) {
          const blob = await (await fetch(image)).blob();
          const form = new FormData(); form.append('file', blob, row.book.soDoVuonName || 'so-do.png');
          const response = await api.post('/upload/image', form, { skipGlobalErrorMessage: true });
          image = response.data?.url;
          if (!image) throw new Error('Không tải được ảnh sơ đồ.');
        }
        const entries = { ...(row.book?.backendEntries || {}), thong_tin_chung: { ...(row.book?.backendEntries?.thong_tin_chung || {}), ...info }, tablesData: row.book?.tablesData || row.book?.backendEntries?.tablesData || {}, soDoVuon: image, soDoVuonName: row.book?.soDoVuonName || '' };
        const payload = { schemaId: schemaIds[row.key], status: 'Draft', entries, legacyImportKey: row.key };
        if (new Blob([JSON.stringify(payload)]).size > 4.5 * 1024 * 1024) throw new Error('Sổ quá lớn; hãy tải bản sao lưu và liên hệ quản trị viên.');
        const response = await api.post('/journals', payload, { skipGlobalErrorMessage: true });
        if (!response.data?.data?._id) throw new Error('Máy chủ chưa xác nhận lưu sổ.');
        results[row.key] = { success: true, label: response.data.alreadyImported ? 'Đã đồng bộ trước đó' : 'Đã đồng bộ' };
      } catch (error) { results[row.key] = { success: false, label: error.response?.data?.message || error.message || 'Không đồng bộ được' }; }
      setOutcomes(previous => ({ ...previous, ...results }));
    }
    setSaving(false);
    if (Object.values(results).some(result => result.success)) await onImported();
  };

  return <Modal title="Xem và đồng bộ nhật ký cũ" open={open} onCancel={onClose} maskClosable={!saving} closable={!saving} width={1000}
    footer={<Space wrap><Button onClick={download} disabled={!raw}>Tải bản sao lưu</Button><Button onClick={onClose} disabled={saving}>Đóng</Button><Button type="primary" onClick={importSelected} loading={saving} disabled={!selected.length}>Đồng bộ sổ đã chọn</Button></Space>}>
    <Alert type="warning" showIcon style={{ marginBottom: 16 }} message="Chỉ chọn sổ thuộc về bạn" description="Sổ cũ có thể là dữ liệu mẫu hoặc của người từng dùng chung trình duyệt. Sổ được nhập vào tài khoản hiện tại dưới dạng bản nháp; dữ liệu gốc vẫn được giữ trên trình duyệt." />
    {raw && !parsed ? <Alert type="error" message="Không đọc được dữ liệu cũ. Hãy tải bản sao lưu để kiểm tra." /> : <Table size="small" scroll={{ x: 750 }} rowKey="key" dataSource={rows} pagination={{ pageSize: 8 }}
      rowSelection={{ selectedRowKeys: selected, onChange: setSelected, getCheckboxProps: row => ({ disabled: saving || row.alreadyOnServer || outcomes[row.key]?.success }) }}
      expandable={{ expandedRowRender: row => <pre style={{ whiteSpace: 'pre-wrap', maxHeight: 300, overflow: 'auto' }}>{JSON.stringify({ ...row.book, soDoVuon: row.book?.soDoVuon?.startsWith?.('data:') ? '[Ảnh lưu trong bản sao]' : row.book?.soDoVuon }, null, 2)}</pre> }}
      columns={[
        { title: 'Sổ / hộ', render: (_, row) => <><strong>{row.book?.loaiSo || 'Chưa đặt tên'}</strong><br />{row.book?.hoTen || 'Chưa có tên hộ'}</> },
        { title: 'Dữ liệu', render: (_, row) => <>{Object.values(row.book?.tablesData || {}).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0)} dòng {row.demo && <Tag color="orange">Có thể là sổ mẫu</Tag>}</> },
        { title: 'Biểu mẫu', width: 230, render: (_, row) => <Select style={{ width: '100%' }} placeholder="Chọn biểu mẫu" value={schemaIds[row.key]} disabled={saving || row.alreadyOnServer || outcomes[row.key]?.success} onChange={value => setSchemaIds(prev => ({ ...prev, [row.key]: value }))} options={schemas.map(schema => ({ value: schema._id, label: schema.name }))} /> },
        { title: 'Trạng thái', render: (_, row) => row.alreadyOnServer ? <Tag color="blue">Đã có trên máy chủ</Tag> : outcomes[row.key] ? <Tag color={outcomes[row.key].success ? 'green' : 'red'}>{outcomes[row.key].label}</Tag> : <Typography.Text type="secondary">Chưa đồng bộ</Typography.Text> },
      ]} />}
  </Modal>;
}
