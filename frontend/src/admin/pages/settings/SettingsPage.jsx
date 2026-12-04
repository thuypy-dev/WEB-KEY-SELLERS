import React, { useEffect, useState } from 'react';
import {
  Save,
  User,
  Lock,
  Shield,
  CreditCard,
  Eye,
  EyeOff,
  Store,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Webhook,
  Copy,
  RefreshCw,
} from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';
import useSettingsStore, { DEFAULT_PUBLIC_SETTINGS } from '../../../store/useSettingsStore';
import useLanguageStore from '../../../store/useLanguageStore';
import axiosClient from '../../../store/axiosClient';

const POPULAR_BANKS = [
  { id: 'MB', name: 'MB Bank (Ngân hàng Quân Đội)' },
  { id: 'VCB', name: 'Vietcombank' },
  { id: 'TCB', name: 'Techcombank' },
  { id: 'ACB', name: 'ACB (Á Châu)' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'VPB', name: 'VPBank' },
  { id: 'TPB', name: 'TPBank' },
  { id: 'ICB', name: 'VietinBank' },
];

const SettingsPage = () => {
  const { user, loginSuccess } = useAuthStore();
  const setPublicSettings = useSettingsStore((state) => state.setSettings);
  const { t } = useLanguageStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);

  // --- STATE 1: PROFILE ---
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // --- STATE 2: SYSTEM / STORE / PAYMENT CONFIG ---
  const [config, setConfig] = useState({
    ...DEFAULT_PUBLIC_SETTINGS,
    maintenanceMode: false,
    emailNotification: true,
    adminNotifyEmail: 'support@pdtkey.com',
    bankInfo: '',
    autoPaymentEnabled: false,
    webhookProvider: 'sepay',
    webhookSecret: '',
    systemStatus: {
      smtpConfigured: false,
      googleOAuthConfigured: false,
      aiServiceConfigured: false,
    },
  });

  // Load full admin config khi vào trang (để chuyển tab Store / Payment / System có sẵn dữ liệu)
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await axiosClient.get('/admin/settings');
        if (res && typeof res === 'object') {
          setConfig((prev) => ({ ...prev, ...res }));
        }
      } catch (error) {
        console.error('Lỗi tải config:', error);
      }
    };
    fetchConfig();
  }, []);

  // --- UPDATE PROFILE ---
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    if (profile.password && profile.password !== profile.confirmPassword) {
      return alert('Mật khẩu xác nhận không khớp!');
    }

    setLoading(true);
    try {
      await axiosClient.patch(`/admin/users/${user.id}`, {
        fullName: profile.fullName,
        password: profile.password || undefined,
      });

      loginSuccess({ ...user, fullName: profile.fullName });
      alert('Cập nhật thông tin thành công!');
      setProfile((prev) => ({ ...prev, password: '', confirmPassword: '' }));
    } catch (error) {
      alert('Lỗi: ' + (error.response?.data?.message || 'Không thể cập nhật.'));
    } finally {
      setLoading(false);
    }
  };

  // --- UPDATE SYSTEM / STORE / PAYMENT CONFIG ---
  const handleConfigUpdate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        maintenanceMode: config.maintenanceMode,
        emailNotification: config.emailNotification,
        bankInfo: config.bankInfo,
        storeName: config.storeName,
        hotline: config.hotline,
        supportEmail: config.supportEmail,
        address: config.address,
        facebookUrl: config.facebookUrl,
        youtubeUrl: config.youtubeUrl,
        instagramUrl: config.instagramUrl,
        bankId: config.bankId,
        bankName: config.bankName,
        bankAccountNo: config.bankAccountNo,
        bankAccountName: config.bankAccountName,
        adminNotifyEmail: config.adminNotifyEmail,
        autoPaymentEnabled: Boolean(config.autoPaymentEnabled),
        webhookProvider: config.webhookProvider || 'sepay',
        webhookSecret: config.webhookSecret || '',
      };
      const updated = await axiosClient.patch('/admin/settings', payload);
      if (updated && typeof updated === 'object') {
        setConfig((prev) => ({ ...prev, ...updated }));
        setPublicSettings(updated);
      }
      alert('Đã lưu cấu hình hệ thống!');
    } catch {
      alert('Lỗi lưu cấu hình.');
    } finally {
      setLoading(false);
    }
  };

  const handleBankSelect = (bankId) => {
    const found = POPULAR_BANKS.find((b) => b.id === bankId);
    setConfig((prev) => ({
      ...prev,
      bankId,
      bankName: found ? found.name : prev.bankName,
    }));
  };

  const previewQrUrl =
    config.bankId && config.bankAccountNo
      ? `https://img.vietqr.io/image/${config.bankId}-${config.bankAccountNo}-compact2.png?amount=100000&addInfo=${encodeURIComponent('PDTKEY TEST')}&accountName=${encodeURIComponent(config.bankAccountName || '')}`
      : '';

  const tabs = [
    { id: 'profile', label: t('adminTabProfile', 'Thông tin cá nhân'), icon: User },
    { id: 'store', label: t('adminTabStore', 'Thông tin cửa hàng'), icon: Store },
    { id: 'payment', label: t('adminTabPayment', 'Thanh toán & VietQR'), icon: CreditCard },
    { id: 'system', label: t('adminTabSystem', 'Hệ thống & Thông báo'), icon: Bell },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-20 animate-in fade-in duration-500">
      <h1 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
        <Shield className="text-vtv-green" /> {t('adminSettingsTitle', 'Cài đặt hệ thống')}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Sidebar Menu */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 h-fit space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-slate-800 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {React.createElement(tab.icon, { size: 18 })} {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="md:col-span-3">
          {/* --- TAB 1: PROFILE --- */}
          {activeTab === 'profile' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <h2 className="text-lg font-bold text-white mb-4">{t('adminAccountInfoTitle', 'Thông tin tài khoản')}</h2>
              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    {t('adminEmailImmutable', 'Email (Không thể thay đổi)')}
                  </label>
                  <input
                    type="text"
                    value={profile.email}
                    disabled
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-gray-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">{t('fullName', 'Họ và tên')}</label>
                  <input
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                  />
                </div>
                <div className="pt-4 border-t border-slate-800">
                  <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                    <Lock size={16} /> {t('adminChangePasswordHeading', 'Đổi mật khẩu')}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-400 mb-1">{t('newPassword', 'Mật khẩu mới')}</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={profile.password}
                          onChange={(e) => setProfile({ ...profile, password: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-3 pr-11 text-white focus:border-vtv-green outline-none"
                          placeholder="Nhập mật khẩu mới"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded transition cursor-pointer"
                          title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-400 mb-1">Xác nhận mật khẩu</label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={profile.confirmPassword}
                          onChange={(e) =>
                            setProfile({ ...profile, confirmPassword: e.target.value })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-3 pr-11 text-white focus:border-vtv-green outline-none"
                          placeholder="Nhập lại mật khẩu mới"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded transition cursor-pointer"
                          title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="pt-4 flex justify-end">
                  <button
                    disabled={loading}
                    className="bg-vtv-green text-black font-bold px-6 py-2.5 rounded-lg hover:bg-green-400 transition flex items-center gap-2 shadow-lg shadow-green-500/20 disabled:opacity-50"
                  >
                    <Save size={20} /> {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* --- TAB 2: STORE INFO --- */}
          {activeTab === 'store' && (
            <form
              onSubmit={handleConfigUpdate}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5"
            >
              <div>
                <h2 className="text-lg font-bold text-white">Thông tin cửa hàng & Liên hệ</h2>
                <p className="text-xs text-gray-400 mt-1">
                  Hiển thị trực tiếp ở Footer và trang Liên hệ (/contact).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Tên cửa hàng</label>
                  <input
                    type="text"
                    value={config.storeName || ''}
                    onChange={(e) => setConfig({ ...config, storeName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                    placeholder="PDTKey"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Hotline hỗ trợ</label>
                  <input
                    type="text"
                    value={config.hotline || ''}
                    onChange={(e) => setConfig({ ...config, hotline: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white font-mono focus:border-vtv-green outline-none"
                    placeholder="0788829507"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Email hỗ trợ</label>
                  <input
                    type="email"
                    value={config.supportEmail || ''}
                    onChange={(e) => setConfig({ ...config, supportEmail: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                    placeholder="support@pdtkey.com"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Địa chỉ</label>
                  <input
                    type="text"
                    value={config.address || ''}
                    onChange={(e) => setConfig({ ...config, address: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                    placeholder="TP. Hồ Chí Minh, Việt Nam"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-white">Liên kết mạng xã hội (Footer)</h3>
                <div className="grid grid-cols-1 gap-3">
                  <input
                    type="url"
                    value={config.facebookUrl || ''}
                    onChange={(e) => setConfig({ ...config, facebookUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-vtv-green outline-none"
                    placeholder="https://facebook.com/..."
                  />
                  <input
                    type="url"
                    value={config.youtubeUrl || ''}
                    onChange={(e) => setConfig({ ...config, youtubeUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-vtv-green outline-none"
                    placeholder="https://youtube.com/..."
                  />
                  <input
                    type="url"
                    value={config.instagramUrl || ''}
                    onChange={(e) => setConfig({ ...config, instagramUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-vtv-green outline-none"
                    placeholder="https://instagram.com/..."
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-vtv-green text-black font-bold px-6 py-2.5 rounded-lg hover:bg-green-400 transition flex items-center gap-2 disabled:opacity-50"
                >
                  <Save size={18} /> {loading ? 'Đang lưu...' : 'Lưu thông tin cửa hàng'}
                </button>
              </div>
            </form>
          )}

          {/* --- TAB 3: PAYMENT & VIETQR --- */}
          {activeTab === 'payment' && (
            <form
              onSubmit={handleConfigUpdate}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5"
            >
              <div>
                <h2 className="text-lg font-bold text-white">Cấu hình Thanh toán & VietQR</h2>
                <p className="text-xs text-gray-400 mt-1">
                  Đồng bộ trực tiếp với mã QR thanh toán ở trang Checkout và Trang xác nhận đơn hàng.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Ngân hàng (VietQR ID)</label>
                  <select
                    value={config.bankId || 'MB'}
                    onChange={(e) => handleBankSelect(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                  >
                    {POPULAR_BANKS.map((bank) => (
                      <option key={bank.id} value={bank.id}>
                        {bank.id} - {bank.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Tên hiển thị ngân hàng</label>
                  <input
                    type="text"
                    value={config.bankName || ''}
                    onChange={(e) => setConfig({ ...config, bankName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Số tài khoản nhận tiền</label>
                  <input
                    type="text"
                    value={config.bankAccountNo || ''}
                    onChange={(e) => setConfig({ ...config, bankAccountNo: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white font-mono focus:border-vtv-green outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Tên chủ tài khoản</label>
                  <input
                    type="text"
                    value={config.bankAccountName || ''}
                    onChange={(e) => setConfig({ ...config, bankAccountName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white uppercase focus:border-vtv-green outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Ghi chú chuyển khoản bổ sung
                </label>
                <textarea
                  rows="2"
                  value={config.bankInfo || ''}
                  onChange={(e) => setConfig({ ...config, bankInfo: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                  placeholder="Ví dụ: Ghi đúng mã đơn hàng trong nội dung chuyển khoản"
                ></textarea>
              </div>

              {previewQrUrl && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={previewQrUrl}
                    alt="VietQR Preview"
                    className="w-32 h-32 rounded-lg bg-white p-1 object-contain"
                  />
                  <div className="text-xs text-gray-400 space-y-1">
                    <div className="text-white font-bold text-sm">Xem trước mã VietQR</div>
                    <div>Ngân hàng: {config.bankName} ({config.bankId})</div>
                    <div>Số TK: <span className="font-mono text-vtv-green">{config.bankAccountNo}</span></div>
                    <div>Chủ TK: <span className="text-white">{config.bankAccountName}</span></div>
                  </div>
                </div>
              )}

              {/* --- WEBHOOK THANH TOÁN TỰ ĐỘNG (SePay / Casso / VietQR Pro) --- */}
              <div className="pt-5 border-t border-slate-800 space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="pr-4">
                    <div className="text-white font-bold flex items-center gap-2">
                      <Webhook size={18} className="text-vtv-green" />
                      Tự động đối soát & trả key qua Webhook
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Khi nhận được biến động số dư khớp mã đơn hàng, đơn tự động chuyển{' '}
                      <span className="text-amber-400 font-mono">PENDING</span> &rarr;{' '}
                      <span className="text-emerald-400 font-mono">COMPLETED</span> và mở khóa key ngay lập tức.
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(config.autoPaymentEnabled)}
                      onChange={(e) =>
                        setConfig({ ...config, autoPaymentEnabled: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-vtv-green"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Nhà cung cấp Webhook
                    </label>
                    <select
                      value={config.webhookProvider || 'sepay'}
                      onChange={(e) =>
                        setConfig({ ...config, webhookProvider: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-vtv-green outline-none"
                    >
                      <option value="sepay">SePay (Authorization: Apikey)</option>
                      <option value="casso">Casso (Header: secure-token)</option>
                      <option value="custom">VietQR Pro / Custom (x-webhook-secret)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Webhook Endpoint URL
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={`${window.location.origin}/webhooks/payment`}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-gray-300 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            `${window.location.origin}/webhooks/payment`,
                          );
                          setCopiedWebhook(true);
                          setTimeout(() => setCopiedWebhook(false), 2000);
                        }}
                        className="p-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition shrink-0"
                        title="Sao chép Webhook URL"
                      >
                        <Copy size={16} className={copiedWebhook ? 'text-vtv-green' : ''} />
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm text-gray-400">
                      Webhook Secret / API Key
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const bytes = new Uint8Array(24);
                        window.crypto.getRandomValues(bytes);
                        const token = Array.from(bytes, (b) =>
                          b.toString(16).padStart(2, '0'),
                        ).join('');
                        setConfig({ ...config, webhookSecret: `pdtk_${token}` });
                        setShowWebhookSecret(true);
                      }}
                      className="text-xs text-vtv-green hover:underline flex items-center gap-1"
                    >
                      <RefreshCw size={12} /> Tạo Secret ngẫu nhiên
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showWebhookSecret ? 'text' : 'password'}
                      value={config.webhookSecret || ''}
                      onChange={(e) =>
                        setConfig({ ...config, webhookSecret: e.target.value })
                      }
                      placeholder="Nhập Webhook Secret từ SePay / Casso..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-3 pr-11 text-white font-mono text-sm focus:border-vtv-green outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWebhookSecret((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                      title={showWebhookSecret ? 'Ẩn Secret' : 'Hiện Secret'}
                    >
                      {showWebhookSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-vtv-green text-black font-bold px-6 py-2.5 rounded-lg hover:bg-green-400 transition flex items-center gap-2 disabled:opacity-50"
                >
                  <Save size={18} /> {loading ? 'Đang lưu...' : 'Lưu cấu hình thanh toán'}
                </button>
              </div>
            </form>
          )}

          {/* --- TAB 4: SYSTEM & NOTIFICATIONS --- */}
          {activeTab === 'system' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
              <h2 className="text-lg font-bold text-white">Hệ thống & Thông báo</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-950 rounded-lg border border-slate-800">
                  <div>
                    <div className="text-white font-bold">Chế độ bảo trì</div>
                    <div className="text-xs text-gray-500">
                      Tạm ngưng website để nâng cấp (Chỉ Admin truy cập được)
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(config.maintenanceMode)}
                      onChange={(e) =>
                        setConfig({ ...config, maintenanceMode: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-vtv-green"></div>
                  </label>
                </div>

                <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-white font-bold">Thông báo qua Email</div>
                      <div className="text-xs text-gray-500">
                        Gửi email cho Admin khi có đơn hàng mới
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(config.emailNotification)}
                        onChange={(e) =>
                          setConfig({ ...config, emailNotification: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-vtv-green"></div>
                    </label>
                  </div>

                  {config.emailNotification && (
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">
                        Email nhận thông báo đơn hàng
                      </label>
                      <input
                        type="email"
                        value={config.adminNotifyEmail || ''}
                        onChange={(e) =>
                          setConfig({ ...config, adminNotifyEmail: e.target.value })
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:border-vtv-green outline-none"
                        placeholder="support@pdtkey.com"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Trạng thái tích hợp (Read-only từ ENV) */}
              <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Trạng thái tích hợp hệ thống (.env)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="flex items-center gap-2 p-2.5 rounded bg-slate-900 border border-slate-800">
                    {config.systemStatus?.smtpConfigured ? (
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                    )}
                    <span className="text-gray-300">
                      SMTP Mail: {config.systemStatus?.smtpConfigured ? 'Đã cấu hình' : 'Console Log'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded bg-slate-900 border border-slate-800">
                    {config.systemStatus?.googleOAuthConfigured ? (
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                    )}
                    <span className="text-gray-300">
                      Google OAuth: {config.systemStatus?.googleOAuthConfigured ? 'Đã cấu hình' : 'Chưa bật'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded bg-slate-900 border border-slate-800">
                    <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                    <span className="text-gray-300">AI Fairy: Đang kết nối</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleConfigUpdate}
                  disabled={loading}
                  className="bg-vtv-green text-black font-bold px-6 py-2.5 rounded-lg hover:bg-green-400 transition flex items-center gap-2 disabled:opacity-50"
                >
                  <Save size={18} /> {loading ? 'Đang lưu...' : 'Lưu cấu hình'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
