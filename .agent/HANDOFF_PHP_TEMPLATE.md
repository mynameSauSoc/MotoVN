# HANDOFF — Website Bán Xe Máy, Linh Kiện & Đặt Lịch Dịch Vụ

**Kiến trúc chuẩn:** XAMPP (PHP 8+ thuần, PDO Prepared Statements) • MySQL/phpMyAdmin (`utf8mb4`) • HTML5 + Tailwind CSS CDN (`slate-900` / `red-600`) • Vanilla JS ES6+ (`localStorage` + `fetch` JSON API).

---

## Danh sách Ca làm việc (Shifts)

- [ ] **Shift 1 — Thiết kế Database & Core PHP**
  - Tạo `database/schema.sql` (đầy đủ bảng: `hang_xe`, `xe_may`, `linh_kien`, `tuong_thich_xe`, `dich_vu`, `tai_khoan`, `don_hang`, `chi_tiet_don_hang`, `lich_hen_dich_vu` + dữ liệu mẫu).
  - Tạo `config/database.php` (PDO singleton), `helpers/response.php` (JSON helper), `helpers/auth.php` (session/token admin).
- [ ] **Shift 2 — PHP JSON API: Danh mục Xe máy, Linh kiện & Dịch vụ**
  - Tạo `api/hang_xe.php`, `api/xe_may.php` (CRUD + lọc hãng/phân khúc/giá), `api/linh_kien.php` (CRUD + lọc theo `ma_xe` tương thích), `api/dich_vu.php`.
- [ ] **Shift 3 — PHP JSON API: Auth, Đơn hàng & Đặt lịch Dịch vụ**
  - Tạo `api/auth.php` (đăng nhập/đăng ký/kiểm tra phiên).
  - Tạo `api/don_hang.php` (tạo đơn hàng xe/linh kiện với PDO Transaction trừ tồn kho, xem/cập nhật trạng thái).
  - Tạo `api/lich_hen.php` (đặt lịch hẹn dịch vụ, xem/duyệt trạng thái).
- [ ] **Shift 4 — Frontend Trang chủ & Danh mục (`index.html`, `api.js`, `app.js`)**
  - Xây dựng layout `slate-900` / `red-600` với Tailwind CDN.
  - Danh mục Xe máy (lọc, tìm kiếm, modal chi tiết + công cụ ước tính giá lăn bánh).
  - Danh mục Linh kiện (lọc theo dòng xe tương thích, danh mục).
- [ ] **Shift 5 — Frontend Giỏ hàng (`localStorage`), Checkout & Đặt lịch Dịch vụ**
  - Tạo `assets/js/cart.js` quản lý giỏ hàng chung (xe máy + linh kiện).
  - Modal Giỏ hàng & Thanh toán (`POST /api/don_hang.php`).
  - Form Đặt lịch Dịch vụ (`POST /api/lich_hen.php`) & tra cứu lịch hẹn.
- [ ] **Shift 6 — Trang Quản trị Admin (`admin.html`, `admin.js`)**
  - Đăng nhập Admin, Dashboard thống kê nhanh.
  - CRUD Xe máy, Linh kiện (gắn xe tương thích), Dịch vụ.
  - Quản lý duyệt/cập nhật trạng thái Đơn hàng & Lịch hẹn dịch vụ.

---

## Quy định ghi Log cuối mỗi Ca

Cuối mỗi ca, agent bắt buộc thêm một block log theo đúng định dạng sau:

```markdown
### Log Shift X — <Tên Ca> (YYYY-MM-DD HH:mm)
- **[Trạng thái]:** Hoàn thành / Chưa hoàn thành
- **[File đã tạo/sửa]:**
  - `path/to/file1`
- **[API/DB Schema hiện tại]:**
  - Tóm tắt bảng/endpoint/payload để ca sau dùng trực tiếp.
- **[Lỗi tồn đọng]:** Không có (hoặc liệt kê rõ)
- **[Nhiệm vụ chính xác cho Ca tiếp theo]:** Mô tả cụ thể bước đầu của Shift X+1.
```

---

## Nhật ký Bàn giao (Shift Logs)

### Log Shift 0 — Khởi tạo Bộ khung Kiến trúc (2026-12-03)
- **[Trạng thái]:** Hoàn thành
- **[File đã tạo/sửa]:**
  - `.agent/skills/db-backend-architect/SKILL.md`
  - `.agent/skills/frontend-moto-ui/SKILL.md`
  - `.agent/skills/shift-handoff-manager/SKILL.md`
  - `.agent/workflows/shift-worker.md`
  - `HANDOFF.md`
- **[API/DB Schema hiện tại]:** Chưa tạo code PHP/SQL. Toàn bộ quy chuẩn đã khóa trong `.agent/skills/`.
- **[Lỗi tồn đọng]:** Không có.
- **[Nhiệm vụ chính xác cho Ca tiếp theo]:** Thực hiện **Shift 1** — tạo `database/schema.sql`, `config/database.php`, `helpers/response.php`, `helpers/auth.php` theo chuẩn `.agent/skills/db-backend-architect/SKILL.md`.
