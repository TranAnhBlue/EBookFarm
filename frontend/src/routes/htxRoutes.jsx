import React, { lazy } from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import {
  isAdmin,
  isHtxDirector,
  isHtxTechnical,
  isHtxDistribution,
  isHtxAccountant,
  canAccessHtxFarmerManagement,
  canHandleFarmerSubmissions,
  canManageAccountingOperations,
  canManageDistributionFinance,
  canManageDistributionOperations,
  canManageFinance,
  canManageHtxJournals,
  canManageSupplies,
  canManageTechnicalOperations,
  canManageTraceability,
  canViewHtxJournals,
  canViewHtxReports,
  canViewInventory,
  canViewTraceability,
} from '../utils/roles';

import HtxJournalMgmt from '../pages/HTX/HtxJournalMgmt';
import HtxJournalApproval from '../pages/HTX/HtxJournalApproval';
import DurianElectronicJournal from '../pages/HTX/DurianElectronicJournal';

const HtxFarmerMgmt = lazy(() => import('../pages/HTX/HtxFarmerMgmt'));
const HtxInventoryMgmt = lazy(() => import('../pages/HTX/HtxInventoryMgmt'));
const HtxProductMgmt = lazy(() => import('../pages/HTX/HtxProductMgmt'));
const HtxBatchMgmt = lazy(() => import('../pages/HTX/HtxBatchMgmt'));
const HtxPlantingRegionMgmt = lazy(() => import('../pages/HTX/HtxPlantingRegionMgmt'));
const HtxApprovedAgriInputMgmt = lazy(() => import('../pages/HTX/HtxApprovedAgriInputMgmt'));
const HtxSupplyMgmt = lazy(() => import('../pages/HTX/HtxSupplyMgmt'));
const HtxPortalSettings = lazy(() => import('../pages/HTX/HtxPortalSettings'));
const HtxDirectorConsole = lazy(() => import('../pages/HTX/HtxDirectorConsole'));
const HtxTechnicalConsole = lazy(() => import('../pages/HTX/HtxTechnicalConsole'));
const HtxDistributionConsole = lazy(() => import('../pages/HTX/HtxDistributionConsole'));
const HtxAccountingConsole = lazy(() => import('../pages/HTX/HtxAccountingConsole'));
const HtxManagementModule = lazy(() => import('../pages/HTX/HtxManagementModule'));
const HtxGisMap = lazy(() => import('../pages/HTX/HtxGisMap'));
const HtxIotDashboard = lazy(() => import('../pages/HTX/HtxIotDashboard'));

export const renderHtxRoutes = () => (
  <>
    <Route path="farmers" element={<ProtectedRoute htxOnly canAccess={canAccessHtxFarmerManagement}><HtxFarmerMgmt /></ProtectedRoute>} />
    <Route path="htx/farmers" element={<ProtectedRoute htxOnly canAccess={canAccessHtxFarmerManagement}><HtxFarmerMgmt /></ProtectedRoute>} />
    <Route path="inventory" element={<ProtectedRoute htxOnly canAccess={canViewInventory}><HtxInventoryMgmt /></ProtectedRoute>} />

    <Route path="htx/director" element={<ProtectedRoute htxOnly canAccess={isHtxDirector}><HtxDirectorConsole /></ProtectedRoute>} />
    <Route path="htx/technical" element={<ProtectedRoute htxOnly canAccess={isHtxTechnical}><HtxTechnicalConsole /></ProtectedRoute>} />
    <Route path="htx/distribution" element={<ProtectedRoute htxOnly canAccess={isHtxDistribution}><HtxDistributionConsole /></ProtectedRoute>} />
    <Route path="htx/accounting" element={<ProtectedRoute htxOnly canAccess={isHtxAccountant}><HtxAccountingConsole /></ProtectedRoute>} />
    <Route path="htx/documents" element={<ProtectedRoute htxOnly canAccess={isHtxDirector}><HtxManagementModule moduleKey="documents" /></ProtectedRoute>} />
    <Route path="htx/tasks" element={<ProtectedRoute htxOnly canAccess={isHtxDirector}><HtxManagementModule moduleKey="tasks" /></ProtectedRoute>} />
    <Route path="htx/finance" element={<ProtectedRoute htxOnly canAccess={canManageFinance}><HtxManagementModule moduleKey="finance" /></ProtectedRoute>} />
    <Route path="htx/partners" element={<ProtectedRoute htxOnly canAccess={isHtxDirector}><HtxManagementModule moduleKey="partners" /></ProtectedRoute>} />
    <Route path="htx/training" element={<ProtectedRoute htxOnly canAccess={isHtxDirector}><HtxManagementModule moduleKey="training" /></ProtectedRoute>} />
    <Route path="htx/technical-guidance" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="technical-guidance" /></ProtectedRoute>} />
    <Route path="htx/technical-training" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="technical-training" /></ProtectedRoute>} />
    <Route path="htx/pest-control" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="pest-control" /></ProtectedRoute>} />
    <Route path="htx/product-inspections" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="product-inspections" /></ProtectedRoute>} />
    <Route path="htx/nonconformities" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="nonconformities" /></ProtectedRoute>} />
    <Route path="htx/material-supervision" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="material-supervision" /></ProtectedRoute>} />
    <Route path="htx/approved-agri-inputs" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxApprovedAgriInputMgmt /></ProtectedRoute>} />
    <Route path="htx/technical-proposals" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="technical-proposals" /></ProtectedRoute>} />
    <Route path="htx/technical-reports" element={<ProtectedRoute htxOnly canAccess={canManageTechnicalOperations}><HtxManagementModule moduleKey="technical-reports" /></ProtectedRoute>} />
    <Route path="htx/farmer-reports" element={<ProtectedRoute htxOnly canAccess={canHandleFarmerSubmissions}><HtxManagementModule moduleKey="farmer-reports" /></ProtectedRoute>} />
    <Route path="htx/farmer-suggestions" element={<ProtectedRoute htxOnly canAccess={canHandleFarmerSubmissions}><HtxManagementModule moduleKey="farmer-suggestions" /></ProtectedRoute>} />
    <Route path="htx/farmer-equipment-requests" element={<ProtectedRoute htxOnly canAccess={(role) => isAdmin(role) || isHtxDirector(role)}><HtxManagementModule moduleKey="farmer-equipment-requests" /></ProtectedRoute>} />
    <Route path="htx/farmer-duty-confirmations" element={<ProtectedRoute htxOnly canAccess={canHandleFarmerSubmissions}><HtxManagementModule moduleKey="farmer-duty-confirmations" /></ProtectedRoute>} />
    <Route path="htx/distribution-orders" element={<ProtectedRoute htxOnly canAccess={canManageDistributionOperations}><HtxManagementModule moduleKey="distribution-orders" /></ProtectedRoute>} />
    <Route path="htx/distribution-shipments" element={<ProtectedRoute htxOnly canAccess={canManageDistributionOperations}><HtxManagementModule moduleKey="distribution-shipments" /></ProtectedRoute>} />
    <Route path="htx/market-development" element={<ProtectedRoute htxOnly canAccess={canManageDistributionOperations}><HtxManagementModule moduleKey="market-development" /></ProtectedRoute>} />
    <Route path="htx/customer-feedback" element={<ProtectedRoute htxOnly canAccess={canManageDistributionOperations}><HtxManagementModule moduleKey="customer-feedback" /></ProtectedRoute>} />
    <Route path="htx/product-finalization" element={<ProtectedRoute htxOnly canAccess={canManageDistributionOperations}><HtxManagementModule moduleKey="product-finalization" /></ProtectedRoute>} />
    <Route path="htx/distribution-finance" element={<ProtectedRoute htxOnly canAccess={canManageDistributionFinance}><HtxManagementModule moduleKey="distribution-finance-requests" /></ProtectedRoute>} />
    <Route path="htx/accounting-transactions" element={<ProtectedRoute htxOnly canAccess={canManageAccountingOperations}><HtxManagementModule moduleKey="accounting-transactions" /></ProtectedRoute>} />
    <Route path="htx/accounting-receivables" element={<ProtectedRoute htxOnly canAccess={canManageAccountingOperations}><HtxManagementModule moduleKey="accounting-receivables" /></ProtectedRoute>} />
    <Route path="htx/accounting-payables" element={<ProtectedRoute htxOnly canAccess={canManageAccountingOperations}><HtxManagementModule moduleKey="accounting-payables" /></ProtectedRoute>} />
    <Route path="htx/accounting-reports" element={<ProtectedRoute htxOnly canAccess={canManageAccountingOperations}><HtxManagementModule moduleKey="accounting-reports" /></ProtectedRoute>} />
    <Route path="htx/tax-obligations" element={<ProtectedRoute htxOnly canAccess={canManageAccountingOperations}><HtxManagementModule moduleKey="tax-obligations" /></ProtectedRoute>} />
    <Route path="htx/financial-recommendations" element={<ProtectedRoute htxOnly canAccess={canManageAccountingOperations}><HtxManagementModule moduleKey="financial-recommendations" /></ProtectedRoute>} />

    <Route path="htx/products" element={<ProtectedRoute htxOnly canAccess={canManageTraceability}><HtxProductMgmt /></ProtectedRoute>} />
    <Route path="htx/batches" element={<ProtectedRoute htxOnly canAccess={canManageTraceability}><HtxBatchMgmt /></ProtectedRoute>} />
    <Route path="htx/planting-regions" element={<ProtectedRoute htxOnly canAccess={canManageTraceability}><HtxPlantingRegionMgmt /></ProtectedRoute>} />
    <Route path="htx/supplies" element={<ProtectedRoute htxOnly canAccess={canManageSupplies}><HtxSupplyMgmt /></ProtectedRoute>} />
    <Route path="htx/gis-map" element={<ProtectedRoute htxOnly canAccess={canViewTraceability}><HtxGisMap /></ProtectedRoute>} />
    <Route path="htx/iot" element={<ProtectedRoute htxOnly canAccess={canViewTraceability}><HtxIotDashboard /></ProtectedRoute>} />
    <Route path="htx/settings" element={<ProtectedRoute htxOnly canAccess={isHtxDirector}><HtxPortalSettings /></ProtectedRoute>} />

    <Route path="htx/journals" element={<ProtectedRoute htxOnly canAccess={canViewHtxJournals}><HtxJournalMgmt /></ProtectedRoute>} />
    <Route path="htx/approvals" element={<ProtectedRoute htxOnly canAccess={canManageHtxJournals}><HtxJournalApproval /></ProtectedRoute>} />
    <Route path="htx/durian-electronic" element={<ProtectedRoute htxOnly canAccess={canManageHtxJournals}><DurianElectronicJournal /></ProtectedRoute>} />
  </>
);

export default renderHtxRoutes;
