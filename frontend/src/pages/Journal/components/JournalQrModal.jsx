import React from 'react';
import { Modal, QRCode, Typography, Row, Col, Button, message } from 'antd';
import { DownloadOutlined, EyeOutlined, QrcodeOutlined } from '@ant-design/icons';

const { Text } = Typography;

const JournalQrModal = ({ visible, onClose, currentQr }) => {
  return (
    <Modal
      title={
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
            <QrcodeOutlined className="text-xl" />
          </div>
          <div>
            <span className="text-base font-bold text-gray-800 block">Mã QR Truy Xuất Nguồn Gốc</span>
            <Text className="text-xs text-gray-500 font-normal">Dành cho người tiêu dùng quét và tra cứu</Text>
          </div>
        </div>
      }
      open={visible}
      footer={null}
      onCancel={onClose}
      centered
      width={600}
      className="rounded-2xl overflow-hidden"
    >
      <div className="p-6">
        {/* QR Code Display */}
        <div className="flex flex-col justify-center items-center mb-6">
          <div id="qr-code-container" className="bg-white p-8 rounded-3xl shadow-xl mb-4 border-4 border-green-100">
            <QRCode
              value={currentQr || ''}
              size={280}
              bordered={false}
              color="#15803d"
              bgColor="#ffffff"
              errorLevel="H"
            />
          </div>
          <Text className="text-gray-400 text-xs mb-2 uppercase font-bold tracking-widest">📱 Quét mã để xem hồ sơ công khai</Text>
          <Text className="text-gray-600 text-sm text-center max-w-md">
            Người tiêu dùng có thể quét mã QR này bằng camera điện thoại để xem đầy đủ thông tin truy xuất nguồn gốc sản phẩm
          </Text>
        </div>

        {/* Download Buttons */}
        <div className="bg-gradient-to-br from-green-50 to-blue-50 p-6 rounded-2xl mb-6">
          <Text strong className="block mb-4 text-gray-800">📥 Tải QR Code để in tem nhãn:</Text>
          <Row gutter={[12, 12]}>
            <Col span={12}>
              <Button
                block
                size="large"
                icon={<DownloadOutlined />}
                className="h-12 rounded-xl border-2 border-green-500 text-green-600 hover:bg-green-50 font-semibold"
                onClick={() => {
                  const canvas = document.querySelector('#qr-code-container canvas');
                  if (canvas) {
                    const url = canvas.toDataURL('image/png');
                    const link = document.createElement('a');
                    link.download = `QR-${currentQr?.split('/').pop() || 'journal'}.png`;
                    link.href = url;
                    link.click();
                    message.success('Đã tải QR Code (PNG)!');
                  }
                }}
              >
                Tải PNG (In tem)
              </Button>
            </Col>
            <Col span={12}>
              <Button
                block
                size="large"
                icon={<EyeOutlined />}
                className="h-12 rounded-xl border-2 border-green-500 text-green-600 hover:bg-green-50 font-semibold"
                style={{ textDecoration: 'none' }}
                onClick={() => {
                  if (currentQr) {
                    window.open(currentQr, '_blank');
                  } else {
                    message.warning('Đang chuẩn bị link truy xuất...');
                  }
                }}
              >
                Xem trang truy xuất
              </Button>
            </Col>
          </Row>
        </div>

        {/* Instructions */}
        <div className="bg-gray-50 p-5 rounded-2xl">
          <Text strong className="block mb-3 text-gray-800">💡 Hướng dẫn sử dụng:</Text>
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</span>
              <span>Tải file ảnh QR Code về máy tính hoặc điện thoại</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</span>
              <span>In mã QR lên bao bì sản phẩm, tem nhãn truy xuất nguồn gốc</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</span>
              <span>Khách hàng quét mã bằng Zalo, Camera hoặc ứng dụng quét QR để xem thông tin</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default JournalQrModal;
