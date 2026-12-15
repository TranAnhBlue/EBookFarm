import React, { lazy } from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import { isFarmer, canManageHtxJournals } from '../utils/roles';

const canAccessJournal = (role) => isFarmer(role) || canManageHtxJournals(role);

import JournalList from '../pages/Journal/JournalList';
import JournalEntry from '../pages/Journal/JournalEntry';
import ProductionTech from '../pages/Journal/ProductionTech';
import FarmerInventory from '../pages/Journal/FarmerInventory';
import DurianJournalPage from '../pages/Journal/DurianJournalPage';
import DurianElectronicJournal from '../pages/HTX/DurianElectronicJournal';
import AgricultureModels from '../pages/Admin/AgricultureModels';
import AdminInventory from '../pages/Admin/AdminInventory';
import InventoryCategory from '../pages/Admin/InventoryCategory';

const FarmerSupplyMgmt = lazy(() => import('../pages/Journal/FarmerSupplyMgmt'));
const FarmerHtxAssignments = lazy(() => import('../pages/Journal/FarmerHtxAssignments'));
const FarmerHtxFeedback = lazy(() => import('../pages/Journal/FarmerHtxFeedback'));
const JournalTypeSelector = lazy(() => import('../pages/Journal/JournalTypeSelector'));
const VietGAPTrongTrot = lazy(() => import('../pages/Journal/VietGAP/VietGAPTrongTrot'));
const VietGAPChanNuoi = lazy(() => import('../pages/Journal/VietGAP/VietGAPChanNuoi'));
const VietGAPThuySan = lazy(() => import('../pages/Journal/VietGAP/VietGAPThuySan'));
const HuuCoCayTrong = lazy(() => import('../pages/Journal/HuuCo/HuuCoCayTrong'));
const HuuCoChanNuoi = lazy(() => import('../pages/Journal/HuuCo/HuuCoChanNuoi'));
const HuuCoThuySan = lazy(() => import('../pages/Journal/HuuCo/HuuCoThuySan'));

export const renderJournalRoutes = () => (
  <>
    <Route path="journals/view/:id" element={<ProtectedRoute><JournalEntry /></ProtectedRoute>} />

    <Route path="agriculture-models" element={<ProtectedRoute><AgricultureModels /></ProtectedRoute>} />
    <Route path="inventory/items" element={<ProtectedRoute><AdminInventory /></ProtectedRoute>} />
    <Route path="inventory/categories" element={<ProtectedRoute><InventoryCategory /></ProtectedRoute>} />
    <Route path="inventory/models" element={<ProtectedRoute><AdminInventory /></ProtectedRoute>} />

    <Route path="vietgap/:subCategory">
      <Route index element={<ProtectedRoute canAccess={canAccessJournal}><JournalList /></ProtectedRoute>} />
      <Route path="new/:schemaId" element={<ProtectedRoute canAccess={canAccessJournal}><JournalEntry /></ProtectedRoute>} />
      <Route path="edit/:id" element={<ProtectedRoute canAccess={canAccessJournal}><JournalEntry /></ProtectedRoute>} />
      <Route path="durian" element={<ProtectedRoute canAccess={canAccessJournal}><DurianJournalPage /></ProtectedRoute>} />
      <Route path="durian/:id" element={<ProtectedRoute canAccess={canAccessJournal}><DurianJournalPage /></ProtectedRoute>} />
    </Route>
    
    <Route path="farmer/durian-journal" element={<ProtectedRoute farmerOnly><DurianElectronicJournal /></ProtectedRoute>} />
    
    <Route path="huuco/:subCategory">
      <Route index element={<ProtectedRoute canAccess={canAccessJournal}><JournalList /></ProtectedRoute>} />
      <Route path="new/:schemaId" element={<ProtectedRoute canAccess={canAccessJournal}><JournalEntry /></ProtectedRoute>} />
      <Route path="edit/:id" element={<ProtectedRoute canAccess={canAccessJournal}><JournalEntry /></ProtectedRoute>} />
    </Route>

    {/* === Nhật ký chuẩn VietGAP & Hữu cơ === */}
    <Route path="journal/select" element={<ProtectedRoute><JournalTypeSelector /></ProtectedRoute>} />
    <Route path="vietgap/trong-trot" element={<ProtectedRoute canAccess={canAccessJournal}><VietGAPTrongTrot /></ProtectedRoute>} />
    <Route path="vietgap/chan-nuoi" element={<ProtectedRoute canAccess={canAccessJournal}><VietGAPChanNuoi /></ProtectedRoute>} />
    <Route path="vietgap/thuy-san" element={<ProtectedRoute canAccess={canAccessJournal}><VietGAPThuySan /></ProtectedRoute>} />
    <Route path="huuco/cay-trong" element={<ProtectedRoute canAccess={canAccessJournal}><HuuCoCayTrong /></ProtectedRoute>} />
    <Route path="huuco/chan-nuoi" element={<ProtectedRoute canAccess={canAccessJournal}><HuuCoChanNuoi /></ProtectedRoute>} />
    <Route path="huuco/thuy-san" element={<ProtectedRoute canAccess={canAccessJournal}><HuuCoThuySan /></ProtectedRoute>} />
    
    <Route path="thongminh/:subCategory">
      <Route index element={<ProtectedRoute canAccess={canAccessJournal}><JournalList /></ProtectedRoute>} />
      <Route path="new/:schemaId" element={<ProtectedRoute canAccess={canAccessJournal}><JournalEntry /></ProtectedRoute>} />
      <Route path="edit/:id" element={<ProtectedRoute canAccess={canAccessJournal}><JournalEntry /></ProtectedRoute>} />
    </Route>
    
    <Route path="docs" element={<ProtectedRoute farmerOnly><ProductionTech /></ProtectedRoute>} />
    <Route path="htx-assignments" element={<ProtectedRoute farmerOnly><FarmerHtxAssignments /></ProtectedRoute>} />
    <Route path="htx-feedback" element={<ProtectedRoute farmerOnly><FarmerHtxFeedback /></ProtectedRoute>} />
    <Route path="inventory/farmer" element={<ProtectedRoute farmerOnly><FarmerInventory /></ProtectedRoute>} />
    <Route path="supplies/farmer" element={<ProtectedRoute farmerOnly><FarmerSupplyMgmt /></ProtectedRoute>} />
  </>
);

export default renderJournalRoutes;
