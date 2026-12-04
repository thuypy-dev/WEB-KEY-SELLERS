import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminHeader from '../components/AdminHeader';
import useLanguageStore from '../../store/useLanguageStore';
import useSettingsStore from '../../store/useSettingsStore';

const AdminLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguageStore();
  const settings = useSettingsStore((state) => state.settings);

  return (
    <div className="flex min-h-screen dark:bg-[#0b0f19] bg-slate-50 dark:text-slate-200 text-slate-800 font-sans transition-colors duration-200">
      {/* 1. Sidebar bên trái (Desktop sticky + Mobile drawer) */}
      <AdminSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* 2. Content Area bên phải */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Vùng nội dung chính thay đổi theo Route */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          <Outlet />
        </main>

        {/* Admin Footer */}
        <footer className="px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2 bg-white/50 dark:bg-[#0b0f19]/60">
          <span>
            © 2026 {settings.storeName || 'PDTKey'} Admin. {t('allRightsReserved')}
          </span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            {t('adminFooterTagline', 'Real-time Management Console')}
          </span>
        </footer>
      </div>
    </div>
  );
};

export default AdminLayout;
