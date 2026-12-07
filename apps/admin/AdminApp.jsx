import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';

import { AdminGuard } from '../../src/components/admin/AdminGuard';
import { AdminLayout } from '../../src/components/admin/AdminLayout';
import { AdminLoginPage } from '../../src/pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '../../src/pages/admin/AdminDashboardPage';
import { AdminProductsPage } from '../../src/pages/admin/AdminProductsPage';
import { AdminCategoriesPage } from '../../src/pages/admin/AdminCategoriesPage';
import { AdminBrandsPage } from '../../src/pages/admin/AdminBrandsPage';
import { AdminAttributesPage } from '../../src/pages/admin/AdminAttributesPage';
import { AdminSuppliersPage } from '../../src/pages/admin/AdminSuppliersPage';
import { AdminInventoryPage } from '../../src/pages/admin/AdminInventoryPage';
import { AdminOrdersPage } from '../../src/pages/admin/AdminOrdersPage';
import { AdminCouponsPage } from '../../src/pages/admin/AdminCouponsPage';
import { AdminCustomersPage } from '../../src/pages/admin/AdminCustomersPage';
import { AdminStaffPage } from '../../src/pages/admin/AdminStaffPage';
import { AdminContentPage } from '../../src/pages/admin/AdminContentPage';
import { AdminShippingPage } from '../../src/pages/admin/AdminShippingPage';
import { AdminSettingsPage } from '../../src/pages/admin/AdminSettingsPage';
import { AdminActivityPage } from '../../src/pages/admin/AdminActivityPage';
import { AdminReportsPage } from '../../src/pages/admin/AdminReportsPage';
import { AdminPaymentsPage } from '../../src/pages/admin/AdminPaymentsPage';
import { AdminReviewsPage } from '../../src/pages/admin/AdminReviewsPage';
import { AdminSupportPage } from '../../src/pages/admin/AdminSupportPage';
import { AdminProfilePage, AdminResetPasswordPage } from '../../src/pages/admin/AdminProfilePage';

export default function AdminApp() {
  return (
    <div className="admin-light min-h-screen bg-ed-canvas text-ed-primary">
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
            {/* Isolated Admin Portal (Port 5174) */}
            <Route path="/" element={<Navigate to="/admin" replace />} />
            <Route path="/login" element={<Navigate to="/admin/login" replace />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/reset-password" element={<AdminResetPasswordPage />} />
            <Route path="/admin" element={<AdminGuard />}>
              <Route element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="brands" element={<AdminBrandsPage />} />
                <Route path="attributes" element={<AdminAttributesPage />} />
                <Route path="suppliers" element={<AdminSuppliersPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="coupons" element={<AdminCouponsPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="staff" element={<AdminStaffPage />} />
                <Route path="support" element={<AdminSupportPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="content" element={<AdminContentPage />} />
                <Route path="shipping" element={<AdminShippingPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="activity" element={<AdminActivityPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </div>
  );
}
