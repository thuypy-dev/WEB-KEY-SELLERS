import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  X,
  Package,
  User,
  ShoppingCart,
  Loader,
  Sparkles,
  Home,
  ArrowLeft,
  AlertTriangle,
  Star,
  CheckCheck,
  RefreshCw,
  Menu,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import axiosClient from '../../store/axiosClient';
import useThemeStore from '../../store/useThemeStore';
import useLanguageStore from '../../store/useLanguageStore';
import LanguageSwitcher from '../../components/LanguageSwitcher';

const READ_NOTIFS_KEY = 'pdt_admin_read_notifs';

const NOTIF_META = {
  order: {
    icon: ShoppingCart,
    badgeClass: 'bg-blue-500/15 text-blue-500 border-blue-500/20',
  },
  stock: {
    icon: AlertTriangle,
    badgeClass: 'bg-amber-500/15 text-amber-500 border-amber-500/20',
  },
  review: {
    icon: Star,
    badgeClass: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/20',
  },
};

const formatRelativeTime = (dateValue, t) => {
  const diffMs = Date.now() - new Date(dateValue).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return t('justNow', 'Vừa xong');
  if (minutes < 60) return `${minutes} ${t('minutesAgo', 'phút trước')}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${t('hoursAgo', 'giờ trước')}`;
  const days = Math.floor(hours / 24);
  return `${days} ${t('daysAgo', 'ngày trước')}`;
};

const AdminHeader = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const { t } = useLanguageStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);
  const inputRef = useRef(null);

  // Thông báo Admin
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(READ_NOTIFS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const notifRef = useRef(null);

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setNotifLoading(true);
    try {
      const res = await axiosClient.get('/admin/dashboard/notifications');
      setNotifications(Array.isArray(res?.notifications) ? res.notifications : []);
    } catch (error) {
      console.error('Lỗi tải thông báo:', error);
    } finally {
      if (!silent) setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => fetchNotifications(true), 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const persistReadIds = (nextIds) => {
    setReadIds(nextIds);
    try {
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(nextIds.slice(-100)));
    } catch {
      // Bỏ qua lỗi quota localStorage
    }
  };

  const handleMarkAllRead = () => {
    const merged = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistReadIds(merged);
  };

  const handleNotificationClick = (item) => {
    if (!readIds.includes(item.id)) {
      persistReadIds([...readIds, item.id]);
    }
    setShowNotifications(false);
    if (item.link) navigate(item.link);
  };

  // Phím tắt Ctrl + K cho Admin
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // --- 1. LOGIC GỌI API (DEBOUNCE) ---
  useEffect(() => {
    if (query.length < 2) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get(`/admin/search?q=${query}`);
        setResults(res);
        setShowDropdown(true);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  // Đóng dropdown khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setShowDropdown(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleNavigate = (path) => {
    navigate(path);
    setShowDropdown(false);
    setQuery('');
  };

  const hasResults =
    results &&
    (results.orders?.length > 0 ||
      results.products?.length > 0 ||
      results.users?.length > 0);

  return (
    <header className="h-16 glass-panel border-b border-slate-200 dark:border-white/10 dark:bg-[#0b0f19]/85 bg-white/90 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 transition-colors duration-200 gap-3">
      {/* Left: Mobile Menu Button + Search Bar */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t('openMenu', 'Mở menu')}
          className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 transition shrink-0"
        >
          <Menu size={19} />
        </button>

        {/* --- SEARCH BAR --- */}
        <div className="relative w-full max-w-md" ref={searchRef}>
        <div className="relative flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.length >= 2 && setShowDropdown(true)}
            placeholder={t('adminSearchPlaceholder')}
            className="w-full dark:bg-[#111827] bg-slate-100 border border-slate-200 dark:border-white/10 dark:text-gray-200 text-slate-900 text-sm rounded-xl py-2 pl-10 pr-20 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <Search className="absolute left-3 text-slate-400 dark:text-slate-500" size={17} />

          <div className="absolute right-2.5 flex items-center gap-1.5">
            {loading && <Loader className="text-blue-500 animate-spin" size={16} />}
            {query && !loading && (
              <button
                onClick={() => {
                  setQuery('');
                  setResults(null);
                }}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={15} />
              </button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 bg-white text-slate-500 border border-slate-300 shadow-sm pointer-events-none">
              {typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/i.test(navigator.platform) ? (
                <>
                  <span className="text-xs">⌘</span>K
                </>
              ) : (
                'Ctrl+K'
              )}
            </kbd>
          </div>
        </div>

        {/* --- DROPDOWN KẾT QUẢ --- */}
        {showDropdown && (
          <div className="absolute top-full mt-2 left-0 w-full dark:bg-[#111827] bg-white border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[400px] overflow-y-auto z-50">
            {!hasResults && !loading && (
              <div className="p-4 text-center text-slate-500 text-sm">
                {t('noResultsFound', 'Không tìm thấy kết quả nào.')}
              </div>
            )}

            {/* 1. KẾT QUẢ ĐƠN HÀNG */}
            {results?.orders?.length > 0 && (
              <div>
                <div className="px-4 py-2 dark:bg-slate-800/50 bg-slate-100 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <ShoppingCart size={14} className="text-indigo-400" /> {t('orders', 'Đơn hàng')}
                </div>
                {results.orders.map((ord) => (
                  <div
                    key={ord.id}
                    onClick={() => handleNavigate('/admin/orders')}
                    className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-slate-800/80 cursor-pointer border-b border-slate-100 dark:border-slate-800/50 transition flex justify-between items-center"
                  >
                    <div>
                      <div className="text-slate-900 dark:text-white text-sm font-semibold">
                        #{ord.code}
                      </div>
                      <div className="text-xs text-slate-500">{ord.user?.email}</div>
                    </div>
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full dark:bg-slate-800 bg-slate-200 text-blue-600 dark:text-blue-400">
                      {ord.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* 2. KẾT QUẢ SẢN PHẨM */}
            {results?.products?.length > 0 && (
              <div>
                <div className="px-4 py-2 dark:bg-slate-800/50 bg-slate-100 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Package size={14} className="text-emerald-400" /> {t('products', 'Sản phẩm')}
                </div>
                {results.products.map((prod) => (
                  <div
                    key={prod.id}
                    onClick={() => handleNavigate('/admin/products')}
                    className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-slate-800/80 cursor-pointer border-b border-slate-100 dark:border-slate-800/50 transition flex items-center gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg dark:bg-slate-700 bg-slate-200 overflow-hidden shrink-0 border border-slate-200 dark:border-white/10">
                      {prod.thumbnail ? (
                        <img
                          src={prod.thumbnail}
                          className="w-full h-full object-cover"
                          alt=""
                        />
                      ) : (
                        ''
                      )}
                    </div>
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {prod.name}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 3. KẾT QUẢ KHÁCH HÀNG */}
            {results?.users?.length > 0 && (
              <div>
                <div className="px-4 py-2 dark:bg-slate-800/50 bg-slate-100 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <User size={14} className="text-amber-400" /> {t('customers', 'Khách hàng')}
                </div>
                {results.users.map((u) => (
                  <div
                    key={u.id}
                    onClick={() => handleNavigate('/admin/customers')}
                    className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-slate-800/80 cursor-pointer transition"
                  >
                    <div className="text-slate-900 dark:text-white text-sm font-semibold">
                      {u.fullName || t('unnamedUser', 'Chưa đặt tên')}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">{u.email}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {/* Actions Right (Quay lại Trang chủ + Language Switcher + Theme Switcher + Notification) */}
      <div className="flex items-center gap-2.5">
        {/* NÚT QUAY LẠI TRANG CHỦ */}
        <Link
          to="/"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 transition shadow-sm"
          title={t('backToHome')}
        >
          <Home size={15} className="text-blue-500" />
          <span className="hidden sm:inline">{t('backToHome')}</span>
        </Link>

        {/* NÚT CHUYỂN ĐỔI NGÔN NGỮ */}
        <LanguageSwitcher />

        {/* NÚT CHUYỂN ĐỔI THEME */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle Theme"
          className="p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 transition-colors"
          title={theme === 'dark' ? t('themeLight') : t('themeDark')}
        >
          {theme === 'dark' ? (
            <Sun size={19} className="text-amber-400" />
          ) : (
            <Moon size={19} className="text-slate-700" />
          )}
        </button>

        {/* CHUÔNG THÔNG BÁO */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              const nextOpen = !showNotifications;
              setShowNotifications(nextOpen);
              if (nextOpen) fetchNotifications(notifications.length > 0);
            }}
            aria-label={t('notifications', 'Thông báo')}
            title={t('notifications', 'Thông báo')}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 transition-colors relative cursor-pointer"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              </>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {t('notifications', 'Thông báo')}
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-rose-500/15 text-rose-500">
                      {unreadCount} {t('newCountLabel', 'mới')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => fetchNotifications()}
                    disabled={notifLoading}
                    title={t('refresh', 'Làm mới')}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <RefreshCw size={14} className={notifLoading ? 'animate-spin' : ''} />
                  </button>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      title={t('markAllReadTitle', 'Đánh dấu đã đọc tất cả')}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition cursor-pointer"
                    >
                      <CheckCheck size={14} />
                      <span>{t('markAllRead', 'Đọc hết')}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                {notifLoading && notifications.length === 0 ? (
                  <div className="py-10 flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Loader size={20} className="animate-spin" />
                    <span className="text-xs">{t('loadingNotifications', 'Đang tải thông báo...')}</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-10 px-4 text-center text-slate-400">
                    <Bell size={24} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      {t('noNotifications', 'Chưa có thông báo mới')}
                    </p>
                    <p className="text-xs mt-1">
                      {t('noNotificationsDesc', 'Đơn chờ xử lý, cảnh báo kho key và đánh giá mới sẽ hiển thị tại đây.')}
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const meta = NOTIF_META[item.type] || NOTIF_META.order;
                    const Icon = meta.icon;
                    const isUnread = !readIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNotificationClick(item)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer ${
                          isUnread ? 'bg-blue-50/60 dark:bg-blue-500/5' : ''
                        }`}
                      >
                        <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${meta.badgeClass}`}>
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {item.title}
                            </p>
                            {isUnread && (
                              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {item.description}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                            {formatRelativeTime(item.createdAt, t)}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
