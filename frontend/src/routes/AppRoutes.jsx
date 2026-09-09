import React, { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from '../components/Layout';
import ProtectedRoute, { RoleBasedRedirect } from './ProtectedRoute';
import renderPublicRoutes from './publicRoutes';
import renderAdminRoutes from './adminRoutes';
import renderHtxRoutes from './htxRoutes';
import renderJournalRoutes from './journalRoutes';

import Dashboard from '../pages/Admin/Dashboard';
import AccountInfo from '../pages/Admin/AccountInfo';
import ChangePassword from '../pages/Admin/ChangePassword';
import TCVNReference from '../pages/Reference/TCVNReference';
import NotFound from '../pages/Auth/NotFound';
import { isHtx, canViewHtxReports } from '../utils/roles';

const Reports = lazy(() => import('../pages/Admin/Reports'));

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      {renderPublicRoutes()}

      {/* Protected App Routes inside MainLayout */}
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="app" element={<RoleBasedRedirect />} />
        <Route path="htx" element={<RoleBasedRedirect />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="reports" element={<ProtectedRoute canAccess={(role) => !isHtx(role) || canViewHtxReports(role)}><Reports /></ProtectedRoute>} />
        <Route path="tcvn" element={<TCVNReference />} />
        <Route path="account-info" element={<AccountInfo />} />
        <Route path="change-password" element={<ChangePassword />} />

        {/* Admin Routes */}
        {renderAdminRoutes()}

        {/* HTX Management Routes */}
        {renderHtxRoutes()}

        {/* Journal and Farmer Routes */}
        {renderJournalRoutes()}
      </Route>

      {/* Fallback 404 Route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
