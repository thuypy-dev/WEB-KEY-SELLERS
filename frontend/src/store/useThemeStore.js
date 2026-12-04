import { create } from 'zustand';

const getInitialTheme = () => {
  try {
    const legacyTheme = localStorage.getItem('vtv_theme');
    if (legacyTheme && !localStorage.getItem('pdt_theme')) {
      localStorage.setItem('pdt_theme', legacyTheme);
    }
    localStorage.removeItem('vtv_theme');
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
  const saved = localStorage.getItem('pdt_theme');
  if (saved === 'dark' || saved === 'light') return saved;
  // Mặc định dark mode theo phong cách của platform
  return 'dark';
};

const applyThemeToDOM = (theme) => {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

// Khởi chạy ngay khi load module
applyThemeToDOM(getInitialTheme());

const useThemeStore = create((set, get) => ({
  theme: getInitialTheme(),
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('pdt_theme', nextTheme);
    applyThemeToDOM(nextTheme);
    set({ theme: nextTheme });
  },
  setTheme: (theme) => {
    localStorage.setItem('pdt_theme', theme);
    applyThemeToDOM(theme);
    set({ theme });
  },
}));

export default useThemeStore;
