import { create } from 'zustand';
import axiosClient from './axiosClient';

export const DEFAULT_PUBLIC_SETTINGS = {
  maintenanceMode: false,
  bankInfo: '',
  storeName: 'PDTKey',
  hotline: '0788829507',
  supportEmail: 'support@pdtkey.com',
  address: 'Tòa nhà PDT, TP. Hồ Chí Minh, Việt Nam',
  facebookUrl: '',
  youtubeUrl: '',
  instagramUrl: '',
  bankId: import.meta.env.VITE_BANK_ID || 'MB',
  bankName: import.meta.env.VITE_BANK_NAME || 'MB Bank (Ngân hàng Quân Đội)',
  bankAccountNo: import.meta.env.VITE_BANK_ACCOUNT_NO || '0788829507',
  bankAccountName: import.meta.env.VITE_BANK_ACCOUNT_NAME || 'PHAN DUC THUY',
};

const useSettingsStore = create((set, get) => ({
  settings: DEFAULT_PUBLIC_SETTINGS,
  loaded: false,

  fetchPublicSettings: async () => {
    if (get().loaded) return;
    try {
      const res = await axiosClient.get('/settings/public');
      if (res && typeof res === 'object') {
        set({
          settings: { ...DEFAULT_PUBLIC_SETTINGS, ...res },
          loaded: true,
        });
      }
    } catch {
      set({ loaded: true });
    }
  },

  setSettings: (next) =>
    set((state) => ({
      settings: { ...state.settings, ...next },
      loaded: true,
    })),
}));

export default useSettingsStore;
