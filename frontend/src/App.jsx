import React, { useEffect, useState, Suspense } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider, App as AntdApp } from 'antd';
import vi_VN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { GoogleOAuthProvider } from '@react-oauth/google';

import ForceChangePasswordModal from './components/ForceChangePasswordModal';
import { useAuthStore } from './store/authStore';
import AppRoutes from './routes/AppRoutes';

dayjs.locale('vi');

const queryClient = new QueryClient();

const App = () => {
  const { user } = useAuthStore();
  const [showForceChangePassword, setShowForceChangePassword] = useState(false);

  useEffect(() => {
    setShowForceChangePassword(!!user?.mustChangePassword);
  }, [user]);

  return (
    <QueryClientProvider client={queryClient}>
      <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || '147676468818-86oa6l06us45c8as6272v1mbc6egenf5.apps.googleusercontent.com'}>
        <ConfigProvider
          locale={vi_VN}
          theme={{
            token: {
              colorPrimary: '#22c55e',
              borderRadius: 12,
              fontFamily: "'Be Vietnam Pro', Roboto, sans-serif",
              fontSize: 14,
              colorSuccess: '#16a34a',
              colorLink: '#15803d',
              colorLinkHover: '#22c55e',
            },
            components: {
              Button:     { controlHeight: 40, fontWeight: 600, fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Menu:       { itemHeight: 50, itemSelectedBg: '#f0fdf4', itemSelectedColor: '#15803d', fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Table:      { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Select:     { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Input:      { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Modal:      { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Form:       { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Typography: { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Tabs:       { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
              Tag:        { fontFamily: "'Be Vietnam Pro', Roboto, sans-serif" },
            },
          }}
        >
          <AntdApp>
            <ForceChangePasswordModal visible={showForceChangePassword} onSuccess={() => setShowForceChangePassword(false)} />
            <Router>
              <Suspense fallback={
                <div className="flex items-center justify-center h-screen">
                  <div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
                </div>
              }>
                <AppRoutes />
              </Suspense>
            </Router>
          </AntdApp>
        </ConfigProvider>
      </GoogleOAuthProvider>
    </QueryClientProvider>
  );
};

export default App;
