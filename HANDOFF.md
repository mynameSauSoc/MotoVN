# HANDOFF — Lộ trình 12 Tính năng MotoVN (`v2_auto`)

**Kiến trúc chuẩn:** Node.js + Express + Sequelize + MySQL (`v2_xe_may_`, XAMPP port 3307) • HTML5 + Tailwind CSS CDN + Vanilla JS ES6+ (`public/`).
**Quy trình:** `code-ops` (patch tối thiểu) • `self` & `browser` (kiểm tra độc lập sau mỗi tính năng) • `conversations` (quản lý phiên) • Chờ 20 phút giữa mỗi tính năng.

---

## Danh sách 12 Tính năng (Phương án V2)

### Giai đoạn 1 — Tự động triển khai tuần tự (chờ 20 phút giữa mỗi tính năng)
- [x] **1. [Tính năng 3] Nối các API Backend còn thiếu với giao diện Admin:**
  - UI gửi thông báo (`POST /api/tien-ich/thong-bao`)
  - Nút đóng hội thoại CSKH (`PATCH /api/quan-ly/hoi-thoai/:id/dong`)
  - Modal xem chi tiết lịch trả góp từng kỳ & công nợ (`GET /api/lich-tra-gop/hop-dong/:ma_hop_dong`, `cong_no_tra_gop`)
  - Tab/mục quản lý lịch sử Email chi tiết (`GET /api/email/lich-su`, `/api/email/preview/:filename`)
- [x] **2. [Tính năng 4] Phân quyền chức vụ Nhân viên:**
  - Tách vai trò `nhan_vien` (theo `ma_cua_hang`) khỏi `admin` tại Backend & ẩn/khóa menu tương ứng ở Admin UI.
- [x] **3. [Tính năng 12] Bảo mật đăng nhập/đăng xuất, thanh toán/đặt cọc, Refresh Token & Thu hồi JWT:**
  - `refresh_tokens`, `token_blacklist`, `helmet`, `express-rate-limit`, idempotency chống gửi trùng.
- [x] **4. [Tính năng 6] Tự Đổi mật khẩu & Cập nhật thông tin cá nhân:**
  - `PUT /api/auth/profile`, `PUT /api/auth/change-password` + UI Account Hub.
- [x] **5. [Tính năng 2] Upload file ảnh thật lên Server:**
  - `multer` (`POST /api/tien-ich/hinh-anh/upload`), lưu `public/uploads/bikes/` + UI Admin.
- [x] **6. [Tính năng 7] Công cụ tính Giá lăn bánh thực tế:**
  - Thuế trước bạ + phí biển số theo tỉnh/TP + bảo hiểm TNDS trên chi tiết xe & giỏ hàng.
- [x] **7. [Tính năng 9] Voucher / Khuyến mãi:**
  - Bảng `khuyen_mai` / `ma_giam_gia`, Admin CRUD + Khách áp dụng khi checkout.
- [x] **8. [Tính năng 8] Thẩm định hồ sơ trả góp & In giấy tờ cho khách:**
  - Nhập/upload hồ sơ, duyệt đạt điều kiện, in phiếu kết quả thẩm định / giấy hẹn.
- [x] **9. [Tính năng 10] Xuất chứng từ & Báo cáo (PDF / Excel):**
  - Xuất PDF hợp đồng/phiếu cọc/hóa đơn; xuất Excel `.xlsx` báo cáo doanh thu, tồn kho, công nợ.
- [x] **10. [Tính năng 11] Tự động hóa hủy đơn đặt cọc quá hạn:**
  - Cronjob quét `dat_coc` quá `han_giu_xe`, giải phóng `xe_cu_the` về `san_sang`, gửi thông báo.

### Giai đoạn 2 — Làm cuối cùng (BẮT BUỘC xin xác nhận trước khi làm)
- [x] **11. [Tính năng 1] Cổng thanh toán PayOS API + Đối soát định kỳ bằng API**
- [x] **12. [Tính năng 5] Quên mật khẩu / Đặt lại mật khẩu qua Email/OTP (Gmail SMTP)**

---

## Nhật ký Thực hiện & Bàn giao Ca

### Ca 1 — [Tính năng 3] Nối API Backend với Admin UI (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[File đã tạo/sửa]:**
  - `backend/controllers/lichTraGopController.js` (trả thêm `cong_no` từ `CongNoTraGop`)
  - `public/admin.html` (thêm tab `📧 Lịch sử Email`)
  - `public/assets/js/admin.js` (thêm `renderEmails`, modal `Lịch & Công nợ` ở `renderOrders`, gửi thông báo ở `renderAccounts`, nút `Đóng hội thoại` ở `renderChats`)
- **[Kiểm tra]:** `node --check` PASS, `checkDatabaseIntegrity.js` PASS, `verifyEndToEnd.js` PASS, test thực tế `POST /api/tien-ich/thong-bao` (201), `PATCH /api/quan-ly/hoi-thoai/:id/dong` (200), `GET /api/email/lich-su` (200).
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 4** — Phân quyền chức vụ Nhân viên (`nhan_vien` theo `ma_cua_hang`).

### Ca 2 — [Tính năng 4] Phân quyền chức vụ Nhân viên (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[DB & Seed]:** Thêm cột `ma_cua_hang` vào `tai_khoan`, thêm vai trò `nhan_vien` (id=5) vào `vai_tro`, tạo tài khoản mẫu `nhanvien@gmail.com` / `NhanVien@12345` (đồng bộ `database.sql` & MySQL port 3307).
- **[File đã tạo/sửa]:**
  - `backend/models/TaiKhoan.js`, `backend/controllers/authController.js`, `backend/routes/authRoutes.js`
  - `backend/routes/xeCuTheRoutes.js`, `backend/routes/xeMayRoutes.js`, `backend/routes/cuaHangRoutes.js`, `backend/routes/emailRoutes.js`
  - `backend/routes/tienIchXeRoutes.js`, `backend/routes/quanLyMoRongRoutes.js` (thêm `GET /api/quan-ly/vai-tro`, `PATCH /api/quan-ly/tai-khoan/:id/vai-tro`)
  - `backend/routes/donHangRoutes.js`, `backend/controllers/donHangController.js` (nhân viên xem & xử lý tiến độ đơn, không được hủy đơn)
  - `database.sql`, `public/admin.html`, `public/assets/js/admin.js` (ẩn tab/nút chỉ Admin, thêm UI phân quyền tài khoản & đăng nhập nhanh Nhân viên mẫu)
- **[Kiểm tra]:** `node --check` & ESM parse PASS, `checkDatabaseIntegrity.js` PASS, `verifyEndToEnd.js` PASS, test RBAC thực tế `nhanvien@gmail.com` (200 cho kho/ảnh/chat/lái thử, 403 cho cài đặt/hãng/mẫu xe/tài khoản/xóa kho).
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 12** — Bảo mật đăng nhập/đăng xuất, thanh toán/đặt cọc, Refresh Token & Thu hồi JWT.

### Ca 3 — [Tính năng 12] Bảo mật Auth, Refresh Token, Thu hồi JWT & Giao dịch (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[DB & Model]:** Tạo bảng `refresh_tokens` và `token_blacklist` (đã đồng bộ `database.sql`, `RefreshToken.js`, `TokenBlacklist.js`, `models/index.js`).
- **[File đã tạo/sửa]:**
  - `backend/middlewares/securityMiddleware.js` (HTTP security headers, rate limiter cho auth & giao dịch, `idempotencyGuard` chống double-submit qua `Idempotency-Key`)
  - `backend/middlewares/authMiddleware.js` (kiểm tra `jti` trong `token_blacklist`)
  - `backend/controllers/authController.js` & `backend/routes/authRoutes.js` (`jti` trong JWT, `POST /api/auth/refresh` có token rotation, `POST /api/auth/logout` thu hồi JWT + refresh token)
  - `backend/server.js`, `backend/routes/thanhToanRoutes.js`, `backend/routes/datCocRoutes.js`
  - `public/assets/js/api.js`, `public/assets/js/app.js`, `public/assets/js/admin.js` (lưu refresh token, tự động refresh khi gặp 401, logout thu hồi token trên server, gửi `Idempotency-Key` khi chốt giỏ hàng)
- **[Kiểm tra]:** `node --check` & ESM parse PASS, `checkDatabaseIntegrity.js` PASS, `verifyEndToEnd.js` PASS, test thực tế login/refresh rotation/logout revocation (`401 Token da bi thu hoi`) PASS.
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 6** — API & UI cho phép người dùng tự Đổi mật khẩu và Cập nhật thông tin cá nhân.

### Ca 4 — [Tính năng 6] Tự Đổi mật khẩu & Cập nhật thông tin cá nhân (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[File đã tạo/sửa]:**
  - `backend/controllers/authController.js` (thêm `updateProfile`, `changePassword` có `sequelize.transaction`, kiểm tra số chữ số SĐT, `bcrypt.compare`/`hash(12)`, thu hồi toàn bộ `RefreshToken` cũ, blacklist `jti` hiện tại và cấp `token` + `refresh_token` mới)
  - `backend/routes/authRoutes.js` (thêm `PUT /api/auth/profile` gắn `requireAuth`, `PUT /api/auth/change-password` gắn `requireAuth` + `authLimiter`)
  - `public/index.html` (thêm tab `Hồ sơ & Mật khẩu` trong `#modal-account`)
  - `public/assets/js/app.js` (thêm mục menu `Hồ sơ & Đổi mật khẩu`, render tab `profile` trong Account Hub đồng bộ `GET /api/auth/me`, form cập nhật thông tin cá nhân & form đổi mật khẩu kèm toggle Hiện/Ẩn và cập nhật `setAuth`/header)
- **[API/Schema mới]:**
  - `PUT /api/auth/profile` (`ho_ten`, `so_dien_thoai`, `dia_chi`) -> `200 { success, message, data: publicUser }`
  - `PUT /api/auth/change-password` (`mat_khau_cu`, `mat_khau_moi`, `xac_nhan_mat_khau?`) -> `200 { success, message, token, refresh_token, token_type, expires_in, data }` (trả `400` nếu sai `mat_khau_cu` để tương thích `apiFetch`)
- **[Kiểm tra]:** `node --check` PASS, subagent `self` REVIEW PASS, test API `PUT /api/auth/profile` & `PUT /api/auth/change-password` PASS, headless Chrome UI test (đăng ký -> cập nhật hồ sơ -> đổi mật khẩu -> đăng xuất/đăng nhập lại kiểm tra lưu DB, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS. (Lưu ý: subagent `browser` báo `webview_browser` chưa mở trong cửa sổ Hub nên đã kiểm chứng UI trực tiếp bằng Chrome headless CDP).
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 2** — Upload file ảnh thật lên Server (`multer`, `POST /api/tien-ich/hinh-anh/upload`, lưu `public/uploads/bikes/` + UI Admin). (Đã đặt hẹn giờ chờ 20 phút).

### Ca 5 — [Tính năng 2] Upload file ảnh thật lên Server (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[Thư viện & Thư mục]:** Cài đặt `multer` (`^2.5.0`) trong `backend/package.json`; lưu file vào `public/uploads/bikes/` (tự tạo thư mục qua `fs.mkdirSync`).
- **[File đã tạo/sửa]:**
  - `backend/package.json`, `backend/package-lock.json` (thêm `multer`)
  - `backend/routes/tienIchXeRoutes.js` (thêm `POST /api/tien-ich/hinh-anh/upload` bảo vệ bởi `...staff`, giới hạn 5MB, lọc MIME + extension + magic bytes JPG/PNG 8-byte/WEBP, tên file ngẫu nhiên `bike-<ts>-<uuid>`, dọn file tạm/dư khi lỗi, hỗ trợ `/uploads/` trong `POST`/`PATCH /hinh-anh`, tự xóa file vật lý khi `DELETE /hinh-anh/:id` không còn bản ghi tham chiếu)
  - `public/assets/js/admin.js` (nâng cấp `openBikeImagesModal` thêm form `#form-upload-bike-img` chọn file máy + preview `URL.createObjectURL` có `revokeObjectURL` + tùy chọn đặt làm ảnh đại diện, giữ song song form thêm URL)
- **[API mới]:**
  - `POST /api/tien-ich/hinh-anh/upload` (`multipart/form-data`: `file` hoặc `image`, `ma_xe`, `thu_tu?`, `anh_dai_dien?`) -> `201 { success: true, data: HinhAnhXe }` (`duong_dan_anh: "/uploads/bikes/..."`)
- **[Kiểm tra]:** `node --check` PASS, subagent `self` REVIEW PASS (đã áp dụng toàn bộ 3 điểm MINOR), test API `test_feature2.js` (RBAC 403/400 magic-bytes & MIME, upload thật, static serve `image/png`, xóa sạch DB & đĩa) PASS, Chrome headless CDP Admin UI test (`admin.html` preview -> upload -> hiển thị card -> xóa, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 7** — Công cụ tính Giá lăn bánh thực tế (Thuế trước bạ + phí biển số theo tỉnh/TP + bảo hiểm TNDS trên chi tiết xe & giỏ hàng). (Đã đặt hẹn giờ chờ 20 phút).

### Ca 6 — [Tính năng 7] Công cụ tính Giá lăn bánh thực tế (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[File đã tạo/sửa]:**
  - `backend/services/giaLanBanhService.js` (tạo mới: `ON_ROAD_REGIONS` 7 vùng KV I/II/III, `tinhGiaLanBanh` với thuế trước bạ 5%/2%, phí biển số theo bậc giá TT60/2023 và BH TNDS 60.500đ/66.000đ theo NĐ67/2023)
  - `backend/routes/tienIchXeRoutes.js` (thêm `GET /api/tien-ich/gia-lan-banh` hỗ trợ `ma_xe` hoặc `gia_niem_yet`/`loai_xe`/`cc`, `tinh_thanh`, `bao_hiem`)
  - `public/assets/js/api.js` (thêm `ON_ROAD_REGIONS`, `calcOnRoadPrice` đồng nhất 100% với Backend)
  - `public/assets/js/cart.js` & `public/assets/js/app.js` (lưu `loai_xe`/`dung_tich_xi_lanh_cc` trong item giỏ hàng; hiển thị khối **Dự toán Giá lăn bánh thực tế** trên `renderBikeDetail` và phần **Ước tính lăn bánh** từng xe & tổng giỏ hàng trên `renderCartModal`, tách biệt hoàn toàn khỏi `totalDueNow`)
- **[API mới]:**
  - `GET /api/tien-ich/gia-lan-banh?ma_xe=...&tinh_thanh=hcm&bao_hiem=true` -> `200 { success: true, data: { region, gia_niem_yet, ty_le_truoc_ba_pct, thue_truoc_ba, phi_bien_so, bao_hiem_tnds, tong_chi_phi_dang_ky, tong_gia_lan_banh, regions } }`
- **[Kiểm tra]:** `node --check` 5 file PASS, subagent `self` REVIEW PASS (đã áp dụng toàn bộ 3 điểm MINOR), test API & đối khớp BE/FE `test_feature7.js` PASS, Chrome headless CDP UI test (`ui_cdp_test_f7.js`: chi tiết xe + giỏ hàng đổi tỉnh/TP & TNDS, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 9** — Voucher / Khuyến mãi (Bảng `khuyen_mai` / `ma_giam_gia`, Admin CRUD + Khách áp dụng khi checkout). (Đã đặt hẹn giờ chờ 20 phút).

### Ca 7 — [Tính năng 9] Voucher / Khuyến mãi (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[DB & Seed]:** Tạo bảng `khuyen_mai` và thêm cột `ma_khuyen_mai`, `ma_voucher`, `so_tien_giam` vào `don_hang` trên MySQL port 3307 (đồng bộ `database.sql`); seed 2 voucher mẫu (`MOTOVN500`, `GIAM5PT`).
- **[File đã tạo/sửa]:**
  - `backend/models/KhuyenMai.js`, `backend/models/DonHang.js`, `backend/models/index.js`
  - `backend/services/khuyenMaiService.js` (`normalizeVoucherCode`, `validateVoucherForItems`: chỉ giảm cho `mot_lan`/`tra_gop` tương thích trigger `trg_dat_coc_10_phan_tram`, giữ tối thiểu `100.000đ`/đơn)
  - `backend/routes/khuyenMaiRoutes.js` & `backend/server.js` (`/api/khuyen-mai/cong-khai`, `POST /kiem-tra`, Admin CRUD `/api/khuyen-mai`)
  - `backend/controllers/thanhToanController.js` (`checkoutCart`: khóa `KhuyenMai` bằng `LOCK.UPDATE`, trừ giảm giá vào `don_gia`/`tong_tien` tương thích `trg_kiem_tra_don_hang` & `trg_kiem_tra_hop_dong_insert`, tăng `da_su_dung`, cập nhật email & thông báo)
  - `public/admin.html`, `public/assets/js/api.js`, `public/assets/js/admin.js` (tab `🎟️ Voucher / Khuyến mãi` với `renderVouchers`, `openVoucherForm`)
  - `public/assets/js/app.js` (khối áp dụng Voucher trong Giỏ hàng có quick-pick, re-validate qua `voucherReqSeq` khi mở giỏ/đổi mode/xóa item, cập nhật trả trước % & biên lai)
- **[Kiểm tra]:** Subagent `self` REVIEW PASS (0 BLOCKER, 0 MAJOR sau khi xử lý 2 MAJOR & 3 MINOR), `node --check` 10 file PASS, `test_feature9.js` (Admin CRUD, RBAC 403, `PUT` chuyển `loai_giam`, checkout trả góp giảm giá + tạo hợp đồng trả góp khớp trigger SQL) PASS, Chrome headless CDP UI test (`ui_cdp_test_f9.js`: Admin CRUD + áp dụng `MOTOVN500` ở giỏ hàng, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 8** — Thẩm định hồ sơ trả góp & In giấy tờ cho khách (Nhập/upload hồ sơ, duyệt đạt điều kiện, in phiếu kết quả thẩm định / giấy hẹn). (Đã đặt hẹn giờ chờ 20 phút).

### Ca 8 — [Tính năng 8] Thẩm định hồ sơ trả góp & In giấy tờ cho khách (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[DB & Lưu trữ]:** Tạo bảng `ho_so_tham_dinh` trên MySQL port 3307 (đồng bộ `database.sql`); lưu file ảnh CCCD/thu nhập riêng tư ngoài `public/` tại `backend/uploads/docs/` và chỉ phục vụ qua API có xác thực + kiểm tra quyền.
- **[File đã tạo/sửa]:**
  - `backend/models/HoSoThamDinh.js`, `backend/models/index.js`
  - `backend/routes/thamDinhRoutes.js` & `backend/server.js` (`/api/tham-dinh/upload`, `GET /docs/:filename`, `POST /`, `GET /`, `GET /don-hang/:ma_don_hang`, `PATCH /:id/duyet`, `GET /:id/phieu-in`; đối chiếu magic bytes khớp MIME, fail-closed cho `nhan_vien` theo `ma_cua_hang`, tính `diem_tham_dinh` DTI)
  - `public/assets/js/api.js` (`STATUS_BADGES`, `buildAppraisalSlipHtml`, `fetchProtectedBlobUrl`, `printHtmlSheet`)
  - `public/admin.html` & `public/assets/js/admin.js` (tab `📋 Thẩm định trả góp` với `renderAppraisals`, `openAppraisalReviewModal` tải ảnh qua Bearer Blob URL, nút in phiếu A4)
  - `public/assets/js/app.js` (Account Hub tab đơn hàng: trạng thái thẩm định, `renderAppraisalFormInHub` upload hồ sơ, `renderAppraisalSlipInHub` xem & in phiếu/giấy hẹn)
- **[Kiểm tra]:** Subagent `self` REVIEW PASS (0 BLOCKER, 0 MAJOR sau khi xử lý 3 MAJOR & 4 MINOR), `node --check` 7 file PASS, `test_feature8.js` (upload + `401` bảo vệ file riêng tư + nộp hồ sơ + RBAC `403` + duyệt đạt điều kiện + chặn nộp lại `409` + phiếu in JSON/HTML + dọn sạch) PASS, Chrome headless CDP UI test (`ui_cdp_test_f8.js`: đặt trả góp -> nộp hồ sơ & upload ảnh -> Admin duyệt -> mở phiếu in, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 10** — Xuất chứng từ & Báo cáo (PDF / Excel: xuất PDF hợp đồng/phiếu cọc/hóa đơn; xuất Excel `.xlsx` báo cáo doanh thu, tồn kho, công nợ). (Đã đặt hẹn giờ chờ 20 phút).

### Ca 9 — [Tính năng 10] Xuất chứng từ & Báo cáo (PDF / Excel) (2026-12-03)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[Thư viện]:** Cài đặt `pdfkit` (`^0.21.0`) và `exceljs` (`^4.4.0`) trong `backend/package.json`.
- **[File đã tạo/sửa]:**
  - `backend/package.json`, `backend/package-lock.json`
  - `backend/services/exportService.js` (`generateInvoicePdf`, `generateDepositPdf`, `generateContractPdf` đăng ký font Unicode `arial.ttf`/`arialbd.ttf` tiếng Việt; `generateRevenueWorkbook`, `generateInventoryWorkbook`, `generateDebtWorkbook` dùng `safeCellStr` chống CSV/Excel formula injection)
  - `backend/routes/exportRoutes.js` & `backend/server.js` (`/api/xuat/pdf/hoa-don/:ma_don_hang`, `/pdf/phieu-coc/:ma_dat_coc`, `/pdf/hop-dong/:ma_hop_dong` phân quyền chủ sở hữu / `nhan_vien` fail-closed / `admin`; `/api/xuat/excel/doanh-thu`, `/excel/ton-kho`, `/excel/cong-no` chỉ `admin`)
  - `public/assets/js/api.js` (`downloadProtectedFile`, `fetchProtectedBlobUrl` có tự động refresh token khi 401 & `URL.revokeObjectURL`)
  - `public/assets/js/admin.js` (3 nút Excel `.xlsx` trên Dashboard; `PDF Hóa đơn`, `PDF Hợp đồng`, `PDF Phiếu cọc` trên Đơn hàng & Đặt cọc; `URL.revokeObjectURL` cho ảnh/tab tài liệu)
  - `public/assets/js/app.js` (nút `📄 PDF Hóa đơn`, `📄 PDF Phiếu cọc`, `📄 PDF Hợp đồng` trong Account Hub của khách hàng)
- **[Kiểm tra]:** Subagent `self` REVIEW PASS (0 BLOCKER, 0 MAJOR sau khi áp dụng sửa 2 điểm MINOR), `node --check` toàn bộ file PASS, `test_feature10.js` (kiểm tra `%PDF-`, `PK`/parse `.xlsx` qua ExcelJS, RBAC `403`, ownership `403`, dọn sạch) PASS, Chrome headless CDP UI test (`ui_cdp_test_f10.js`: tải xuống `bao-cao-doanh-thu.xlsx` & `hoa-don-DH-8.pdf`, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Nhiệm vụ tiếp theo]:** Thực hiện **Tính năng 11** — Tự động hóa hủy đơn đặt cọc quá hạn (Cronjob quét `dat_coc` quá `han_giu_xe`, giải phóng `xe_cu_the` về `con_ban`, gửi thông báo). (Đã đặt hẹn giờ chờ 20 phút).

### Ca 10 — [Tính năng 11] Tự động hóa hủy đơn đặt cọc quá hạn (2026-12-03)
- **[Database]:** Thêm cột `han_giu_xe DATETIME NULL DEFAULT NULL` và index `idx_coc_han_giu_xe` vào bảng `dat_coc` trong MySQL (`motovn_db`, port `3307`) và cập nhật DDL trong `database.sql`.
- **[Backend]:**
  - Cập nhật `backend/models/DatCoc.js` thêm trường `han_giu_xe`.
  - Tạo `backend/services/depositExpiryService.js` (`getDepositHoldHours`, `computeDepositDeadline`, `sweepExpiredDeposits`, `startDepositExpiryCron`): quét định kỳ các `dat_coc` có `han_giu_xe IS NOT NULL AND han_giu_xe <= NOW()` và `trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')` với `isSweeping` mutex, xử lý cô lập từng bản ghi bằng `try/catch` + `LOCK.UPDATE`, bỏ qua nếu xe đã bán / có đơn hàng đang hiệu lực / đã thanh toán thành công, chuyển `ThanhToan` `cho_thanh_toan -> that_bai`, cập nhật `DatCoc -> da_huy` (kích hoạt trigger `v2_coc_sync_update` trả `xe_cu_the` về `con_ban`), tạo bản ghi `ThongBao` cho khách hàng, và gắn `.unref()` cho timer.
  - Cập nhật `backend/controllers/datCocWriteController.js` (`exports.create` tính `han_giu_xe` trước transaction), `backend/controllers/thanhToanController.js` (`checkoutCart` gán `han_giu_xe` khi tạo `DatCoc`), `backend/routes/datCocRoutes.js` (`POST /api/dat-coc/quet-qua-han` cho `admin`, trả `409` nếu đang quét), và `backend/server.js` (gọi `startDepositExpiryCron()` trong `startServer()`).
- **[Frontend]:** Cập nhật `public/assets/js/admin.js` (bảng Đặt cọc trong `renderPayments` hiển thị cột `Hạn giữ xe` và nút `#btn-sweep-expired-deposits` cho phép Admin quét thủ công) và `public/assets/js/app.js` (tab `deposits` trong Account Hub hiển thị `Hạn giữ`).
- **[Kiểm tra]:** Subagent `self` (`Feature 11 Code Reviewer`) REVIEW PASS (1 MAJOR + 3 MINOR có thể xử lý đã được khắc phục hoàn toàn), `node --check` 6 file backend PASS, `test_feature11.js` (kiểm tra `han_giu_xe`, dry-run, tự động hủy đơn quá hạn, chuyển `thanh_toan -> that_bai`, trả `xe_cu_the -> con_ban`, tạo `thong_bao`, dọn sạch) PASS, Chrome headless CDP UI test (`ui_cdp_test_f11.js`: cột `Hạn giữ xe` & nút quét quá hạn trên Admin UI, 0 lỗi console) PASS, `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Trạng thái giai đoạn]:** **Hoàn thành 10/10 tính năng Giai đoạn 1.** Dừng chờ xác nhận từ người dùng trước khi triển khai **Giai đoạn 2** (**Tính năng 1: PayOS API** và **Tính năng 5: Quên mật khẩu qua Email/OTP API ngoài**).

### Ca 11 — [Tính năng 5] Quên mật khẩu / Đặt lại mật khẩu qua Email/OTP (2026-12-08)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS)
- **[File đã tạo/sửa]:**
  - `backend/.env` (cấu hình Gmail SMTP với App Password để gửi mail thật)
  - `database.sql` (thêm bảng `password_reset_otps` kèm FK `fk_otp_tai_khoan` và index `idx_otp_email_created`)
  - `backend/models/PasswordResetOtp.js` & `backend/models/index.js` (model Sequelize và quan hệ với `TaiKhoan`)
  - `backend/services/emailService.js` (thêm `sendOtpEmail` gửi mã OTP 6 chữ số qua Gmail SMTP, che OTP `******` trong file preview `mailoutput/`, tăng timeout SMTP 8s/10s)
  - `backend/controllers/authController.js` & `backend/routes/authRoutes.js` (thêm `POST /api/auth/forgot-password`, `POST /api/auth/verify-otp`, `POST /api/auth/reset-password`; chống dò quét email, cooldown 60s, hash OTP bằng HMAC-SHA256 + `timingSafeEqual`, khóa sau 5 lần nhập sai, thu hồi toàn bộ `refresh_tokens` khi đặt lại mật khẩu)
  - `public/index.html` & `public/assets/js/app.js` (thêm nút `Quên mật khẩu?`, form gửi OTP `#form-forgot-request`, form nhập OTP & mật khẩu mới `#form-forgot-reset` kèm đếm ngược gửi lại 60s)
- **[API/DB Schema hiện tại]:**
  - Bảng `password_reset_otps`: `ma_otp`, `ma_tai_khoan`, `email`, `otp_hash` (`CHAR(64)`), `so_lan_thu`, `het_han_luc`, `da_su_dung`, `ngay_tao`.
  - `POST /api/auth/forgot-password` `{ email }` -> `200 { success, message, expires_in_seconds, mail_mode }` (hoặc `429` trong cooldown 60s)
  - `POST /api/auth/verify-otp` `{ email, otp }` -> `200 { success, message }`
  - `POST /api/auth/reset-password` `{ email, otp, mat_khau_moi, xac_nhan_mat_khau? }` -> `200 { success, message }`
- **[Lỗi tồn đọng]:** Không có.
- **[Nhiệm vụ chính xác cho Ca tiếp theo]:** Thực hiện **Tính năng 1** — Cổng thanh toán PayOS API + Đối soát định kỳ bằng API (`PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`) sau khi người dùng cung cấp/cấu hình key PayOS.

### Ca 12 — [Tính năng 1] Cổng thanh toán PayOS API + Đối soát định kỳ (2026-12-08)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra thực tế với PayOS API thật (PASS).
- **[File đã tạo/sửa]:**
  - `backend/.env` & `backend/.env.example` (cấu hình đầy đủ `PAYOS_BASE_URL`, `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_RETURN_URL`, `PAYOS_CANCEL_URL`, `PAYOS_RECONCILE_INTERVAL_MS`)
  - `backend/services/payosService.js` (tạo link PayOS `POST /v2/payment-requests` có ký HMAC-SHA256, kiểm tra trạng thái `GET /v2/payment-requests/{orderCode}`, xác thực webhook `verifyPayosWebhookSignature` dùng `timingSafeEqual`, job đối soát định kỳ `sweepPayosPendingPayments` & `startPayosReconcileCron` với mutex chống chạy chồng)
  - `backend/controllers/paymentGatewayController.js` & `backend/routes/thanhToanRoutes.js` (nối PayOS vào `POST /api/thanh-toan/:id/khoi-tao-cong`, đồng bộ `GET /api/thanh-toan/:id/trang-thai-cong?sync=1`, thêm `POST /api/thanh-toan/gateway/payos-webhook`, `GET /api/thanh-toan/gateway/payos-return`, `GET /api/thanh-toan/gateway/payos-cancel`, `POST /api/thanh-toan/gateway/payos-doi-soat` chỉ `admin`)
  - `backend/server.js` (khởi động `startPayosReconcileCron()` cùng `startDepositExpiryCron()`)
  - `public/index.html` & `public/assets/js/app.js` (thêm `#modal-gateway` hiển thị link PayOS, mã VietQR tài khoản ảo PayOS, tự động polling trạng thái 4.5s, nút kiểm tra ngay & mô phỏng Sandbox; gắn nút `💳 Thanh toán PayOS` ở biên lai & Account Hub; xử lý query `?payment_status=...`)
  - `public/assets/js/admin.js` (thêm nút `🔄 Đối soát PayOS ngay` trong mục `Đặt cọc & Thanh toán`)
- **[API/DB Schema hiện tại]:**
  - Lưu mã tham chiếu PayOS `PAYOS-<orderCode>` vào `thanh_toan.ma_giao_dich` (giữ nguyên schema & trigger SQL).
  - `POST /api/thanh-toan/:id/khoi-tao-cong` -> trả thêm `payos` (`ok`, `checkoutUrl`, `qrCode`, `orderCode`, `bin`, `accountNumber`) và `vietqr` (ảnh QR từ tài khoản ảo PayOS hoặc fallback).
  - `POST /api/thanh-toan/gateway/payos-webhook` -> xác thực chữ ký PayOS Checksum Key, đối soát `reconcilePayment` idempotent.
  - `POST /api/thanh-toan/gateway/payos-doi-soat` (Admin) -> quét các `thanh_toan` `cho_thanh_toan` có `PAYOS-%` qua PayOS API.
- **[Kiểm tra]:** Tạo link thanh toán PayOS thật thành công (`pay.payos.vn/web/...`, `bin: 970418`, `accountNumber: V3CAS8981080206`), đồng bộ trạng thái `PENDING` -> `CANCELLED` thật qua PayOS API (`test_payos_live.js` PASS), test webhook & đối soát định kỳ (`test_feature1_payos.js` PASS), UI Chrome headless CDP (`ui_cdp_test_f1.js` PASS, 0 lỗi console), `verifyEndToEnd.js` PASS, `checkDatabaseIntegrity.js` PASS.
- **[Lỗi tồn đọng]:** Không có.
- **[Trạng thái dự án]:** **Hoàn thành 12/12 tính năng (10/10 Giai đoạn 1 + 2/2 Giai đoạn 2).** Đã đẩy mã nguồn lên GitHub `https://github.com/mynameSauSoc/MotoVN` (nhánh `main`).

### Ca 12b — Tách biệt Email người nhận (`email_nhan`) & Đẩy GitHub (2026-12-08)
- **[Trạng thái]:** Hoàn thành & Đã kiểm tra (PASS).
- **[File đã tạo/sửa]:**
  - `database.sql`, `backend/models/DonHang.js`, `backend/models/DatCoc.js`, `backend/models/ThanhToan.js` (thêm cột `email_nhan VARCHAR(190) NULL` trên MySQL cổng `3307`).
  - `backend/services/emailService.js` (`normalizeRecipientEmail`, `resolveTransactionEmail` ưu tiên `payment.email_nhan -> order.email_nhan -> deposit.email_nhan -> account.email`).
  - `backend/services/paymentReconcileService.js`, `backend/controllers/thanhToanController.js`, `backend/controllers/thanhToanTraGopController.js`, `backend/controllers/datCocWriteController.js`, `backend/controllers/donHangController.js`, `backend/controllers/paymentGatewayController.js`, `public/assets/js/app.js` (lưu & cho phép chỉnh sửa `email_nhan` cả lúc checkout lẫn trong modal cổng thanh toán `#modal-gateway`).
  - `.gitignore` (chặn đẩy `.env`, `node_modules/`, `backend/mailoutput/`, `backend/uploads/`, `public/uploads/` lên GitHub).
- **[Kiểm tra]:** `test_cross_email.js` PASS, `test_feature1_payos.js` PASS (`payos_code=ok`), `ui_cdp_test_f1.js` PASS, `checkDatabaseIntegrity.js` PASS.

---

## Giai đoạn 3 — Chuẩn bị Deploy Production (Pre-Deploy Checklist)

### 3.1. Gia cố mã nguồn trước khi mở Public
- [ ] **Express & Proxy (`backend/server.js`):** Thêm `app.set('trust proxy', 1)` để `createRateLimiter` đọc đúng IP thật qua Nginx/Cloudflare; giới hạn `cors({ origin })` theo biến môi trường `CORS_ORIGINS` thay vì mở `*`.
- [ ] **Bảo vệ Preview Email (`backend/routes/emailRoutes.js`):** Gắn `requireAuth` + kiểm tra quyền sở hữu / `admin` / `nhan_vien` cho `GET /api/email/preview/:filename` (hoặc tắt preview HTML trên Production).
- [ ] **Ẩn nút tài khoản mẫu (`public/index.html`, `public/admin.html`):** Ẩn nút điền nhanh tài khoản demo khi chạy môi trường Production (`NODE_ENV=production` hoặc cờ cấu hình từ `/api/cai-dat`).
- [ ] **Đóng gói chạy Production:** Xác nhận `backend/package.json` có script `"start": "node server.js"` và chuẩn bị cấu hình `pm2` / systemd / Dockerfile (chạy **1 instance duy nhất** để cronjob & in-memory rate-limit/idempotency không xung đột).

### 3.2. Cấu hình môi trường & Bảo mật Production (`.env` trên Server)
- [ ] **Tắt Sandbox thanh toán:** Đặt `PAYMENT_SANDBOX_MODE=false` và `NODE_ENV=production`.
- [ ] **Xoay mới toàn bộ bí mật (Rotate Secrets):**
  - Tạo mới `JWT_SECRET` ngẫu nhiên ≥ 64 ký tự.
  - Tạo user MySQL riêng cho ứng dụng với mật khẩu mạnh (không dùng `root` rỗng).
  - Xoay mới **Gmail App Password** và **PayOS API Key / Checksum Key** (do các key thử nghiệm đã từng dùng trong phiên dev).
- [ ] **Cập nhật URL Domain HTTPS thật:**
  - `APP_BASE_URL=https://<domain>`
  - `PAYOS_RETURN_URL=https://<domain>/api/thanh-toan/gateway/payos-return`
  - `PAYOS_CANCEL_URL=https://<domain>/api/thanh-toan/gateway/payos-cancel`
  - `CORS_ORIGINS=https://<domain>`
- [ ] **Cấu hình PayOS Webhook:** Vào `my.payos.vn` → Kênh thanh toán → cài đặt **Webhook URL** = `https://<domain>/api/thanh-toan/gateway/payos-webhook` và bấm kiểm tra xác nhận kết nối `200 OK`.

### 3.3. Dữ liệu & Hạ tầng triển khai
- [ ] **Import Database:** Import [database.sql](file:///c:/Users/LENOVO/Downloads/v2_auto/database.sql) vào MySQL/MariaDB Production (kiểm tra đủ 23+ bảng, triggers, constraints bằng `node backend/scripts/checkDatabaseIntegrity.js`).
- [ ] **Dọn tài khoản mẫu:** Khóa/xóa `admin@gmail.com`, `nhanvien@gmail.com`, `khach@gmail.com`, `khach.test@gmail.com`, `admin.test@gmail.com`; tạo tài khoản Admin & Nhân viên thật bằng mật khẩu mạnh.
- [ ] **Lưu trữ bền vững & Backup:** Gắn thư mục lưu trữ cố định (persistent volume) cho `public/uploads/bikes/` và `backend/uploads/docs/`; thiết lập lịch backup MySQL tự động hàng ngày (`mysqldump`).
- [ ] **HTTPS / SSL:** Cài SSL (Let's Encrypt / Cloudflare SSL) ép chuyển hướng `HTTP -> HTTPS`.

---

## Giai đoạn 4 — Kiểm thử Sau Deploy (Post-Deploy Smoke & UAT Checklist)

### 4.1. Kiểm tra Hạ tầng & API cơ bản
- [ ] Truy cập `https://<domain>/api/health` trả `200 { success: true }`, kết nối DB ổn định.
- [ ] Truy cập `https://<domain>/` và `https://<domain>/admin.html` tải đủ CSS/JS/ảnh, chứng chỉ HTTPS xanh, **0 lỗi** trong DevTools Console & Network.
- [ ] Kiểm tra `PAYMENT_SANDBOX_MODE=false`: nút *"Mô phỏng PayOS OK (Sandbox)"* **không hiển thị** và gọi trực tiếp `POST /api/thanh-toan/gateway/sandbox-confirm` trả `403`.
- [ ] Kiểm tra `GET /api/email/preview/...` không thể truy cập trái phép khi chưa đăng nhập.

### 4.2. Kiểm thử Luồng Khách hàng (End-to-End trên Production)
- [ ] **Đăng ký / Đăng nhập / Refresh / Đăng xuất:** Đăng ký tài khoản thật → kiểm tra nhận JWT + Refresh Token → Đăng xuất → xác nhận token cũ bị từ chối (`401`).
- [ ] **Quên mật khẩu qua Gmail OTP:** Yêu cầu OTP tới Gmail thật → nhận được email OTP 6 số trong hộp thư → nhập sai thử kiểm tra đếm số lần → nhập đúng đặt lại mật khẩu → đăng nhập thành công bằng mật khẩu mới.
- [ ] **Giá lăn bánh & Voucher:** Xem chi tiết xe → đổi tỉnh/TP kiểm tra thuế trước bạ/biển số/TNDS → áp dụng voucher ở giỏ hàng.
- [ ] **Checkout + Email người nhận khác tài khoản đăng nhập:** Đặt đơn và nhập `Email nhận hóa đơn & biên lai` là một Gmail khác → xác nhận email đặt đơn gửi đúng địa chỉ đó.
- [ ] **Thanh toán PayOS thật & Đối soát:** Mở modal PayOS → sinh link `pay.payos.vn` & QR BIDV thật → test quét chuyển khoản thật 1 giao dịch giá trị nhỏ (vd 2.000–5.000đ trên sản phẩm test) → xác nhận **PayOS Webhook** tự động chuyển `thanh_toan` sang `thanh_cong`, gửi biên lai về đúng `email_nhan`, và nút **🔄 Đối soát PayOS ngay** hoạt động không lỗi.
- [ ] **Hồ sơ trả góp & Chứng từ PDF:** Đặt đơn trả góp → upload ảnh CCCD/thu nhập (kiểm tra file riêng tư trả `401` nếu mở trực tiếp không token) → xuất PDF hóa đơn/phiếu cọc không lỗi font tiếng Việt.

### 4.3. Kiểm thử Luồng Quản trị & Phân quyền (Admin / Nhân viên)
- [ ] **RBAC Nhân viên:** Đăng nhập tài khoản `nhan_vien` → xác nhận chỉ thao tác được kho/ảnh/tiến độ đơn/thẩm định/lái thử/CSKH của chi nhánh được gán; bị chặn `403` với cài đặt thương hiệu, phân quyền tài khoản, xuất Excel doanh thu.
- [ ] **Upload ảnh thật:** Admin upload ảnh xe mới → hiển thị đúng trên trang chủ và tồn tại sau khi restart server (`pm2 restart`).
- [ ] **Báo cáo Excel & Cronjob:** Xuất 3 file `.xlsx` (doanh thu, tồn kho, công nợ) mở bình thường trên Excel; kiểm tra log server sau 5–10 phút xác nhận cronjob hủy cọc quá hạn & đối soát PayOS chạy êm không rò rỉ bộ nhớ.
- [ ] **Dọn dữ liệu test sau UAT:** Xóa sản phẩm/đơn test giá trị nhỏ, chạy lại `node backend/scripts/checkDatabaseIntegrity.js` xác nhận `PASS - KHONG PHAT HIEN BAN GHI MO COI`.
