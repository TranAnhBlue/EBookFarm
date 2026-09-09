import React from 'react';
import { Modal, Select, Button, Typography, Tag } from 'antd';
import { FileExcelOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { isSchemaUpdated } from '../../../utils/journalHelpers';

const { Text } = Typography;

const JournalImportModal = ({
  visible,
  onClose,
  schemas = [],
  importSchemaId,
  setImportSchemaId,
  selectedFile,
  setSelectedFile,
  onImport,
  onDownloadTemplate
}) => {
  return (
    <Modal
      title={
        <div className="flex items-center gap-2">
          <FileExcelOutlined className="text-green-600 text-xl" />
          <span className="text-lg font-bold">Import nhật ký từ Excel</span>
        </div>
      }
      open={visible}
      onCancel={() => {
        onClose();
        setSelectedFile(null);
        setImportSchemaId(null);
      }}
      onOk={onImport}
      okText="Import"
      cancelText="Hủy"
      width={600}
      okButtonProps={{
        className: 'bg-green-600 hover:bg-green-700',
        disabled: !selectedFile || !importSchemaId
      }}
    >
      <div className="space-y-6 py-4">
        {/* Step 1: Select Schema */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold">1</div>
            <Text strong className="text-base">Chọn loại sổ nhật ký</Text>
          </div>
          <Select
            style={{ width: '100%' }}
            placeholder="Chọn loại sổ"
            className="h-10"
            onChange={(value) => setImportSchemaId(value)}
            value={importSchemaId}
            showSearch
            optionFilterProp="filterText"
            optionLabelProp="label"
          >
            {schemas?.map((s) => {
              const updated = isSchemaUpdated(s.name);
              return (
                <Select.Option value={s._id} key={s._id} label={s.name} filterText={s.name}>
                  <div className="flex items-center justify-between w-full">
                    <span className="font-medium text-gray-700">{s.name}</span>
                    {updated && (
                      <Tag color="success" className="m-0 text-[10px] font-extrabold rounded-full border-0 bg-green-50 text-green-600 px-2 flex items-center gap-1 scale-90 shadow-sm">
                        <span>✨ Mới / Chuẩn</span>
                      </Tag>
                    )}
                  </div>
                </Select.Option>
              );
            })}
          </Select>
        </div>

        {/* Step 2: Download Template */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold">2</div>
            <Text strong className="text-base">Tải mẫu Excel</Text>
          </div>
          <Button
            icon={<DownloadOutlined />}
            onClick={() => importSchemaId && onDownloadTemplate(importSchemaId)}
            disabled={!importSchemaId}
            className="w-full h-10 border-dashed border-2 border-green-300 text-green-600 hover:bg-green-50"
          >
            Tải mẫu import cho loại sổ đã chọn
          </Button>
          <Text className="text-xs text-gray-400 mt-2 block">
            Tải mẫu Excel, điền dữ liệu vào các ô tương ứng, sau đó upload lại
          </Text>
        </div>

        {/* Step 3: Upload File */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold">3</div>
            <Text strong className="text-base">Upload file đã điền</Text>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-400 transition-colors">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <UploadOutlined className="text-4xl text-gray-300 mb-2" />
              <div className="text-gray-600">
                {selectedFile ? (
                  <div className="flex items-center justify-center gap-2">
                    <FileExcelOutlined className="text-green-600" />
                    <Text strong className="text-green-600">{selectedFile.name}</Text>
                  </div>
                ) : (
                  <>
                    <Text className="block">Nhấn để chọn file Excel</Text>
                    <Text className="text-xs text-gray-400">Hỗ trợ: .xlsx, .xls, .csv (tối đa 10MB)</Text>
                  </>
                )}
              </div>
            </label>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <Text strong className="text-blue-800 block mb-2">📌 Lưu ý:</Text>
          <ul className="text-sm text-blue-700 space-y-1 list-disc pl-5">
            <li>Không thay đổi tên các sheet trong file mẫu</li>
            <li>Không thay đổi tên các trường trong cột "Trường"</li>
            <li>Chỉ nhập dữ liệu vào cột "Giá trị"</li>
            <li>Định dạng ngày: DD/MM/YYYY hoặc YYYY-MM-DD</li>
            <li>Định dạng boolean: "Có" hoặc "Không"</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
};

export default JournalImportModal;
