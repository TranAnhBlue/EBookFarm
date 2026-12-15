import { Card, Typography, Upload } from 'antd';
import { InboxOutlined } from '@ant-design/icons';

const { Title } = Typography;

const JournalAttachmentUploader = ({ uploadProps }) => (
  <Card className="rounded-[28px] border border-blue-200 bg-blue-50/30 shadow-sm">
    <Title level={5} className="text-blue-700 !mb-6 border-b border-blue-200 pb-3 flex items-center gap-2">
      📎 Tài liệu đính kèm
    </Title>
    <Upload.Dragger
      {...uploadProps}
      className="bg-white"
      style={{ padding: '20px', border: '2px dashed #93c5fd', borderRadius: '16px' }}
    >
      <div className="flex flex-col items-center justify-center py-4">
        <InboxOutlined className="text-blue-400 text-5xl mb-3" />
        <p className="text-gray-700 font-semibold mb-1">Tải sơ đồ lên tại đây</p>
        <p className="text-gray-500 text-sm mb-2">Nhấp hoặc kéo tệp vào khu vực này để tải lên</p>
        <p className="text-xs text-gray-400">Hỗ trợ: PDF, Word, Excel, Hình ảnh (tối đa 10MB/file)</p>
      </div>
    </Upload.Dragger>
  </Card>
);

export default JournalAttachmentUploader;
