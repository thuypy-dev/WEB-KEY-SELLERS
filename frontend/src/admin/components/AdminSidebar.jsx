import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Users,
  UserCog,
  FolderTree,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Package,
  LogOut,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import useAuthStore from '../../store/useAuthStore';
import useLanguageStore from '../../store/useLanguageStore';
import axiosClient from '../../store/axiosClient';

const SIDEBAR_GROUPS = [
  {
    groupKey: 'adminNavOverview',
    groupFallback: 'Tổng quan',
    items: [
      { key: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
    ],
  },
  {
    groupKey: 'adminNavBusiness',
    groupFallback: 'Kinh doanh & Kho',
    items: [
      { key: 'products', name: 'Sản phẩm', icon: ShoppingBag, path: '/admin/products' },
      { key: 'categories', name: 'Danh mục', icon: FolderTree, path: '/admin/categories' },
      { key: 'orders', name: 'Đơn hàng', icon: ShoppingCart, path: '/admin/orders' },
      { key: 'inventory', name: 'Kho hàng', icon: Package, path: '/admin/stock' },
      { key: 'reviews', name: 'Đánh giá', icon: MessageSquare, path: '/admin/reviews' },
    ],
  },
  {
    groupKey: 'adminNavPeople',
    groupFallback: 'Người dùng',
    items: [
      { key: 'customers', name: 'Khách hàng', icon: Users, path: '/admin/customers' },
      { key: 'staff', name: 'Nhân viên', icon: UserCog, path: '/admin/staff' },
    ],
  },
  {
    groupKey: 'adminNavSystem',
    groupFallback: 'Hệ thống',
    items: [
      { key: 'settings', name: 'Cài đặt', icon: Settings, path: '/admin/settings' },
    ],
  },
];

const AdminSidebar = ({ mobileOpen = false, onCloseMobile }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const { t } = useLanguageStore();
  const navigate = useNavigate();

  // Phím tắt Ctrl + B để đóng/mở Sidebar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = async () => {
    if (window.confirm(t('adminLogoutConfirm', 'Bạn có chắc muốn đăng xuất khỏi Admin?'))) {
      try {
        await axiosClient.post('/auth/logout');
      } catch (error) {
        console.error(error);
      } finally {
        logout();
        navigate('/login');
      }
    }
  };

  const canAccessItem = (itemKey) => {
    const userRole = String(user?.role || '').toUpperCase();
    if (userRole === 'ADMIN') return true;
    if (userRole === 'SUPPORT') {
      return ['dashboard', 'orders', 'customers', 'reviews'].includes(itemKey);
    }
    if (userRole === 'STAFF') {
      return ['dashboard', 'products', 'categories', 'orders', 'inventory', 'customers', 'reviews'].includes(itemKey);
    }
    return false;
  };

  const renderSidebarContent = (collapsed, isMobile = false) => (
    <>
      {/* Logo Area */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-white/10 shrink-0">
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-neon-blue shadow-sm">
              <Sparkles size={16} />
            </div>
            <span className="text-xl font-black text-slate-900 dark:text-white tracking-tighter">
              PDT<span className="text-blue-600 dark:text-blue-400">ADMIN</span>
            </span>
          </motion.div>
        )}

        {isMobile ? (
          <button
            onClick={onCloseMobile}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition ml-auto"
            aria-label={t('closeMenu', 'Đóng menu')}
          >
            <X size={19} />
          </button>
        ) : (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition ${
              collapsed ? 'mx-auto' : 'ml-auto'
            }`}
            title={collapsed ? t('adminExpandSidebar', 'Mở rộng (Ctrl + B)') : t('adminCollapseSidebar', 'Thu gọn (Ctrl + B)')}
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        )}
      </div>

      {/* Menu Items */}
      <div className="flex-1 py-4 overflow-y-auto">
        <nav className="space-y-4 px-3">
          {SIDEBAR_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canAccessItem(item.key));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.groupKey} className="space-y-1">
                {!collapsed && (
                  <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t(group.groupKey, group.groupFallback)}
                  </div>
                )}
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/admin'}
                    onClick={() => isMobile && onCloseMobile?.()}
                    className={({ isActive }) => `
                      flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
                      ${collapsed ? 'justify-center' : ''}
                      ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-neon-blue shadow-md'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-slate-800/80 hover:text-blue-600 dark:hover:text-white'
                      }
                    `}
                  >
                    <item.icon size={20} className="flex-shrink-0" />

                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="whitespace-nowrap text-sm font-medium"
                      >
                        {t(item.key, item.name)}
                      </motion.span>
                    )}

                    {collapsed && (
                      <div className="absolute left-full ml-2 px-2.5 py-1 dark:bg-slate-800 bg-slate-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                        {t(item.key, item.name)}
                      </div>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer (User Info + Logout) */}
      <div className="p-4 border-t border-slate-200 dark:border-white/10 shrink-0">
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center flex-col' : ''}`}>
          {/* Avatar */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md uppercase shrink-0 cursor-default">
            {user?.fullName ? user.fullName.substring(0, 2) : 'AD'}
          </div>

          {/* Info & Logout Button */}
          {!collapsed ? (
            <div className="flex-1 overflow-hidden flex justify-between items-center">
              <div className="min-w-0 mr-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.fullName || t('admin', 'Quản trị viên')}
                </p>
                <p className="text-xs text-slate-400 truncate font-mono">
                  {user?.email || 'admin@pdtkey.com'}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition cursor-pointer"
                title={t('logout', 'Đăng xuất')}
              >
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="mt-2 p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition cursor-pointer"
              title={t('logout', 'Đăng xuất')}
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <motion.aside
        animate={{ width: isCollapsed ? 80 : 260 }}
        className="hidden md:flex dark:bg-[#0d1117] bg-white border-r border-slate-200 dark:border-white/10 h-screen sticky top-0 flex-col z-20 transition-all duration-300 shadow-xl shrink-0"
      >
        {renderSidebarContent(isCollapsed, false)}
      </motion.aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[82vw] h-full dark:bg-[#0d1117] bg-white border-r border-slate-200 dark:border-white/10 flex flex-col shadow-2xl"
          >
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
};

export default AdminSidebar;
