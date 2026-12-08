# MotoVN — Hệ thống Bán xe máy Chính hãng & Trả góp Trực tuyến (`v2_auto`)

Nền tảng thương mại điện tử bán xe máy kết hợp kiến trúc **White-label** (cho phép đổi tên thương hiệu, màu chủ đạo, tiêu đề Hero, hotline và nhãn nút hành động trực tiếp từ trang Admin mà không cần sửa code).

---

## 1. Cấu trúc Dự án
- `public/` — Giao diện Frontend (HTML5 + Tailwind CSS + Vanilla JS ES6+ Modules):
  - `index.html`: Trang chủ Showroom, tìm kiếm autocomplete, bộ lọc đa chiều, chi tiết xe + ước tính trả góp 10%–50%, giỏ hàng khách vãng lai/đã đăng nhập, thanh toán & xem biên lai Email.
  - `admin.html`: Cổng Quản trị Admin (Dashboard, CRUD Hãng/Dòng/Mẫu xe/Ảnh/Kho xe cụ thể/Cửa hàng, Duyệt cọc & đối soát thanh toán, Tạo/Ký/Tất toán hợp đồng trả góp, Cấu hình White-label).
- `backend/` — RESTful JSON API (Node.js + Express + Sequelize + Nodemailer).
- `database.sql` — File dump MySQL/MariaDB đầy đủ bảng, dữ liệu mẫu, trigger và stored procedure (tương thích 100% phpMyAdmin).
- `docs/report/BaoCao_DATN_MotoVN_HUST.docx` — Báo cáo Đồ án Tốt nghiệp chuẩn quy cách ĐHBKHN (kèm nguồn Markdown `docs/report/report_datn.md` và bộ sơ đồ UML/ảnh giao diện tại `docs/report/images/`).
- `HANDOFF.md` — Nhật ký triển khai 12 tính năng & checklist chuẩn bị Deploy / kiểm thử sau Deploy.
- `HUONG_DAN_CAI_DAT.md` — Tài liệu hướng dẫn cài đặt chi tiết cho máy mới từ con số 0.
- `.cursorrules` & `PROJECT_SKILL.md` — Bộ quy tắc kiến trúc và sinh code đồng bộ cho AI coding tools.

---

## 2. Hướng dẫn Cài đặt Nhanh trên Máy Mới (5 Bước)

> Nếu bạn cài đặt trên máy mới lần đầu và cần hướng dẫn cầm tay chỉ việc chi tiết kèm xử lý lỗi, hãy đọc file **[HUONG_DAN_CAI_DAT.md](HUONG_DAN_CAI_DAT.md)**.

1. **Cài đặt môi trường:** Cài **Node.js LTS (18+)** và **XAMPP** (Apache + MySQL/MariaDB).
2. **Import CSDL vào phpMyAdmin:**
   - Bật **Apache** và **MySQL** trong XAMPP Control Panel (ghi nhớ cổng MySQL đang chạy: thường là `3306` hoặc `3307`).
   - Mở `http://localhost/phpmyadmin/` → vào tab **Import** → chọn file `database.sql` (hoặc `V2_xemay.sql`) → bấm **Import** để tạo database `v2_xe_may_`.
3. **Cài đặt dependencies Backend:**
   ```cmd
   cd backend
   npm install
   ```
   *(Nếu dùng PowerShell bị chặn `npm.ps1`, hãy chạy `npm.cmd install`).*
4. **Kiểm tra file `backend/.env`:**
   - Đảm bảo `DB_PORT` khớp cổng MySQL trên XAMPP (`3306` hoặc `3307`), `DB_NAME=v2_xe_may_`, `DB_USER=root`, `DB_PASSWORD=` (rỗng nếu dùng XAMPP mặc định), và `JWT_SECRET` dài ≥ 32 ký tự.
5. **Khởi chạy Website:**
   ```cmd
   cd backend
   node server.js
   ```
   *(Hoặc click đúp **`start-local.bat`** nếu XAMPP chạy cổng `3307` tại `C:\xampp`).*

### Đường dẫn Truy cập
- **Trang khách hàng:** `http://localhost:3002/`
- **Trang quản trị Admin:** `http://localhost:3002/admin.html`
- **phpMyAdmin:** `http://localhost/phpmyadmin/`

---

## 3. Tài khoản Mẫu
| Vai trò | Email | Mật khẩu |
|---|---|---|
| **Admin (Hà Nội)** | `admin@gmail.com` | `Admin@12345` |
| **Admin (TP.HCM)** | `admin.test@gmail.com` | `Admin@12345` |
| **Nhân viên (Chi nhánh 1)** | `nhanvien@gmail.com` | `NhanVien@12345` |
| **Khách hàng** | `khach@gmail.com` | `Khach@12345` |

---

## 4. Cấu hình Gửi Email Thông báo
- **Mặc định trên Local:** Hệ thống chạy chế độ kép (gửi qua Ethereal SMTP sandbox và lưu bản HTML vào `backend/mailoutput/`), hiển thị nút **"Mở xem Email ↗"** ngay sau khi đặt xe hoặc trong mục *Thông báo & Email*.
- **Gửi về Gmail thật:** Mở `backend/.env`, điền `SMTP_USER=<gmail_cua_ban>` và `SMTP_PASS=<app_password_16_ky_tu>`, rồi khởi động lại server (`node server.js`).

---

## 5. Đổi Thương hiệu khi Sang nhượng (White-label)
Đăng nhập trang **Admin** (`http://localhost:3002/admin.html`) → chọn **🎨 Thương hiệu White-label** → thay đổi Tên thương hiệu, Logo text, Màu chủ đạo, Hotline, Email, Địa chỉ, Tiêu đề Hero và nhãn các nút hành động rồi nhấn **Lưu**. Trang chủ sẽ tự động cập nhật ngay lập tức.

---

## 6. Kiểm thử Hệ thống
Trong thư mục `backend/`, có thể chạy nhanh các lệnh kiểm tra sau:
- Kiểm tra toàn vẹn CSDL: `node scripts/checkDatabaseIntegrity.js`
- Kiểm thử tích hợp API đầu-cuối (E2E): `node scripts/verifyEndToEnd.js` (yêu cầu server `node server.js` đang chạy)
