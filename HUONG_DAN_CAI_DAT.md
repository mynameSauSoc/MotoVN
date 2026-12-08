# Hướng dẫn Cài đặt & Chạy Website MotoVN trên Máy Mới (Từ A–Z)

Tài liệu này hướng dẫn từng bước để bạn cài đặt và chạy thành công toàn bộ hệ thống **MotoVN** (Frontend + Backend + MySQL/phpMyAdmin) trên một máy tính Windows mới tinh.

---

## Phần 1. Chuẩn bị Phần mềm Bắt buộc

Trước khi chạy dự án, hãy cài đặt 2 phần mềm miễn phí sau:

1. **Node.js (khuyên dùng bản LTS 18+ hoặc 20+)**
   - Tải tại: https://nodejs.org/
   - Cài đặt như phần mềm thông thường (`Next` → `Install`).
   - Kiểm tra cài đặt thành công: mở **Command Prompt (CMD)** và gõ:
     ```cmd
     node -v
     npm -v
     ```
     Nếu hiện số phiên bản (ví dụ `v20.x.x`) là đạt.

2. **XAMPP (chứa MySQL/MariaDB và phpMyAdmin)**
   - Tải tại: https://www.apachefriends.org/
   - Cài vào đường dẫn mặc định `C:\xampp`.

---

## Phần 2. Bật XAMPP & Import Cơ sở dữ liệu vào phpMyAdmin

1. Mở **XAMPP Control Panel**.
2. Nhấn **Start** ở dòng **Apache** và dòng **MySQL**.
3. **Quan trọng — Ghi nhớ số cổng (Port) của MySQL:**
   - Nhìn cột **Port(s)** ở dòng **MySQL** trên XAMPP Control Panel.
   - Mặc định máy mới thường là **`3306`** (một số máy đổi sang **`3307`**). Bạn hãy nhớ đúng số cổng này để điền ở Phần 4.
4. Mở trình duyệt và truy cập **phpMyAdmin**:
   - Địa chỉ: `http://localhost/phpmyadmin/`
5. **Import file database mẫu:**
   - Nhấn tab **Import (Nhập)** ở thanh trên cùng (hoặc chọn **New** tạo database tên `v2_xe_may_` với collation `utf8mb4_unicode_ci` rồi vào database đó chọn **Import**).
   - Nhấn **Choose File (Chọn tệp)** → trỏ tới file **`database.sql`** (hoặc `V2_xemay.sql`) nằm ngay trong thư mục gốc dự án `v2_auto/`.
   - Cuộn xuống dưới cùng nhấn **Import (Thực hiện)**.
   - Chờ vài giây đến khi hiện thông báo màu xanh *"Import has been successfully finished"*.
   - Kiểm tra cột bên trái thấy xuất hiện database **`v2_xe_may_`** với 21 bảng (`cai_dat`, `xe_may`, `xe_cu_the`, `don_hang`, `dat_coc`, `thanh_toan`,...) là thành công!

> **Lưu ý nếu import báo lỗi `#1227 Access denied` hoặc `DEFINER`:**
> Nếu tài khoản MySQL của bạn không phải `root@localhost` hoặc dùng port khác, mở `database.sql` bằng VS Code / Notepad++, bấm `Ctrl+H` tìm và xóa cụm `DEFINER=\`root\`@\`localhost\`` (thay bằng rỗng), lưu lại rồi Import lại.

---

## Phần 3. Cài đặt Thư viện Backend (`node_modules`)

Khi copy hoặc tải code dự án về máy bạn (ví dụ lưu tại `D:\v2_auto` hoặc `C:\Users\TenBan\Downloads\v2_auto`), hãy mở **CMD** (khuyên dùng **Command Prompt** để tránh lỗi chặn script của PowerShell):

```cmd
cd /d "ĐƯỜNG_DẪN_TỚI_THƯ_MỤC_DỰ_ÁN\backend"
npm install
```

*(Ví dụ: `cd /d "C:\Users\Admin\Downloads\v2_auto\backend"` rồi gõ `npm install`)*.

> **Mẹo:** Nếu bạn mở bằng **PowerShell** và gặp lỗi *"npm.ps1 cannot be loaded because running scripts is disabled"*, hãy gõ **`npm.cmd install`** thay cho `npm install`.

---

## Phần 4. Cấu hình File `backend/.env` cho Máy của Bạn

1. Vào thư mục `backend/`. Nếu chưa có file `.env`, copy file `.env.example` và đổi tên thành `.env`.
2. Mở file `backend/.env` bằng Notepad hoặc VS Code và kiểm tra kỹ 6 dòng sau:

```env
PORT=3002

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=v2_xe_may_
DB_USER=root
DB_PASSWORD=

JWT_SECRET=MOTOVN_V2_AUTO_SECURE_JWT_SECRET_2026_64CHARS_LONG_RANDOM_KEY_OK
```

- **`DB_PORT`**: Sửa đúng theo cổng MySQL nhìn thấy ở Phần 2 (thường là **`3306`** trên XAMPP mặc định, hoặc **`3307`** nếu XAMPP của bạn cấu hình 3307).
- **`DB_PASSWORD`**: Trên XAMPP mặc định để **trống** (không điền gì sau dấu `=`). Nếu bạn có đặt mật khẩu cho MySQL thì điền vào đây.
- **`JWT_SECRET`**: Giữ nguyên chuỗi dài tối thiểu 32 ký tự.

### (Tùy chọn) Cấu hình Gửi Email về Gmail Thật
- Nếu để trống `SMTP_USER` và `SMTP_PASS`, web vẫn chạy bình thường trên local và tạo link xem trước Email HTML ngay trên trình duyệt.
- Nếu muốn gửi thẳng Email xác nhận về Gmail thật của khách:
  1. Bật Xác minh 2 bước cho tài khoản Google → tạo **Mật khẩu ứng dụng (App Password)** 16 ký tự.
  2. Điền vào cuối file `backend/.env`:
     ```env
     SMTP_HOST=smtp.gmail.com
     SMTP_PORT=587
     SMTP_SECURE=false
     SMTP_USER=gmail_cua_ban@gmail.com
     SMTP_PASS=mat_khau_ung_dung_16_ky_tu
     MAIL_FROM=MotoVN Showroom <gmail_cua_ban@gmail.com>
     ```

---

## Phần 5. Chạy Web & Đăng nhập Kiểm tra

1. Chắc chắn **Apache** và **MySQL** trong XAMPP đang ở trạng thái **Running** (màu xanh).
2. Mở **CMD** chạy lệnh sau:
   ```cmd
   cd /d "ĐƯỜNG_DẪN_TỚI_THƯ_MỤC_DỰ_ÁN\backend"
   node server.js
   ```
   *(Hoặc nếu XAMPP của bạn chạy port 3307 và cài ở `C:\xampp`, bạn có thể click đúp luôn vào file **`start-local.bat`** ở thư mục gốc).*
3. Khi màn hình đen hiện:
   ```text
   Da ket noi MySQL
   Server dang chay tai http://localhost:3002
   ```
   là web đã chạy thành công! **Không tắt cửa sổ CMD này** trong lúc sử dụng web.

4. Mở trình duyệt truy cập:
   - **Trang bán hàng (Khách hàng):** `http://localhost:3002/`
   - **Trang quản trị (Admin):** `http://localhost:3002/admin.html`

### Tài khoản Mẫu để Test Ngay
| Vai trò | Email | Mật khẩu |
|---|---|---|
| **Admin** | `admin@gmail.com` | `Admin@12345` |
| **Khách hàng** | `khach@gmail.com` | `Khach@12345` |

---

## Phần 6. Xử lý Nhanh Các Lỗi Thường Gặp

1. **Lỗi `connect ECONNREFUSED 127.0.0.1:3306` hoặc `3307`:**
   - Do chưa nhấn **Start** MySQL trong XAMPP, hoặc số `DB_PORT` trong `backend/.env` không khớp với cổng MySQL đang chạy trong XAMPP.
2. **Lỗi `Access denied for user 'root'@'localhost'`:**
   - Kiểm tra lại `DB_PASSWORD` trong `backend/.env` (XAMPP mặc định để rỗng).
3. **Lỗi `Port 3002 dang duoc su dung`:**
   - Có một cửa sổ server cũ đang mở, hoặc đổi `PORT=3005` trong `backend/.env` rồi truy cập `http://localhost:3005/`.
4. **Kiểm tra dữ liệu & kết nối DB bằng lệnh nhanh:**
   ```cmd
   cd /d "ĐƯỜNG_DẪN_TỚI_THƯ_MỤC_DỰ_ÁN\backend"
   node scripts/checkDatabaseIntegrity.js
   ```
   Nếu ra `PASS - KHONG PHAT HIEN BAN GHI MO COI` là mọi bảng và dữ liệu đã chuẩn 100%.
