import axios from 'axios';
import useAuthStore from '../store/useAuthStore';

// Cấu hình Base URL chung:
// - Ở Production (Docker/Nginx): Dùng relative path ('') để Nginx tự reverse-proxy đến backend, chạy được trên mọi máy/mọi IP mà không cần build lại.
// - Ở Development: Mặc định gọi cổng NestJS dev 'http://localhost:0611'.
const isProd = import.meta.env.PROD;
const baseURL = import.meta.env.VITE_API_URL !== undefined && import.meta.env.VITE_API_URL !== ''
  ? import.meta.env.VITE_API_URL
  : (isProd ? '' : 'http://localhost:0611');

const axiosClient = axios.create({
  baseURL: baseURL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Request Interceptor (Cookie httpOnly được trình duyệt tự động gửi kèm qua withCredentials)
axiosClient.interceptors.request.use(
  (config) => {
    // Khi gửi FormData, xóa Content-Type để Axios và browser tự động thiết lập multipart/form-data kèm boundary chuẩn
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response Interceptor (SỬA ĐỔI)
axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;

    // --- 1. QUAN TRỌNG: NẾU LỖI TỪ API LOGIN THÌ BỎ QUA REFRESH ---
    // Nếu API đang gọi là /auth/login mà bị 401 (Sai pass),
    // ta trả lỗi về ngay lập tức để LoginPage hiển thị thông báo.
    if (
      error.response?.status === 401 &&
      originalRequest.url.includes('/auth/login')
    ) {
      return Promise.reject(error);
    }

    // --- LOG LỖI SERVER (500) ĐỂ DỄ DEBUG ---
    if (error.response?.status === 500) {
      console.error(
        `🔥 Lỗi Server (500) tại ${originalRequest.url}:`,
        error.response.data,
      );
    }

    // --- 2. XỬ LÝ LỖI 503 (BẢO TRÌ) ---
    if (error.response && error.response.status === 503) {
      if (window.location.pathname !== '/maintenance') {
        window.location.href = '/maintenance';
      }
      // Trả về promise treo để UI không hiện lỗi đỏ
      return new Promise(() => {});
    }

    // --- 3. XỬ LÝ REFRESH TOKEN (CHO CÁC API KHÁC) ---
    // Chỉ chạy khi lỗi 401 VÀ KHÔNG PHẢI là API Login
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        console.log('⚠️ Token hết hạn! Đang gọi Refresh Token...');

        // Dùng axios gốc để tránh vòng lặp interceptor; cookie httpOnly mới sẽ tự được cập nhật
        await axios.post(
          `${baseURL}/auth/refresh`,
          {},
          {
            withCredentials: true,
          },
        );

        // Gọi lại request cũ với cookie accessToken mới
        return axiosClient(originalRequest);
      } catch (refreshError) {
        console.error('Phiên đăng nhập hết hạn hẳn:', refreshError);
        useAuthStore.getState().logout();

        // Chỉ redirect về login nếu đang không ở trang login
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default axiosClient;
