---
name: frontend-moto-ui
description: Quy chuẩn giao diện Website Bán Xe Máy, Linh Kiện & Đặt Lịch Dịch Vụ bằng HTML5, Tailwind CSS CDN và Vanilla JS ES6+, tông Slate-900 / Red-600.
---

# frontend-moto-ui

## 1. Tech Stack & Ràng buộc tuyệt đối
- **Ngôn ngữ:** HTML5 + Tailwind CSS CDN (`https://cdn.tailwindcss.com`) + Vanilla JavaScript ES6+ (`type="module"`).
- **Tuyệt đối không dùng:** React, Vue, Angular, jQuery, TypeScript hay build tool (Vite/Webpack).
- **Giao tiếp dữ liệu:** Dùng `fetch()` gọi JSON API PHP (`/api/...`), tách lớp gọi API dùng chung tại `assets/js/api.js`.

## 2. Hệ thống màu sắc & Thiết kế (Design Tokens)
- **Tông chủ đạo:** `slate-900` (`#0f172a`) cho Header, Hero, Footer, Sidebar Admin.
- **Màu nhấn (CTA / Giá / Badge):** `red-600` (`#dc2626`) và `red-700` khi hover.
- **Nền & Thẻ:** Nền trang `slate-50`, thẻ sản phẩm `bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-lg transition`.
- **Typography:** Font sans-serif rõ ràng, số tiền định dạng `vi-VN` (`tabular-nums`) kèm đơn vị `₫`.
- **Bảo mật XSS:** Mọi dữ liệu render từ API/User vào HTML phải đi qua hàm `escapeHtml()`.

## 3. Quy chuẩn từng Component chính
1. **Card Xe Máy:**
   - Ảnh tỉ lệ chuẩn (`aspect-[4/3] object-contain`), badge phân khối / tình trạng (`Còn xe`, `Đặt trước`).
   - Hiển thị **Giá niêm yết** + nút/toggle **"Ước tính giá lăn bánh"** (tính thuế trước bạ 2% hoặc 5%, phí biển số theo khu vực, bảo hiểm TNDS).
   - Nút hành động: *Xem chi tiết*, *Đặt cọc / Thêm vào giỏ*.
2. **Card Linh Kiện & Phụ Tùng:**
   - Bộ lọc đặc thù: **Lọc theo dòng xe tương thích** (`ma_xe`), danh mục (nhớt, lốp, phanh, phụ kiện), khoảng giá.
   - Hiển thị mã SKU, tồn kho, danh sách mẫu xe tương thích.
   - Nút *Thêm vào giỏ* lưu trực tiếp vào `localStorage` (`moto_cart`).
3. **Giỏ hàng (`localStorage`) & Checkout:**
   - Hỗ trợ chung cả **Xe máy** và **Linh kiện** trong `localStorage`, đồng bộ badge số lượng trên Header.
   - Form Checkout gửi `POST /api/don_hang.php` (họ tên, SĐT, địa chỉ, phương thức thanh toán/đặt cọc).
4. **Form Đặt Lịch Dịch Vụ (Booking):**
   - Chọn loại dịch vụ (bảo dưỡng định kỳ, thay nhớt, sửa chữa, kiểm tra tổng quát), chọn mẫu xe/nhập biển số, ngày giờ hẹn, thông tin liên hệ → gọi `POST /api/lich_hen.php`.
5. **Trang Admin CRUD (`admin.html` + `assets/js/admin.js`):**
   - Sidebar `slate-900`, các tab: Tổng quan, Quản lý Xe máy, Quản lý Linh kiện & Tương thích xe, Quản lý Dịch vụ, Quản lý Đơn hàng, Quản lý Lịch hẹn dịch vụ.
   - Hỗ trợ Thêm / Sửa / Xóa / Cập nhật trạng thái mượt mà qua modal và gọi API JSON.
