---
description: Quy trình thực thi 1 ca làm việc (Shift) cho dự án Website Bán Xe Máy, Linh Kiện & Đặt Lịch Dịch Vụ (PHP 8+ thuần / MySQL / Tailwind CDN / Vanilla JS).
---

# Workflow: Shift Worker

Mỗi lần chạy workflow này chỉ thực thi **duy nhất 1 Ca (Shift)** trong `HANDOFF.md`.

## Bước 1: Nhận Ca (Read Handoff)
1. Đọc file `HANDOFF.md` để xác định Ca tiếp theo chưa hoàn thành (`[ ]`).
2. Đọc `.agent/skills/shift-handoff-manager/SKILL.md` để nắm quy tắc bàn giao.
3. Tùy loại Ca, đọc skill tương ứng:
   - **Ca 1, 2, 3 (DB & PHP API):** Đọc `.agent/skills/db-backend-architect/SKILL.md`.
   - **Ca 4, 5, 6 (Frontend & Admin):** Đọc `.agent/skills/frontend-moto-ui/SKILL.md`.

## Bước 2: Thực thi Module của Ca
- **Ca 1 — Schema DB + Seed Data:** Tạo `database/schema.sql`, `config/database.php`, `helpers/response.php`, `helpers/auth.php`.
- **Ca 2 — API Xe máy & Linh kiện:** Tạo `api/hang_xe.php`, `api/xe_may.php`, `api/linh_kien.php` (hỗ trợ lọc theo `ma_xe` tương thích), `api/dich_vu.php`.
- **Ca 3 — API Đơn hàng, Đặt lịch & Auth:** Tạo `api/auth.php`, `api/don_hang.php` (transaction trừ kho linh kiện), `api/lich_hen.php`.
- **Ca 4 — Frontend Trang chủ & Danh mục:** Tạo `index.html`, `assets/js/api.js`, `assets/js/app.js` (hiển thị danh mục xe máy + tính giá lăn bánh, danh mục linh kiện + lọc theo dòng xe).
- **Ca 5 — Giỏ hàng, Checkout & Booking:** Tạo `assets/js/cart.js` (`localStorage`), giao diện Giỏ hàng/Checkout (`POST /api/don_hang.php`) và Form Đặt lịch dịch vụ (`POST /api/lich_hen.php`).
- **Ca 6 — Trang Admin CRUD:** Tạo `admin.html`, `assets/js/admin.js` (đăng nhập Admin, CRUD Xe máy, Linh kiện, Dịch vụ, quản lý trạng thái Đơn hàng & Lịch hẹn).

## Bước 3: Kiểm tra cuối Ca (Self-Check)
- Kiểm tra cú pháp PHP (`php -l`) với mọi file `.php` vừa tạo/sửa.
- Kiểm tra đường dẫn API, định dạng JSON `{ success, message, data }` và xử lý lỗi đầu vào.
- Đảm bảo không dùng React/Vue/Node.js hay thư viện ngoài trái quy định.

## Bước 4: Đóng Ca & Ghi Handoff
- Cập nhật trạng thái `[x]` trong `HANDOFF.md`.
- Ghi đầy đủ 5 mục log bàn giao (`[Trạng thái]`, `[File đã tạo/sửa]`, `[API/DB Schema hiện tại]`, `[Lỗi tồn đọng]`, `[Nhiệm vụ chính xác cho Ca tiếp theo]`).
- Dừng ca và báo cáo ngắn gọn cho người dùng.
