import React from 'react';
import { Route } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';
import LandingPage from '../pages/Landing/LandingPage';
import TCVNReference from '../pages/Reference/TCVNReference';
import NewsListAll from '../pages/News/NewsListAll';
import NewsDetail from '../pages/News/NewsDetail';
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import ResetPassword from '../pages/Auth/ResetPassword';
import NotFound from '../pages/Auth/NotFound';
import Forbidden from '../pages/Auth/Forbidden';
import JournalTrace from '../pages/Journal/JournalTrace';
import { AnonymousRoute } from './ProtectedRoute';

export const renderPublicRoutes = () => (
  <>
    <Route element={<PublicLayout />}>
      <Route path="/" element={<LandingPage />} />
      <Route path="reference/tcvn" element={<TCVNReference />} />
      <Route path="news" element={<NewsListAll />} />
      <Route path="news/:id" element={<NewsDetail />} />
    </Route>

    <Route path="/login" element={<AnonymousRoute><Login /></AnonymousRoute>} />
    <Route path="/register" element={<Register />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/reset-password/:token" element={<ResetPassword />} />
    <Route path="/trace/:qrCode" element={<JournalTrace />} />
    <Route path="/trace/batch/:traceId" element={<JournalTrace isBatch />} />
    <Route path="/403" element={<Forbidden />} />
    <Route path="/404" element={<NotFound />} />
  </>
);

export default renderPublicRoutes;
