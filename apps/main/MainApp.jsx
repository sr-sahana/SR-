import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { StoreSettingsProvider } from '../../src/context/StoreSettingsContext';
import { CartProvider } from '../../src/context/CartContext';
import { WishlistProvider } from '../../src/context/WishlistContext';

import { StorefrontLayout } from '../../src/components/storefront/StorefrontLayout';
import { HomePage } from '../../src/pages/storefront/HomePage';
import { ShopPage } from '../../src/pages/storefront/ShopPage';
import { ProductDetailPage } from '../../src/pages/storefront/ProductDetailPage';
import { CartPage } from '../../src/pages/storefront/CartPage';
import { CheckoutPage } from '../../src/pages/storefront/CheckoutPage';
import { AboutPage, ContactPage, NotFoundPage, PolicyPage } from '../../src/pages/storefront/SupportPages';

import {
  CustomerLoginPage,
  CustomerRegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from '../../src/pages/customer/CustomerAuthPages';
import { CustomerGuard } from '../../src/pages/customer/CustomerGuard';
import { AccountLayout } from '../../src/pages/customer/AccountLayout';
import { AccountOverviewPage } from '../../src/pages/customer/AccountOverviewPage';
import { AccountOrdersPage, OrderDetailPage } from '../../src/pages/customer/AccountOrdersPage';
import {
  AccountAddressesPage,
  AccountWishlistPage,
  RecentlyViewedPage,
} from '../../src/pages/customer/AccountWishlistAndRecentPages';

export default function MainApp() {
  return (
    <ToastProvider>
      <AuthProvider>
        <StoreSettingsProvider>
          <CartProvider>
            <WishlistProvider>
              <BrowserRouter>
                <Routes>
                  {/* Customer Storefront & Account Portal (Port 5173) */}
                  <Route element={<StorefrontLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shop" element={<ShopPage />} />
                    <Route path="/men" element={<ShopPage defaultDepartment="men" />} />
                    <Route path="/women" element={<ShopPage defaultDepartment="women" />} />
                    <Route path="/kids" element={<ShopPage defaultDepartment="kids" />} />
                    <Route path="/new-arrivals" element={<ShopPage defaultMode="new_arrivals" />} />
                    <Route path="/collections" element={<ShopPage defaultMode="collections" />} />
                    <Route path="/product/:slug" element={<ProductDetailPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/policies/:slug" element={<PolicyPage />} />

                    <Route path="/login" element={<CustomerLoginPage />} />
                    <Route path="/register" element={<CustomerRegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    <Route path="/account" element={<CustomerGuard />}>
                      <Route element={<AccountLayout />}>
                        <Route index element={<AccountOverviewPage />} />
                        <Route path="orders" element={<AccountOrdersPage />} />
                        <Route path="orders/:orderNumber" element={<OrderDetailPage />} />
                        <Route path="addresses" element={<AccountAddressesPage />} />
                        <Route path="wishlist" element={<AccountWishlistPage />} />
                        <Route path="recently-viewed" element={<RecentlyViewedPage />} />
                      </Route>
                    </Route>

                    <Route path="/404" element={<NotFoundPage />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/404" replace />} />
                </Routes>
              </BrowserRouter>
            </WishlistProvider>
          </CartProvider>
        </StoreSettingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
