import { Typography } from 'antd';

const { Title, Paragraph, Text } = Typography;

const SectionHeading = ({ badge, icon, title, description }) => (
  <div className="text-center mb-16 scroll-reveal">
    <div className="inline-flex items-center gap-3 bg-white px-4 py-2 rounded-2xl shadow-sm border border-gray-100 mb-6 hover-lift transition-all">
      {icon}
      <Text className="text-gray-900 font-black uppercase text-[10px] tracking-widest">{badge}</Text>
    </div>
    <Title level={2} className="!text-gray-900 !mb-4 md:!text-5xl font-black">{title}</Title>
    <Paragraph className="text-gray-500 text-lg max-w-2xl mx-auto">{description}</Paragraph>
  </div>
);

export default SectionHeading;
