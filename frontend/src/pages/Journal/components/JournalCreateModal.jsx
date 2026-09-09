import React, { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Input, Select, Divider } from 'antd';

const { Option } = Select;

export default function JournalCreateModal({
  visible,
  onCancel,
  onCreate,
  form,
  schemas = [],
  cropOptions = [],
}) {
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShowDetails(false);
    }
  }, [visible]);

  const handleSchemaChange = (val) => {
    // val may be schema._id (from DB) or schema.name (static)
    const schema = schemas.find(s => s._id === val);
    if (schema) {
      form.setFieldsValue({ loaiSo: schema.name, schemaId: schema._id });
    } else {
      form.setFieldsValue({ loaiSo: val });
    }
    setShowDetails(true);
  };

  return (
    <Modal
      title={<span className="text-lg md:text-xl font-bold text-slate-800">Tạo sổ nhật ký</span>}
      open={visible}
      onOk={onCreate}
      onCancel={onCancel}
      okText="Tạo sổ ngay"
      cancelText="Hủy bỏ"
      width={620}
      centered
      okButtonProps={{
        className: 'bg-emerald-600 hover:bg-emerald-700 border-none font-bold rounded-xl h-11 px-6 text-sm shadow-md shadow-emerald-600/20',
      }}
      cancelButtonProps={{ className: 'rounded-xl h-11 px-6 font-semibold border-slate-300' }}
      destroyOnClose
    >
      <Form form={form} layout="vertical" className="mt-4">
        <Form.Item name="schemaId" hidden><Input /></Form.Item>

        {/* Step 1: Select Schema / Journal type from database */}
        <Form.Item
          name="loaiSo"
          label={
            <div className="flex items-center text-sm md:text-base mb-1">
              <span className="text-rose-500 font-bold mr-1">*</span>
              <span className="font-semibold text-slate-800">Chọn loại sổ</span>
            </div>
          }
          rules={[{ required: true, message: 'Vui lòng chọn loại sổ!' }]}
        >
          {schemas.length > 0 ? (
            <Select
              size="large"
              className="w-full rounded-xl border-emerald-500"
              placeholder="Vui lòng chọn"
              onChange={handleSchemaChange}
              styles={{ popup: { root: { zIndex: 10000 } } }}
            >
              {schemas.map(s => (
                <Option key={s._id} value={s._id}>{s.name}</Option>
              ))}
            </Select>
          ) : (
            <Select
              size="large"
              className="w-full rounded-xl border-emerald-500"
              placeholder="Vui lòng chọn"
              onChange={handleSchemaChange}
            >
              {cropOptions.map(c => (
                <Option key={c} value={c}>{c}</Option>
              ))}
            </Select>
          )}
        </Form.Item>

        {/* Step 2: detail fields appear after picking a schema */}
        {showDetails && (
          <>
            <Divider className="my-3" />
            <Row gutter={[16, 0]}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="maSoThua"
                  label="Mã số thửa / Lô sản xuất"
                  rules={[{ required: true, message: 'Bắt buộc!' }]}
                >
                  <Input placeholder="Lô 01, Thửa A1..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="maNongHo"
                  label="Mã nông hộ"
                  rules={[{ required: true, message: 'Bắt buộc!' }]}
                >
                  <Input placeholder="VG/DD-L49..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="hoTen"
                  label="Họ tên tổ chức / cá nhân"
                  rules={[{ required: true, message: 'Bắt buộc!' }]}
                >
                  <Input placeholder="Bùi Thị Luận..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="dienTich" label="Diện tích" rules={[{ required: true, message: 'Bắt buộc!' }]}>
                  <Input placeholder="1 ha, 5000 m²..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="matDo" label="Mật độ">
                  <Input placeholder="100 cây/ha..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="tongTuiPhoi" label="Tổng túi phôi / số cây">
                  <Input placeholder="100..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="ngayBatDauDatTui" label="Ngày bắt đầu đặt/treo túi phôi">
                  <Input placeholder="10/01/2026..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="diaChi" label="Địa chỉ">
                  <Input placeholder="Thôn 1, xứ đồng Bãi ven sông..." className="h-11 rounded-xl" />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}
      </Form>
    </Modal>
  );
}

