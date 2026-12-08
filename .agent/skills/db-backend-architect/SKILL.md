---
name: db-backend-architect
description: Quy chuẩn thiết kế CSDL MySQL (utf8mb4) và viết JSON API bằng PHP 8+ PDO Prepared Statements thuần chạy trên XAMPP, không dùng framework hay Node.js.
---

# db-backend-architect

## 1. Tech Stack & Ràng buộc tuyệt đối
- **Runtime:** PHP 8.0+ thuần trên XAMPP (Apache). Không dùng Laravel, Symfony, Composer hay Node.js.
- **Database:** MySQL / MariaDB (phpMyAdmin), bảng mã bắt buộc `utf8mb4_unicode_ci`, engine `InnoDB`.
- **Kết nối DB:** Chỉ dùng **PDO** (`PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION`, `PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC`, `PDO::ATTR_EMULATE_PREPARES => false`).
- **Bảo mật truy vấn:** 100% dùng **Prepared Statements** (`?` hoặc `:param`). Tuyệt đối không nối chuỗi biến vào SQL.

## 2. Quy chuẩn thiết kế `schema.sql`
- Hỗ trợ import trực tiếp qua phpMyAdmin (`CREATE DATABASE IF NOT EXISTS ... CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; USE ...;`).
- Các nhóm bảng cốt lõi:
  1. `hang_xe` (id, ten_hang, quoc_gia, logo_url)
  2. `xe_may` (id, ma_hang, ten_xe, phan_khuc, phan_khoi, gia_niem_yet, trang_thai, hinh_anh, mo_ta, thong_so_json)
  3. `linh_kien` (id, ten_linh_kien, danh_muc, sku, gia_ban, ton_kho, hinh_anh, mo_ta)
  4. `tuong_thich_xe` (id, ma_linh_kien, ma_xe, ghi_chu) — bảng N-N ánh xạ linh kiện tương thích với từng mẫu xe
  5. `dich_vu` (id, ten_dich_vu, loai, gia_tham_khao, thoi_gian_du_kien, mo_ta)
  6. `don_hang` & `chi_tiet_don_hang` (hỗ trợ cả mua xe, đặt cọc xe và mua linh kiện; lưu giá tại thời điểm đặt)
  7. `lich_hen_dich_vu` (id, ho_ten, sdt, email, bien_so_xe, ma_xe, ma_dich_vu, ngay_hen, khung_gio, trang_thai, ghi_chu)
  8. `tai_khoan` (id, ho_ten, email, mat_khau_hash, vai_tro `admin|khach_hang`, trang_thai)
- Có đầy đủ `FOREIGN KEY`, `INDEX` cho cột tìm kiếm/lọc và dữ liệu mẫu (`INSERT`) để test ngay.

## 3. Quy chuẩn JSON API PHP (`/api/*.php`)
- Mọi endpoint đều include `config/database.php` và `helpers/response.php`.
- Header chuẩn:
  ```php
  header('Content-Type: application/json; charset=utf-8');
  ```
- Định dạng JSON trả về thống nhất:
  - Thành công: `{"success": true, "message": "...", "data": ...}`
  - Thất bại: `{"success": false, "message": "...", "errors": ...}` kèm HTTP Status Code phù hợp (`200`, `201`, `400`, `401`, `403`, `404`, `500`).
- Validate dữ liệu đầu vào trước khi ghi DB (`json_decode(file_get_contents('php://input'), true)`).
- Giao dịch nhiều bảng (tạo đơn hàng + trừ `ton_kho` linh kiện) bắt buộc bọc trong `$pdo->beginTransaction()` / `commit()` / `rollBack()`.
