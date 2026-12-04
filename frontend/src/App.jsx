import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
} from 'react-router-dom';

// Import Components
import Header from './components/Header';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import ChatWidget from './components/ChatBot/ChatWidget';
import SessionManager from './components/SessionManager';
import useSettingsStore from './store/useSettingsStore';

// Import Pages (Trang chính load ngay)
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import CategoryPage from './pages/CategoryPage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import SearchResultsPage from './pages/SearchResultsPage';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './admin/components/ProtectedRoute';

// Lazy load các trang phụ phía khách hàng
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const SuccessPage = lazy(() => import('./pages/SuccessPage'));
const OrderHistoryPage = lazy(() => import('./pages/OrderHistoryPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const MaintenancePage = lazy(() => import('./pages/MaintenancePage'));
const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const FAQPage = lazy(() => import('./pages/FAQPage'));

// Lazy load toàn bộ khu vực Admin (tách recharts, xlsx khỏi bundle khách hàng)
const AdminLayout = lazy(() => import('./admin/layouts/AdminLayout'));
const DashboardPage = lazy(() => import('./admin/pages/DashboardPage'));
const ProductListPage = lazy(() => import('./admin/pages/products/ProductListPage'));
const ProductFormPage = lazy(() => import('./admin/pages/products/ProductFormPage'));
const CategoryListPage = lazy(() => import('./admin/pages/categories/CategoryListPage'));
const CategoryFormPage = lazy(() => import('./admin/pages/categories/CategoryFormPage'));
const OrderListPage = lazy(() => import('./admin/pages/orders/OrderListPage'));
const UserListPage = lazy(() => import('./admin/pages/users/UserListPage'));
const StaffListPage = lazy(() => import('./admin/pages/users/StaffListPage'));
const StockListPage = lazy(() => import('./admin/pages/stock/StockListPage'));
const SettingsPage = lazy(() => import('./admin/pages/settings/SettingsPage'));
const ReviewListPage = lazy(() => import('./admin/pages/reviews/ReviewListPage'));

// --- TẠO COMPONENT PUBLIC LAYOUT ---
// Layout này chỉ dành cho khách: Có Header, Footer, ChatWidget
const PublicLayout = () => {
  return (
    <>
      <ChatWidget />
      <Header />
      <main className="flex-grow">
        <Outlet /> {/* Các trang con (Home, Product...) sẽ hiện ở đây */}
      </main>
      <Footer />
    </>
  );
};

function App() {
  const fetchPublicSettings = useSettingsStore((state) => state.fetchPublicSettings);

  React.useEffect(() => {
    fetchPublicSettings();
  }, [fetchPublicSettings]);

  return (
    <Router>
      <ScrollToTop />
      {/* SessionManager chạy toàn cục để check token */}
      <SessionManager />

      <div className="min-h-screen overflow-x-hidden w-full dark:bg-gradient-to-b dark:from-slate-800 dark:to-vtv-dark bg-slate-50 dark:text-gray-200 text-slate-800 font-sans flex flex-col transition-colors duration-200">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center text-gray-400 text-sm">
              Đang tải...
            </div>
          }
        >
          <Routes>
            {/* --- NHÓM ROUTE PUBLIC (Dùng PublicLayout) --- */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/success" element={<SuccessPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/search" element={<SearchResultsPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/products" element={<CategoryPage />} />
              <Route path="/policy/:type" element={<PolicyPage />} />
              <Route path="*" element={<NotFoundPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FAQPage />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/orders" element={<OrderHistoryPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
              </Route>
            </Route>

            {/* --- NHÓM ROUTE ADMIN & STAFF (HỖ TRỢ ADMIN, SUPPORT VÀ STAFF) --- */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'SUPPORT', 'STAFF']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="products" element={<ProductListPage />} />
                <Route path="products/create" element={<ProductFormPage />} />
                <Route path="products/edit/:id" element={<ProductFormPage />} />
                <Route path="categories" element={<CategoryListPage />} />
                <Route path="categories/create" element={<CategoryFormPage />} />
                <Route
                  path="categories/edit/:id"
                  element={<CategoryFormPage />}
                />
                <Route path="orders" element={<OrderListPage />} />
                <Route path="customers" element={<UserListPage />} />
                <Route path="staff" element={<StaffListPage />} />
                <Route path="stock" element={<StockListPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="reviews" element={<ReviewListPage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </div>
    </Router>
  );
}

export default App;
