import { Alert, Card, Empty, Typography } from 'antd';

const { Title, Paragraph } = Typography;

export default function HtxIotDashboard() {
  return (
    <div style={{ padding: 24, background: '#f8fafc', minHeight: '100vh' }}>
      <Title level={2}>Giám sát thông minh IoT</Title>
      <Alert
        type="info"
        showIcon
        message="Chưa kết nối thiết bị cảm biến"
        description="Hệ thống chưa nhận số liệu từ thiết bị IoT và chưa hỗ trợ gửi cảnh báo qua Zalo, SMS hoặc ứng dụng."
        style={{ marginBottom: 20 }}
      />
      <Card>
        <Empty description="Chưa có dữ liệu cảm biến để hiển thị" />
        <Paragraph type="secondary" style={{ textAlign: 'center', marginBottom: 0 }}>
          Thời tiết theo tọa độ được hiển thị trong chi tiết vùng trồng, sử dụng dữ liệu Open-Meteo.
        </Paragraph>
      </Card>
    </div>
  );
}
