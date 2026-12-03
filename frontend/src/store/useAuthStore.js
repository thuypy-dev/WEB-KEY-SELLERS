import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axiosClient from './axiosClient';

if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('vtv-auth-storage');
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      // Hàm đăng nhập thành công (token được lưu an toàn trong httpOnly cookie)
      loginSuccess: (userData) =>
        set({
          user: userData,
          isAuthenticated: true,
        }),

      // Hàm đăng xuất
      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
        }),

      checkAuth: async () => {
        try {
          // Nếu backend là @Controller('users'), endpoint là /users/me
          const res = await axiosClient.get('/users/me');

          set({
            user: res,
            isAuthenticated: true,
          });
          return res;
        } catch (error) {
          console.error("Lỗi xác thực lại:", error);
          if (error?.response?.status === 401) {
            set({ user: null, isAuthenticated: false });
          }
        }
      },

    }),
    {
      name: 'pdt-auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);

export default useAuthStore;