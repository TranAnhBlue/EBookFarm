import React from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

import FormBuilder from '../pages/Admin/FormBuilder';
import UserManagement from '../pages/Admin/UserManagement';
import Dashboard from '../pages/Admin/Dashboard';
import AdminJournalMgmt from '../pages/Admin/AdminJournalMgmt';
import AccountInfo from '../pages/Admin/AccountInfo';
import GroupManagement from '../pages/Admin/GroupManagement';
import VietGAPHouseholds from '../pages/Admin/VietGAPHouseholds';
import RolesManagement from '../pages/Admin/RolesManagement';
import NewsManagement from '../pages/Admin/NewsManagement';
import ConsultationManagement from '../pages/Admin/ConsultationManagement';
import GeminiTest from '../pages/Admin/GeminiTest';
import OpenAITest from '../pages/Admin/OpenAITest';
import GroqTest from '../pages/Admin/GroqTest';
import RAGTest from '../pages/Admin/RAGTest';
import ChatStats from '../pages/Admin/ChatStats';
import SystemLogs from '../pages/Admin/SystemLogs';
import BackupMgmt from '../pages/Admin/BackupMgmt';

export const renderAdminRoutes = () => (
  <>
    <Route path="form-builder" element={<ProtectedRoute requireAdmin><FormBuilder /></ProtectedRoute>} />
    <Route path="admin/users" element={<ProtectedRoute requireAdmin><UserManagement /></ProtectedRoute>} />
    <Route path="admin/dashboard" element={<ProtectedRoute requireAdmin><Dashboard /></ProtectedRoute>} />
    <Route path="admin/journals" element={<ProtectedRoute requireAdmin><AdminJournalMgmt /></ProtectedRoute>} />
    <Route path="admin/accounts-mgmt" element={<ProtectedRoute requireAdmin><AccountInfo /></ProtectedRoute>} />
    <Route path="admin/groups" element={<ProtectedRoute requireAdmin><GroupManagement /></ProtectedRoute>} />
    <Route path="admin/vietgap-households" element={<ProtectedRoute requireAdmin><VietGAPHouseholds /></ProtectedRoute>} />
    <Route path="admin/roles" element={<ProtectedRoute requireAdmin><RolesManagement /></ProtectedRoute>} />
    <Route path="admin/news" element={<ProtectedRoute requireAdmin><NewsManagement /></ProtectedRoute>} />
    <Route path="admin/consultations" element={<ProtectedRoute requireAdmin><ConsultationManagement /></ProtectedRoute>} />
    <Route path="admin/gemini-test" element={<ProtectedRoute requireAdmin><GeminiTest /></ProtectedRoute>} />
    <Route path="admin/openai-test" element={<ProtectedRoute requireAdmin><OpenAITest /></ProtectedRoute>} />
    <Route path="admin/groq-test" element={<ProtectedRoute requireAdmin><GroqTest /></ProtectedRoute>} />
    <Route path="admin/rag-test" element={<ProtectedRoute requireAdmin><RAGTest /></ProtectedRoute>} />
    <Route path="admin/chat-stats" element={<ProtectedRoute requireAdmin><ChatStats /></ProtectedRoute>} />
    <Route path="admin/logs" element={<ProtectedRoute requireAdmin><SystemLogs /></ProtectedRoute>} />
    <Route path="admin/backup" element={<ProtectedRoute requireAdmin><BackupMgmt /></ProtectedRoute>} />
  </>
);

export default renderAdminRoutes;
