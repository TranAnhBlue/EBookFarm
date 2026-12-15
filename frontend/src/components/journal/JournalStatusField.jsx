import { Card, Form, Select } from 'antd';

const journalStatuses = [
  { value: 'Assigned', label: 'Mới được phân công (Chờ ghi chép)' },
  { value: 'Draft', label: 'Đang thực hiện (Lưu nháp)' },
  { value: 'Submitted', label: 'Đã gửi (Chờ phê duyệt)' },
  { value: 'Revision Requested', label: 'Yêu cầu sửa đổi' },
  { value: 'Verified', label: 'Đã được duyệt (Thành công)' },
  { value: 'Locked', label: 'Đã khóa' },
];

const JournalStatusField = () => (
  <Card className="mt-6 rounded-2xl shadow-sm border border-gray-100 bg-white">
    <div className="w-1/2">
      <Form.Item name="status" label="Trạng thái hồ sơ" initialValue="Draft" className="mb-0">
        <Select size="large" className="rounded-xl" disabled options={journalStatuses} />
      </Form.Item>
    </div>
  </Card>
);

export default JournalStatusField;
