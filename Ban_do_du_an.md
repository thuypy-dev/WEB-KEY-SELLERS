# 🗺️ Bản Đồ Dự Án — WEB-KEY-SELLERS (PDTKEY Store)

> Tài liệu tổng hợp cấu trúc thư mục, kiến trúc hệ thống, các module chính và luồng hoạt động cốt lõi của dự án bán Key / Tài khoản phần mềm bản quyền **WEB-KEY-SELLERS**.

---

## 1. Kiến Trúc Tổng Quan

Hệ thống được thiết kế theo mô hình **Microservices / Multi-container** gồm 3 tầng ứng dụng chính kết hợp với **MySQL**, **Redis Stack** và **ChromaDB**:

```mermaid
flowchart LR
    User(["Người dùng / Admin"]) --> FE["Frontend (React + Vite + Nginx)<br/>Port 3003 / 5173"]
    FE -->|REST API / JWT| BE["Backend (NestJS + Prisma)<br/>Port 611"]
    BE -->|ORM| DB[("MySQL 8.0<br/>vtv_key_sellers")]
    BE -->|HTTP /api/v1/ask| AI["AI_SYSTEM (FastAPI + Gemini)<br/>Port 8000"]
    AI -->|Read Products| DB
    AI -->|Semantic Cache| Redis[("Redis Stack<br/>Port 6379")]
    AI -->|Vector Search / RAG| Chroma[("ChromaDB<br/>AI_SYSTEM/chroma_db_data")]
    BE -->|Upload Ảnh| Cloud["Cloudinary"]
    BE -->|Gửi Mail / OTP / Key| SMTP["SMTP Mailer"]
```

---

## 2. Cấu Trúc Thư Mục Cấp Cao

```text
WEB-KEY-SELLERS/
├── src/                  # Backend NestJS (API Storefront, Admin, Auth, Prisma, Mail)
├── frontend/             # Frontend React + Vite + Tailwind CSS (Khách hàng & Admin)
├── AI_SYSTEM/            # Dịch vụ Chatbot AI tư vấn sản phẩm (Python FastAPI + RAG)
├── prisma/               # Schema CSDL Prisma & lịch sử Migrations
├── test/                 # E2E tests (Jest + Supertest)
├── graphify-out/         # Knowledge Graph của codebase (Graphify)
├── docker-compose.yml    # Orchestration chính (MySQL, Redis, Backend, Frontend)
├── docker-compose.ai.yml # Orchestration riêng cho AI_SYSTEM
├── Dockerfile            # Build image Backend NestJS
├── deploy-nuc.sh         # Script triển khai lên server NUC
└── README.md             # Tài liệu giới thiệu & hướng dẫn cài đặt
```

---

## 3. Bản Đồ Backend (`src/`)

Entry point: [main.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/main.ts) | Root module: [app.module.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/app.module.ts)

### 3.1. Auth Module (`src/auth/`)
Quản lý xác thực, phân quyền và phiên đăng nhập (JWT Access + Refresh Token, Google OAuth, quên mật khẩu, dọn dẹp token):
- **Controller & Service**: `src/auth/auth/` (`auth.controller.ts`, `auth.service.ts`)
- **Guards & Strategies**: `src/auth/guards/` (`jwt-auth.guard.ts`), `src/auth/strategies/`
- **DTOs & Decorators**: `src/auth/dto/` (`login`, `signup`, `google-login`, `change-password`, `forgot-password`, `reset-password`), `src/auth/decorators/`
- **Guards chung**: `src/common/guards/` (bao gồm `MaintenanceGuard` kiểm tra chế độ bảo trì)

### 3.2. Storefront Module (`src/storefront/`) — Phía Khách Hàng
| Chức năng | Controller (`src/storefront/controller/`) | Service (`src/storefront/services/`) |
| :--- | :--- | :--- |
| **Sản phẩm & Danh mục** | `products/` | `products/` |
| **Tìm kiếm** | `search/` | `search/` |
| **Đặt hàng & Lịch sử đơn** | `orders/` | `orders/` ([orders.service.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/storefront/services/orders/orders.service.ts)) |
| **Đánh giá (Reviews)** | `reviews/` | `reviews/` |
| **Tương tác / Tracking** | `interactions/` | `interactions/` |
| **Hồ sơ người dùng** | `user/` | `user/` |

### 3.3. Admin Module (`src/admin/`) — Trang Quản Trị
Yêu cầu xác thực `JwtAuthGuard` + `RoleGuard` (`@Roles(Role.ADMIN, Role.STAFF)`):
| Chức năng | Controller (`src/admin/controller/`) | Service (`src/admin/services/`) |
| :--- | :--- | :--- |
| **Tổng quan (Dashboard)** | `admin-dashboard/` | `admin-dashboard/` |
| **Quản lý Danh mục** | `admin-category/` | `admin-category/` |
| **Quản lý Sản phẩm** | `admin-product/` ([admin-product.controller.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/admin/controller/admin-product/admin-product.controller.ts)) | `admin-product/` ([admin-product.service.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/admin/services/admin-product/admin-product.service.ts)) |
| **Biến thể / Gói dịch vụ** | `admin-product-variants/` | `admin-product-variants/` |
| **Kho Key (StockItem)** | `admin-stockitem/` | `admin-stockitem/` |
| **Quản lý Đơn hàng** | `admin-orders/` | `admin-orders/` |
| **Quản lý Người dùng / Staff** | `admin-user/` | `admin-user/` |
| **Quản lý Đánh giá** | `admin-reviews/` | `admin-reviews/` |
| **Cài đặt hệ thống** | `admin-settings/` | `admin-settings/` |
| **Tìm kiếm Admin** | `admin-search/` | `admin-search/` |
| **Tích hợp AI Chat** | `chat/` | `chat/` |
| **Upload ảnh & Mã hóa** | — | `cloudinary/` ([cloudinary.service.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/admin/services/cloudinary/cloudinary.service.ts)) & `src/admin/utils/encryption/` |

### 3.4. Hạ tầng & Tiện ích Backend
- **Database**: [prisma.service.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/prisma/prisma.service.ts) & [schema.prisma](file:///f:/GitHub/WEB-KEY-SELLERS/prisma/schema.prisma)
- **Gửi Email**: `src/mail/` (xác thực, gửi key khi duyệt đơn, reset mật khẩu)
- **Seed & Scripts**: `src/scripts/` & `src/scripts/seed-data/`

---

## 4. Bản Đồ Frontend (`frontend/src/`)

Entry point: [App.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/App.jsx) | Cấu hình HTTP: [axiosClient.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/axiosClient.js)

### 4.1. State Management (`frontend/src/store/`)
- [axiosClient.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/axiosClient.js): Axios instance, tự động gắn Bearer token, tự động refresh token khi 401, điều hướng `/maintenance` khi 503, và xử lý `FormData` boundary.
- [useAuthStore.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/useAuthStore.js): Lưu trạng thái đăng nhập & JWT.
- [useCartStore.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/useCartStore.js): Quản lý giỏ hàng.
- [useLanguageStore.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/useLanguageStore.js) & [translations.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/translations.js): Đa ngôn ngữ (Việt / Anh).
- [useThemeStore.js](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/store/useThemeStore.js): Giao diện Sáng / Tối.

### 4.2. Trang Khách Hàng (`frontend/src/pages/`)
| Nhóm trang | File |
| :--- | :--- |
| **Trang chủ & Danh mục** | [Home.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/Home.jsx), [CategoryPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/CategoryPage.jsx), [SearchResultsPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/SearchResultsPage.jsx), [ProductDetail.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/ProductDetail.jsx) |
| **Giỏ hàng & Thanh toán** | [CartPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/CartPage.jsx), [CheckoutPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/CheckoutPage.jsx), [SuccessPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/SuccessPage.jsx) |
| **Tài khoản & Đơn hàng** | [LoginPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/LoginPage.jsx), [ProfilePage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/ProfilePage.jsx), [OrderHistoryPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/OrderHistoryPage.jsx) |
| **Thông tin & Hệ thống** | [AboutPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/AboutPage.jsx), [ContactPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/ContactPage.jsx), [FAQPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/FAQPage.jsx), [PolicyPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/PolicyPage.jsx), [MaintenancePage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/MaintenancePage.jsx), [NotFoundPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/NotFoundPage.jsx) |

### 4.3. Components Dùng Chung (`frontend/src/components/`)
- Layout & Điều hướng: `Header.jsx`, `Footer.jsx`, `Banner.jsx`, `ScrollToTop.jsx`, `LanguageSwitcher.jsx`, `SessionManager.jsx`
- Hiển thị sản phẩm: `HotTrend.jsx`, `ProductCard.jsx`
- Chatbot AI: `frontend/src/components/ChatBot/` (chứa `ChatWidget`)

### 4.4. Trang Quản Trị (`frontend/src/admin/`)
- **Layout & Components**: `frontend/src/admin/layouts/AdminLayout.jsx`, `frontend/src/admin/components/`
- **Pages (`frontend/src/admin/pages/`)**:
  - [DashboardPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/DashboardPage.jsx)
  - `products/`: [ProductListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/products/ProductListPage.jsx), [ProductFormPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/products/ProductFormPage.jsx)
  - `categories/`: [CategoryListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/categories/CategoryListPage.jsx), [CategoryFormPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/categories/CategoryFormPage.jsx)
  - `stock/`: [StockListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/stock/StockListPage.jsx)
  - `orders/`: [OrderListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/orders/OrderListPage.jsx)
  - `users/`: [UserListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/users/UserListPage.jsx), [StaffListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/users/StaffListPage.jsx)
  - `reviews/`: [ReviewListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/reviews/ReviewListPage.jsx)
  - `settings/`: [SettingsPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/settings/SettingsPage.jsx)

---

## 5. Bản Đồ Hệ Thống AI (`AI_SYSTEM/src/`)

Entry point: [main.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/main.py)

- **`database/`**: Kết nối MySQL & ORM models ánh xạ các bảng `Product`, `ProductVariant`, `Keywords`, `Order`, v.v.
- **`schemas/`**: `chat_schema.py` (`ChatRequest`, `ChatResponse`).
- **`services/`**:
  - [chat_orchestrator.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/services/chat_orchestrator.py): Điều phối luồng hỏi đáp AI.
  - [intent_service.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/services/intent_service.py): Phân loại ý định người dùng.
  - [rag_service.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/services/rag_service.py): Truy xuất ngữ cảnh sản phẩm từ ChromaDB.
  - [product_service.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/services/product_service.py): Lấy thông tin & giá sản phẩm thực tế từ DB.
  - [embedding_cache.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/services/embedding_cache.py): Cache vector / câu trả lời qua Redis Stack.
  - [recommendation_job.py](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/src/services/recommendation_job.py): Tác vụ gợi ý sản phẩm.

---

## 6. Mô Hình Dữ Liệu & Luồng Nghiệp Vụ Chính

### 6.1. Mô hình Sản phẩm 3 tầng (`prisma/schema.prisma`)
1. **Product** (Sản phẩm gốc, thuộc 1 `Category`, có nhiều `keywords` và `aiMetadata`)
2. **ProductVariant** (Các gói dịch vụ / thời hạn, VD: *Thẻ 1 Năm*, *Gói Gia Đình*, kèm `price` & `orginalPrice`)
3. **StockItem** (Kho key/tài khoản đã mã hóa `credential`, có trạng thái `AVAILABLE` → `LOCKED` → `SOLD` / `ERROR`)

### 6.2. Luồng Đặt Hàng & Thanh Toán VietQR
1. Khách chọn gói (`ProductVariant`) vào giỏ (`useCartStore`) → sang [CheckoutPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/CheckoutPage.jsx).
2. Gửi `POST /orders` → [orders.service.ts](file:///f:/GitHub/WEB-KEY-SELLERS/src/storefront/services/orders/orders.service.ts) tạo đơn `PENDING` với mã `#ORD-xxxxxx` và giữ chỗ / trừ tồn kho `StockItem`.
3. Frontend điều hướng sang [SuccessPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/pages/SuccessPage.jsx) (truyền `orderCode` sạch không dính `#` và `total`), hiển thị mã QR **VietQR (MB Bank - `0788829507` - `PHAN DUC THUY`)** cùng nội dung `PDTKEY ORD-xxxxxx`.
4. Admin kiểm tra chuyển khoản tại [OrderListPage.jsx](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/src/admin/pages/orders/OrderListPage.jsx) và duyệt đơn → hệ thống giải mã `StockItem` và gửi key cho khách hàng.

---

## 7. Cấu Hình Triển Khai (Docker & Scripts)

| Thành phần | Container Name | Port | File cấu hình |
| :--- | :--- | :--- | :--- |
| **MySQL 8.0** | `key_mysql` | `3306` | [docker-compose.yml](file:///f:/GitHub/WEB-KEY-SELLERS/docker-compose.yml) |
| **Redis Stack** | `key_redis` | `6379`, `8001` | [docker-compose.yml](file:///f:/GitHub/WEB-KEY-SELLERS/docker-compose.yml) |
| **Backend NestJS** | `key_backend` | `611` | [Dockerfile](file:///f:/GitHub/WEB-KEY-SELLERS/Dockerfile), [docker-entrypoint.sh](file:///f:/GitHub/WEB-KEY-SELLERS/docker-entrypoint.sh) |
| **Frontend React** | `key_frontend` | `3003` (→ `80`) | [frontend/Dockerfile](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/Dockerfile), [frontend/nginx.conf](file:///f:/GitHub/WEB-KEY-SELLERS/frontend/nginx.conf) |
| **AI System** | `key_ai` | `8000` | [docker-compose.ai.yml](file:///f:/GitHub/WEB-KEY-SELLERS/docker-compose.ai.yml), [AI_SYSTEM/Dockerfile](file:///f:/GitHub/WEB-KEY-SELLERS/AI_SYSTEM/Dockerfile) |
