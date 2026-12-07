import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';

import { StaffProtectedRoute } from '../../src/components/staff/StaffProtectedRoute';
import { StaffLayout } from '../../src/components/staff/StaffLayout';
import { StaffLoginPage } from '../../src/pages/staff/StaffLoginPage';
import { StaffDashboardPage } from '../../src/pages/staff/StaffDashboardPage';
import { StaffProfilePage } from '../../src/pages/staff/StaffProfilePage';
import { StaffOrderDetailsPage, StaffOrdersPage } from '../../src/pages/staff/StaffOrdersPage';
import { StaffShipmentsPage } from '../../src/pages/staff/StaffShipmentsPage';
import { StaffInventoryPage, StaffProductsPage } from '../../src/pages/staff/StaffInventoryPage';
import { StaffCustomersPage, StaffReturnsPage, StaffSupportPage } from '../../src/pages/staff/StaffCustomersAndSupportPage';
import { StaffNotificationsPage, StaffTasksPage } from '../../src/pages/staff/StaffTasksAndNotificationsPage';
import { StaffActivityPage, StaffReportsPage } from '../../src/pages/staff/StaffActivityAndReportsPage';

export default function StaffApp() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Isolated Staff Operations Portal (Port 5175) */}
            <Route path="/" element={<Navigate to="/staff/dashboard" replace />} />
            <Route path="/login" element={<Navigate to="/staff/login" replace />} />
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route path="/staff" element={<StaffProtectedRoute />}>
              <Route element={<StaffLayout />}>
                <Route index element={<Navigate to="/staff/dashboard" replace />} />
                <Route path="dashboard" element={<StaffDashboardPage />} />
                <Route path="profile" element={<StaffProfilePage />} />
                <Route path="orders" element={<StaffOrdersPage mode="orders" />} />
                <Route path="orders/:id" element={<StaffOrderDetailsPage />} />
                <Route path="packing" element={<StaffOrdersPage mode="packing" />} />
                <Route path="shipments" element={<StaffShipmentsPage />} />
                <Route path="products" element={<StaffProductsPage />} />
                <Route path="inventory" element={<StaffInventoryPage />} />
                <Route path="customers" element={<StaffCustomersPage />} />
                <Route path="support" element={<StaffSupportPage />} />
                <Route path="returns" element={<StaffReturnsPage />} />
                <Route path="tasks" element={<StaffTasksPage />} />
                <Route path="notifications" element={<StaffNotificationsPage />} />
                <Route path="activity" element={<StaffActivityPage />} />
                <Route path="reports" element={<StaffReportsPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/staff/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
