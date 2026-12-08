---
preset: hust
school: ĐẠI HỌC BÁCH KHOA HÀ NỘI
faculty: VIỆN ĐÀO TẠO LIÊN TỤC
doc_type: ĐỒ ÁN TỐT NGHIỆP
title: Website bán xe máy
authors: XXXXXX - MSSV: XXXXXX; XXXXXX - MSSV: XXXXXX
major: Ngành Công nghệ thông tin
advisor: XXXXXX
department: Viện Đào Tạo Liên Tục
date: HÀ NỘI, 12/2026
---

# Đề tài tốt nghiệp

**Tên đề tài:** Website bán xe máy.

**Sinh viên thực hiện:**

1. Họ và tên: XXXXXX — MSSV: XXXXXX
2. Họ và tên: XXXXXX — MSSV: XXXXXX

**Giảng viên hướng dẫn:** XXXXXX

**Đơn vị quản lý:** Viện Đào Tạo Liên Tục — Đại học Bách Khoa Hà Nội.

**Mục tiêu và nội dung chính của đồ án:**

- Khảo sát quy trình kinh doanh xe máy đa chi nhánh và xây dựng mô hình cơ sở dữ liệu quan hệ bảo đảm tính toàn vẹn tồn kho theo từng số khung (`xe_cu_the`), quy trình đặt cọc giữ xe 10% có thời hạn, mua trả thẳng và mua trả góp theo dư nợ giảm dần.
- Xây dựng hệ thống máy chủ RESTful API bằng Node.js, Express và Sequelize ORM kết hợp MySQL/MariaDB cùng các cơ chế bảo mật JWT, Refresh Token Rotation, thu hồi token, giới hạn tần suất truy cập và kiểm soát phân quyền theo vai trò (`khach_hang`, `nhan_vien`, `admin`).
- Xây dựng giao diện người dùng và cổng quản trị bằng HTML5, Tailwind CSS và Vanilla JavaScript ES6+ Modules theo mô hình White-label; tích hợp cổng thanh toán trực tuyến PayOS API (VietQR, Webhook, đối soát định kỳ), dịch vụ Gmail SMTP (khôi phục mật khẩu OTP, biên lai giao dịch tách biệt tài khoản đăng nhập và email người nhận), thẩm định hồ sơ trả góp, tính giá lăn bánh thực tế và xuất chứng từ PDF/Excel.
- Triển khai kiểm thử tích hợp đầu-cuối, kiểm thử trên trình duyệt thực tế, kiểm tra toàn vẹn cơ sở dữ liệu và chuẩn bị quy trình gia cố triển khai lên môi trường vận hành.

> Hà Nội, ngày ..... tháng ..... năm 2026 — Xác nhận của Giảng viên hướng dẫn: .....................................................

# Lời cảm ơn

Trong quá trình nghiên cứu và thực hiện đồ án tốt nghiệp với đề tài **Website bán xe máy**, nhóm sinh viên đã nhận được nhiều sự hướng dẫn chuyên môn và hỗ trợ tận tình từ quý Thầy, Cô tại **Viện Đào Tạo Liên Tục — Đại học Bách Khoa Hà Nội**.

Trước hết, nhóm xin gửi lời cảm ơn chân thành đến Giảng viên hướng dẫn **XXXXXX** đã định hướng phương pháp tiếp cận bài toán nghiệp vụ kinh doanh xe máy, góp ý kiến trúc hệ thống và rà soát tài liệu báo cáo. Nhóm cũng trân trọng cảm ơn quý Thầy, Cô giảng dạy trong suốt khóa học đã truyền đạt nền tảng kiến thức vững chắc về cơ sở dữ liệu, công nghệ phần mềm và phát triển ứng dụng web.

Cuối cùng, nhóm cảm ơn gia đình và bạn bè đã đồng hành, hỗ trợ kiểm thử thực tế để hệ thống hoàn thiện và ổn định.

# Tóm tắt nội dung đồ án

Đồ án giải quyết bài toán xây dựng hệ thống thương mại điện tử và quản lý bán xe máy đa chi nhánh theo mô hình **Full-stack** (`MotoVN`), đáp ứng đầy đủ nhu cầu của ba nhóm người dùng: Khách hàng, Nhân viên chi nhánh và Quản trị viên. Khác với website bán lẻ thông thường, bài toán kinh doanh xe máy đòi hỏi quản lý chính xác từng chiếc xe theo số khung, số máy (`xe_cu_the`), hỗ trợ đặt cọc giữ xe 10% có tự động hủy khi quá hạn, tính giá lăn bánh thực tế theo khu vực và xử lý hợp đồng trả góp theo dư nợ giảm dần (trả trước 10%–50%, lãi suất 8%/năm).

Hệ thống được xây dựng trên nền tảng **Node.js + Express + Sequelize + MariaDB/MySQL** kết hợp giao diện **HTML5 + Tailwind CSS + Vanilla JavaScript ES6+ Modules** theo kiến trúc White-label. Về kết nối dịch vụ thực tế, hệ thống tích hợp **PayOS REST API v2** (tạo liên kết thanh toán, mã QR VietQR BIDV, xác thực Webhook chữ ký HMAC-SHA256 và tác vụ đối soát định kỳ) cùng **Gmail SMTP** phục vụ cấp mã OTP khôi phục mật khẩu và gửi biên lai giao dịch theo địa chỉ email người nhận tùy chọn (`email_nhan`), tách biệt với tài khoản đăng nhập.

Kết quả kiểm thử tích hợp API, kiểm thử giao diện trên trình duyệt Chrome Headless, kiểm thử gửi OTP Gmail thực tế, tạo liên kết PayOS thực tế và kiểm tra toàn vẹn cơ sở dữ liệu đều đạt yêu cầu, không phát sinh bản ghi mồ côi. Sản phẩm sẵn sàng phục vụ trình diễn nghiệm thu và có lộ trình gia cố cấu hình rõ ràng để triển khai lên môi trường vận hành thực tế.

> Chữ ký sinh viên thực hiện: ........................................... / ...........................................

# Mục lục

# Danh mục hình vẽ

# Danh mục bảng biểu

# Danh mục thuật ngữ và từ viết tắt

Table: Bảng giải thích các thuật ngữ và từ viết tắt sử dụng trong đồ án
| Thuật ngữ / Viết tắt | Tên đầy đủ / Ý nghĩa |
|---|---|
| API | Application Programming Interface — Giao diện lập trình ứng dụng |
| CRUD | Create, Read, Update, Delete — Bốn thao tác dữ liệu cơ bản |
| DTI | Debt-to-Income — Tỷ lệ tổng nghĩa vụ trả nợ trên thu nhập hàng tháng |
| ERD | Entity-Relationship Diagram — Sơ đồ thực thể liên kết |
| HMAC-SHA256 | Hash-based Message Authentication Code dùng hàm băm SHA-256 |
| JWT | JSON Web Token — Chuẩn mã thông báo xác thực không trạng thái |
| ORM | Object-Relational Mapping — Ánh xạ đối tượng - quan hệ (Sequelize) |
| OTP | One-Time Password — Mã xác thực dùng một lần |
| RBAC | Role-Based Access Control — Kiểm soát truy cập dựa trên vai trò |
| SMTP | Simple Mail Transfer Protocol — Giao thức truyền tải thư điện tử |
| TNDS | Trách nhiệm dân sự (Bảo hiểm bắt buộc xe cơ giới) |
| UML | Unified Modeling Language — Ngôn ngữ mô hình hóa thống nhất |
| VietQR / PayOS | Chuẩn mã QR chuyển khoản liên ngân hàng và cổng thanh toán PayOS |

# Tổng quan đề tài

## Bối cảnh và lý do chọn đề tài

Trong hoạt động phân phối xe máy chính hãng hiện nay, khách hàng có nhu cầu tra cứu thông số kỹ thuật, so sánh các phiên bản xe xăng và xe điện, dự toán chi phí lăn bánh theo địa phương, lựa chọn phương án trả góp và đặt cọc giữ xe trực tuyến trước khi tới showroom. Tuy nhiên, phần lớn các trang giới thiệu xe hiện có chỉ dừng ở mức trưng bày thông tin tĩnh hoặc biểu mẫu liên hệ đơn giản, chưa liên kết chặt chẽ với tồn kho thực tế theo từng số khung, số máy tại mỗi chi nhánh.

Bên cạnh bài toán giao diện bán hàng, đội ngũ vận hành cửa hàng còn gặp nhiều khó khăn khi đối soát tiền đặt cọc thủ công, theo dõi hạn giữ xe để giải phóng xe tồn khi khách quá hạn thanh toán, thẩm định hồ sơ vay trả góp, theo dõi công nợ từng kỳ và tổng hợp báo cáo doanh thu. Ngoài ra, một kịch bản thực tế phổ biến là người lớn tuổi sử dụng tài khoản đăng nhập cá nhân để đặt xe nhưng cần gửi hóa đơn, biên lai thanh toán về địa chỉ email của con cái hoặc người thân để theo dõi. Xuất phát từ các yêu cầu thực tiễn này, nhóm lựa chọn đề tài **Website bán xe máy** nhằm xây dựng giải pháp hoàn chỉnh từ cơ sở dữ liệu, máy chủ nghiệp vụ đến giao diện người dùng.

## Mục tiêu của đề tài

Mục tiêu tổng quát của đồ án là thiết kế và cài đặt hoàn chỉnh hệ thống thương mại điện tử và quản lý bán xe máy đa chi nhánh **MotoVN** đáp ứng đồng bộ cả nghiệp vụ khách hàng lẫn quy trình quản trị nội bộ. Các mục tiêu cụ thể bao gồm:

1. Xây dựng cơ sở dữ liệu quan hệ chuẩn hóa trên MySQL/MariaDB bảo đảm toàn vẹn dữ liệu giao dịch tài chính bằng ràng buộc `CHECK`, cột sinh tự động (`GENERATED COLUMN`) và `TRIGGER` khóa giữ xe theo từng số khung (`xe_cu_the`).
2. Xây dựng hệ thống máy chủ API an toàn bằng Node.js/Express, hỗ trợ phân quyền 3 vai trò (`khach_hang`, `nhan_vien` theo chi nhánh `ma_cua_hang`, `admin`), cơ chế Refresh Token xoay vòng, thu hồi JWT qua `token_blacklist` và khôi phục mật khẩu bằng mã OTP qua Gmail SMTP.
3. Tích hợp cổng thanh toán trực tuyến **PayOS API** (tạo liên kết và QR VietQR, xác thực Webhook chữ ký HMAC-SHA256, đối soát định kỳ tự động) kết hợp cơ chế tự động hủy đơn đặt cọc quá hạn và tách biệt email người nhận biên lai (`email_nhan`) khỏi email đăng nhập.
4. Xây dựng giao diện cửa hàng và trang quản trị trực quan bằng Vanilla JavaScript ES6+ Modules, hỗ trợ tính giá lăn bánh thực tế, áp dụng mã giảm giá (Voucher), thẩm định hồ sơ trả góp, upload ảnh thật và xuất chứng từ PDF/Excel.

## Phạm vi và đối tượng sử dụng

Hệ thống phục vụ ba đối tượng người dùng chính với phạm vi chức năng được kiểm soát chặt chẽ:

- **Khách vãng lai và Khách hàng (`khach_hang`):** tìm kiếm gợi ý tức thì, lọc và so sánh xe, tính giá lăn bánh, ước tính trả góp, giữ giỏ hàng ngay cả khi chưa đăng nhập, đặt cọc 10% hoặc mua thẳng/trả góp, thanh toán qua PayOS, nộp hồ sơ thẩm định và tải chứng từ PDF.
- **Nhân viên chi nhánh (`nhan_vien`):** quản lý tồn kho xe cụ thể theo chi nhánh được phân công, tải ảnh xe, xử lý tiến độ đơn hàng (không được hủy đơn trái phép), thẩm định hồ sơ trả góp, duyệt lịch lái thử và hỗ trợ khách hàng trực tuyến.
- **Quản trị viên (`admin`):** toàn quyền quản trị danh mục, cửa hàng, chương trình khuyến mãi, phân quyền tài khoản, đối soát giao dịch PayOS, quét cọc quá hạn, xuất báo cáo Excel tổng hợp và cấu hình thương hiệu White-label.

## Phương pháp thực hiện và bố cục báo cáo

Nhóm áp dụng quy trình phát triển lặp theo từng phân hệ độc lập: khảo sát nghiệp vụ và thiết kế lược đồ cơ sở dữ liệu trước, chuẩn hóa hợp đồng RESTful API, sau đó cài đặt đồng bộ Backend và Frontend, kết hợp kiểm thử tự động đầu-cuối (API integration test), kiểm thử trình duyệt không giao diện (Chrome Headless CDP) và kiểm tra tính toàn vẹn dữ liệu sau mỗi giai đoạn.

Nội dung báo cáo được trình bày theo cấu trúc chuẩn gồm bốn chương chuyên môn cùng phần Kết luận: **Chương 1** giới thiệu tổng quan đề tài; **Chương 2** trình bày cơ sở lý thuyết, công nghệ và mô hình toán học nghiệp vụ; **Chương 3** phân tích yêu cầu và thiết kế hệ thống theo chuẩn UML; **Chương 4** trình bày kết quả triển khai, kiểm thử và gia cố triển khai thực tế; và phần **Kết luận** tổng kết kết quả cùng hướng phát triển.

# Cơ sở lý thuyết và công nghệ sử dụng

## Kiến trúc máy chủ Node.js, Express và Sequelize ORM

**Node.js** là môi trường thực thi JavaScript phía máy chủ xây dựng trên nhân V8 với kiến trúc hướng sự kiện và vào/ra bất đồng bộ (Non-blocking I/O), phù hợp cho các hệ thống web xử lý đồng thời nhiều yêu cầu API và kết nối dịch vụ bên thứ ba [1]. Trên nền Node.js, framework **Express 4** được sử dụng để tổ chức các nhóm định tuyến RESTful API, tích hợp chuỗi middleware kiểm tra bảo mật, xác thực danh tính và xử lý tải tệp đa phần (`multipart/form-data` thông qua thư viện `multer`).

Lớp truy cập dữ liệu sử dụng **Sequelize 6 ORM** kết nối tới cơ sở dữ liệu **MariaDB/MySQL** (cổng `3307` trong môi trường phát triển). Thay vì dùng tính năng tự động đồng bộ lược đồ của ORM, hệ thống ánh xạ chính xác các bảng từ tệp đặc tả DDL thuần (`database.sql`) nhằm giữ nguyên toàn bộ khóa ngoại ghép, ràng buộc kiểm tra (`CHECK`), cột sinh tự động (`STORED GENERATED`) và `TRIGGER` nghiệp vụ ở tầng cơ sở dữ liệu, đồng thời sử dụng giao dịch cơ sở dữ liệu (`sequelize.transaction`) kèm khóa bi quan (`LOCK.UPDATE`) cho mọi thao tác giữ xe và đối soát tiền.

## Giao diện Vanilla JavaScript ES6+ Modules và White-label CSS

Lớp giao diện phía trình khách được xây dựng bằng **HTML5**, **Tailwind CSS** và **Vanilla JavaScript chuẩn ES6+ Modules** (`import` / `export`) [2]. Việc không phụ thuộc vào các framework SPA nặng hoặc quy trình đóng gói phức tạp giúp mã nguồn gọn nhẹ, tốc độ tải nhanh và dễ dàng bảo trì lâu dài. Tầng giao tiếp API (`api.js`), quản lý giỏ hàng cục bộ (`cart.js`), giao diện cửa hàng (`app.js`) và giao diện quản trị (`admin.js`) được tách thành các mô-đun riêng biệt.

Mô hình **White-label** cho phép thay đổi nhận diện thương hiệu (tên cửa hàng, slogan, màu chủ đạo Hex, hotline, địa chỉ, thông điệp hero và nhãn nút hành động) từ bảng cấu hình `cai_dat`. Khi khởi động, trình duyệt nhận cấu hình qua API công khai và cập nhật trực tiếp các biến CSS tùy biến (`--brand-primary`, `--brand-primary-hover`, `--brand-primary-soft`) trên phần tử gốc tài liệu.

## Cơ chế bảo mật và kiểm soát truy cập

Hệ thống áp dụng nhiều lớp bảo vệ cho cả quá trình xác thực lẫn giao dịch tài chính:

- **Xác thực JWT và Refresh Token Rotation:** Khi đăng nhập, máy chủ cấp Access Token chuẩn **JSON Web Token (JWT)** thuật toán `HS256` có thời hạn `2 giờ` kèm định danh duy nhất `jti`, đồng thời cấp Refresh Token ngẫu nhiên `48 byte` lưu dạng băm `SHA-256` trong bảng `refresh_tokens` (hiệu lực `7 ngày`) [3]. Mỗi lần làm mới phiên (`POST /api/auth/refresh`), Refresh Token cũ bị thu hồi ngay lập tức và cấp cặp token mới; khi đăng xuất hoặc đổi/đặt lại mật khẩu, `jti` hiện tại được đưa vào bảng `token_blacklist` để vô hiệu hóa tức thì.
- **Mật khẩu và OTP khôi phục tài khoản:** Mật khẩu người dùng được băm bằng thuật toán `bcryptjs` (cost factor `12`). Mã OTP đặt lại mật khẩu gồm 6 chữ số sinh ngẫu nhiên an toàn (`crypto.randomInt`), lưu dưới dạng mã xác thực `HMAC-SHA256` trong bảng `password_reset_otps` (hạn `10 phút`, thời gian chờ gửi lại `60 giây`, tự động khóa OTP sau `5` lần nhập sai) và kiểm tra bằng phép so sánh hằng thời gian `crypto.timingSafeEqual`.
- **Chống tấn công giao dịch và phân quyền RBAC:** Hệ thống bổ sung tiêu đề bảo mật HTTP (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), bộ giới hạn tần suất theo IP (`createRateLimiter`), cơ chế chống gửi trùng giao dịch qua header `Idempotency-Key` và kiểm tra magic bytes (đối chiếu phần đầu tệp nhị phân thực tế PNG/JPEG/WEBP) khi tải ảnh xe hoặc hồ sơ CCCD.

## Tích hợp cổng thanh toán PayOS API và Gmail SMTP

Cổng thanh toán **PayOS REST API v2** cho phép tạo liên kết thanh toán và mã QR VietQR động gắn trực tiếp với tài khoản ngân hàng đã liên kết của đơn vị bán hàng. Mọi yêu cầu tạo liên kết đều được ký bằng khóa bí mật `PAYOS_CHECKSUM_KEY` theo chuẩn sắp xếp khóa chữ cái `HMAC-SHA256`. Khi khách hàng chuyển khoản thành công, hệ thống hỗ trợ đồng thời hai kênh cập nhật: nhận thông báo đẩy tức thì qua **PayOS Webhook** (có kiểm tra chữ ký và đối chiếu khớp số tiền) và cơ chế **đối soát chủ động/định kỳ** gọi `GET /v2/payment-requests/{orderCode}` nhằm bảo đảm không bỏ sót giao dịch ngay cả khi máy chủ chạy nội bộ không có Webhook công khai.

Dịch vụ thư điện tử sử dụng thư viện **Nodemailer** kết nối **Gmail SMTP** (cổng `587`, TLS) thông qua mật khẩu ứng dụng (App Password). Để ngăn việc gửi thư nhầm ra ngoài khi chạy kiểm thử bằng các địa chỉ miền nội bộ (`.local`, `.test`), lớp `emailService.js` tự động lọc và chỉ lưu bản xem trước nội bộ cho các miền thử nghiệm, đồng thời che mã OTP (`******`) trong tệp nhật ký lưu đĩa.

## Mô hình toán học nghiệp vụ tài chính

Các công thức tài chính được cài đặt thống nhất tuyệt đối giữa Backend và Frontend nhằm bảo đảm không sai lệch khi đối chiếu với ràng buộc của MySQL. Với giá bán niêm yết $P$ (đơn vị: VND) và số tiền giảm giá voucher $V \ge 0$, giá trị đơn hàng sau khuyến mãi $P_{\text{sau}}$ và số tiền đặt cọc giữ xe $D$ được tính theo (2.1) và (2.2):

$$ P_{\text{sau}} = \max(100000,\; P - V) $$ {#eq}

$$ D = \text{round}(0{,}10 \cdot P) $$ {#eq}

Đối với hình thức mua trả góp có tỷ lệ trả trước $r \in [10, 50]$ (%), kỳ hạn $N$ tháng và lãi suất năm $i = 8\%$, số tiền trả trước $T_{\text{trước}}$ và dư nợ gốc ban đầu $B_0$ được xác định theo (2.3) và (2.4):

$$ T_{\text{trước}} = \text{round}\left(\frac{P_{\text{sau}} \cdot r}{100}\right) $$ {#eq}

$$ B_0 = P_{\text{sau}} - T_{\text{trước}} $$ {#eq}

Tại kỳ thứ $k = 1, 2, \dots, N$, tiền gốc $G_k$, tiền lãi $L_k$ tính theo dư nợ giảm dần và tổng tiền phải đóng $M_k$ được xác định theo (2.5) và (2.6):

$$ G_k = \begin{cases} \lfloor B_0 / N \rfloor, & k < N \\ B_{k-1}, & k = N \end{cases} $$ {#eq}

$$ L_k = \text{round}\left(B_{k-1} \cdot \frac{0{,}08}{12}\right), \quad M_k = G_k + L_k, \quad B_k = B_{k-1} - G_k $$ {#eq}

Đối với công cụ **dự toán giá lăn bánh thực tế** (tham khảo theo Thông tư 60/2023/TT-BTC và Nghị định 67/2023/NĐ-CP), tổng chi phí lăn bánh $P_{\text{lăn bánh}}$ bao gồm giá xe, lệ phí trước bạ $F_{\text{tb}}$ ($5\%$ tại các thành phố trực thuộc trung ương và thành phố/thị xã thuộc tỉnh hoặc $2\%$ tại khu vực khác), lệ phí cấp biển số $F_{\text{biển}}$ theo bậc giá và bảo hiểm TNDS bắt buộc $F_{\text{bh}}$ ($60.500\text{ đ}$ đối với xe $\le 50\text{ cc}$ hoặc xe điện; $66.000\text{ đ}$ đối với xe trên $50\text{ cc}$):

$$ P_{\text{lăn bánh}} = P + F_{\text{tb}} + F_{\text{biển}} + F_{\text{bh}} $$ {#eq}

Trong quy trình **thẩm định hồ sơ trả góp**, chỉ số tỷ lệ nghĩa vụ trả nợ trên thu nhập hàng tháng ($\text{DTI}$) và điểm thẩm định tham chiếu $S_{\text{TD}} \in [0, 100]$ được tính theo (2.8) dựa trên tổng số tiền trả góp kỳ đầu $M_1$ và thu nhập hàng tháng khai báo $I_{\text{tháng}}$:

$$ \text{DTI} = \frac{M_1}{I_{\text{tháng}}} \times 100\% $$ {#eq}

# Phân tích và thiết kế hệ thống

## Phân tích yêu cầu và sơ đồ Use Case

Hệ thống phân tách rõ ràng các ca sử dụng theo ba vai trò nội bộ cùng hai hệ thống dịch vụ bên ngoài (`PayOS API`, `Gmail SMTP`). Hình 3.1 mô tả sơ đồ Use Case tổng quát theo chuẩn UML 2.5, trong đó nghiệp vụ đặt cọc/mua xe bao gồm (`<<include>>`) bước thanh toán và phát hành biên lai qua cổng thanh toán hoặc Email.

![Sơ đồ Use Case tổng quát hệ thống MotoVN chuẩn UML 2.5](images/uml_usecase.png){width=11.2}

Bảng 3.1 tổng hợp ma trận phân quyền truy cập các nhóm chức năng chính giữa Khách hàng, Nhân viên chi nhánh và Quản trị viên.

Table: Ma trận phân quyền chức năng theo vai trò người dùng
| Nhóm chức năng | Khách hàng | Nhân viên (`nhan_vien`) | Quản trị viên (`admin`) |
|---|---|---|---|
| Tra cứu xe, giá lăn bánh, so sánh, giỏ hàng | Toàn quyền | Xem công khai | Toàn quyền |
| Đặt cọc, mua xe, áp dụng Voucher, thanh toán PayOS | Toàn quyền (đơn của mình) | Không áp dụng | Toàn quyền |
| Quản lý danh mục Hãng / Dòng / Mẫu xe / Cửa hàng | Chỉ xem | Chỉ xem | Toàn quyền CRUD |
| Quản lý kho xe cụ thể (`xe_cu_the`) & upload ảnh | Không | Theo `ma_cua_hang` (không được xóa) | Toàn quyền CRUD |
| Xử lý tiến độ đơn hàng & Thẩm định trả góp | Nộp hồ sơ, xem đơn mình | Xử lý theo chi nhánh (không được hủy đơn) | Toàn quyền & Hủy đơn |
| Đối soát PayOS, Quét cọc quá hạn, Xuất Excel tổng | Không | Không | Toàn quyền |
| Phân quyền tài khoản & Cấu hình White-label | Không | Không | Toàn quyền |

## Thiết kế kiến trúc tổng thể

Hệ thống được tổ chức theo kiến trúc phân lớp 3 tầng (Client – Application Server – Data & External Services) như minh họa ở Hình 3.2. Tầng trình bày gửi các yêu cầu HTTP/JSON kèm Bearer JWT qua bộ bọc `api.js` (tự động gọi `/api/auth/refresh` khi gặp mã lỗi `401` và gắn `Idempotency-Key` khi chốt đơn). Tầng nghiệp vụ xử lý qua chuỗi middleware bảo mật trước khi điều phối tới 14 nhóm route, các lớp dịch vụ nghiệp vụ (`Domain Services`) và hai tác vụ nền (`depositExpiryService`, `payosService`) chạy định kỳ trong tiến trình máy chủ.

![Sơ đồ kiến trúc tổng thể 3 tầng của hệ thống MotoVN](images/arch_system.png){width=11.2}

## Thiết kế cơ sở dữ liệu

Cơ sở dữ liệu `v2_xe_may_` gồm 23 bảng quan hệ chặt chẽ được thiết kế nhằm loại bỏ triệt để tình trạng bán trùng một chiếc xe vật lý (mỗi chiếc tương ứng một số khung duy nhất trong `xe_cu_the`). Hình 3.3 trình bày mô hình thực thể liên kết (ERD) cho các nhóm bảng cốt lõi của hệ thống.

![Mô hình thực thể liên kết (ERD) các bảng cốt lõi trong cơ sở dữ liệu](images/erd_database.png){width=13.0}

Cơ chế toàn vẹn dữ liệu ở tầng MySQL/MariaDB dựa trên hai kỹ thuật trọng tâm:

- **Cột sinh tự động có ràng buộc duy nhất (`STORED GENERATED` + `UNIQUE`):** Trên bảng `dat_coc`, cột `ma_xe_dang_giu` chỉ nhận giá trị `ma_xe_cu_the` khi trạng thái đang hiệu lực (`cho_xac_nhan`, `da_xac_nhan`, `da_thanh_toan`), ngược lại là `NULL`; tương tự cột `ma_xe_dang_ban` trên `don_hang` và `ma_ky_da_thanh_toan` trên `thanh_toan`. Nhờ đặc tính cho phép nhiều giá trị `NULL` của khóa `UNIQUE` trong SQL, hệ thống ngăn chặn tuyệt đối việc hai khách hàng đặt cọc hoặc thanh toán trùng cùng một số khung/kỳ trả góp ở mức vật lý.
- **Tách biệt tài khoản đăng nhập và người nhận chứng từ (`email_nhan`):** Các bảng `dat_coc`, `don_hang` và `thanh_toan` cùng lưu trường `email_nhan VARCHAR(190)`. Khi tạo đơn hoặc cập nhật tại cổng thanh toán, hàm `resolveTransactionEmail()` ưu tiên lấy `email_nhan` của giao dịch, kế tiếp là của đơn hàng/phiếu cọc, và chỉ rơi về `email` của tài khoản đăng nhập khi không chỉ định email riêng.

Bảng 3.2 tóm tắt các nhóm bảng mở rộng được bổ sung ở phiên bản V2.

Table: Tóm tắt các bảng và cột bổ sung nâng cấp V2 trên cơ sở dữ liệu
| Bảng / Cột bổ sung | Mục đích nghiệp vụ | Ràng buộc chính |
|---|---|---|
| `refresh_tokens`, `token_blacklist` | Quản lý phiên đăng nhập an toàn, thu hồi JWT | `UNIQUE(token_hash)`, `UNIQUE(jti)`, FK `tai_khoan` |
| `password_reset_otps` | Lưu mã OTP 6 số dạng hash HMAC, đếm số lần thử sai | `FK(ma_tai_khoan)`, hạn dùng `het_han_luc` |
| `khuyen_mai` & cột `don_hang.ma_voucher` | Quản lý mã giảm giá theo `%` hoặc số tiền cố định | `UNIQUE(ma_voucher)`, kiểm tra hạn & số lượt |
| `ho_so_tham_dinh` | Lưu thông tin CCCD, thu nhập, điểm DTI, ngày hẹn nhận xe | `UNIQUE(ma_don_hang)`, lưu ảnh ngoài `public/` |
| `dat_coc.han_giu_xe` | Mốc thời gian hết hạn giữ xe để cronjob tự giải phóng | Index `(trang_thai, han_giu_xe)` |
| `email_nhan` (`don_hang`, `dat_coc`, `thanh_toan`) | Lưu email người nhận hóa đơn/biên lai độc lập tài khoản | Độ dài tối đa 190 ký tự, kiểm tra định dạng |

## Thiết kế các luồng xử lý và API trọng tâm

Hình 3.4 mô tả biểu đồ tuần tự (Sequence Diagram) cho kịch bản cốt lõi: khách hàng đăng nhập bằng một tài khoản, đặt mua xe với `email_nhan` là địa chỉ người thân, khởi tạo liên kết thanh toán PayOS API, nhận đối soát tự động (qua Webhook hoặc cronjob đồng bộ `GET /v2/payment-requests/{orderCode}`) và nhận biên lai qua Gmail SMTP.

![Biểu đồ tuần tự quy trình đặt hàng, thanh toán PayOS và gửi biên lai theo email nhận](images/uml_seq_payos.png){width=13.0}

Hình 3.5 trình bày lưu đồ thuật toán của hai quy trình tự động quan trọng: (a) quy trình cấp và xác thực mã OTP đặt lại mật khẩu qua Gmail SMTP (có thời gian chờ `60 giây` và khóa sau `5` lần nhập sai); (b) quy trình cronjob tự động quét và hủy đơn đặt cọc quá hạn nhằm giải phóng `xe_cu_the` về trạng thái sẵn bán (`con_ban`).

![Lưu đồ thuật toán khôi phục mật khẩu OTP và tự động hủy đặt cọc quá hạn](images/uml_act_otp_expiry.png){width=11.2}

Bảng 3.3 liệt kê các nhóm RESTful API tiêu biểu được chuẩn hóa trong hệ thống Backend.

Table: Danh sách các nhóm API chính của hệ thống MotoVN
| Nhóm API (Prefix) | Phương thức & Endpoint tiêu biểu | Chức năng chính |
|---|---|---|
| `/api/auth` | `POST /login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password`, `PUT /profile`, `/change-password` | Xác thực JWT, xoay vòng token, khôi phục OTP, hồ sơ cá nhân |
| `/api/xe-may`, `/api/xe-cu-the` | `GET /`, `GET /so-sanh`, `POST/PUT/DELETE` | Danh mục xe, lọc đa chiều, quản lý từng số khung theo chi nhánh |
| `/api/thanh-toan` | `POST /chot-gio-hang`, `/:id/khoi-tao-cong`, `/gateway/payos-webhook`, `/gateway/payos-doi-soat` | Chốt giỏ hàng nguyên tử, tạo link/QR PayOS, Webhook & đối soát |
| `/api/dat-coc`, `/api/don-hang` | `POST /`, `PATCH /:id/trang-thai`, `POST /quet-qua-han` | Đặt cọc 10%, xử lý đơn hàng, quét cọc quá hạn |
| `/api/khuyen-mai`, `/api/tham-dinh` | CRUD Voucher, `POST /kiem-tra`, `POST /upload`, `PATCH /:id/duyet` | Áp dụng mã giảm giá, nộp & duyệt hồ sơ trả góp, in phiếu hẹn |
| `/api/tien-ich`, `/api/xuat` | `GET /gia-lan-banh`, `POST /hinh-anh/upload`, `GET /pdf/*`, `GET /excel/*` | Tính giá lăn bánh, upload ảnh thật, xuất PDF & Excel `.xlsx` |

# Triển khai, kiểm thử và đánh giá hệ thống

## Môi trường triển khai và cấu trúc mã nguồn

Hệ thống được cài đặt và vận hành thử nghiệm trên môi trường Windows với **Node.js**, **MariaDB/MySQL (XAMPP cổng 3307)**, dịch vụ thư điện tử **Gmail SMTP** (`smtp.gmail.com:587`) và cổng thanh toán **PayOS API** (`https://api-merchant.payos.vn`). Mã nguồn được tổ chức rõ ràng thành thư mục `backend/` (chứa `config/`, `models/`, `controllers/`, `routes/`, `middlewares/`, `services/`, `scripts/`) và thư mục `public/` (chứa `index.html`, `admin.html`, `assets/css/`, `assets/js/`), đi kèm tệp đặc tả `database.sql` và kịch bản khởi động nhanh `start-local.bat`. Toàn bộ mã nguồn đã được quản lý phiên bản bằng Git (loại trừ tệp bí mật `.env` và thư mục tạm qua `.gitignore`) và đẩy lên kho lưu trữ GitHub.

## Kết quả giao diện và chức năng tiêu biểu

Hình 4.1 thể hiện giao diện trang chủ showroom với thanh tìm kiếm gợi ý tức thì, bộ nhận diện thương hiệu động White-label, trình chiếu mẫu xe nổi bật và khu vực lọc danh mục.

![Giao diện trang chủ và danh mục xe máy MotoVN](images/ui_hero.png){width=11.2}

Khi người dùng chọn xem một mẫu xe (Hình 4.2), hệ thống hiển thị tồn kho thực tế theo từng chi nhánh, bảng ước tính trả góp 10%–50% với lãi suất `8%/năm` và công cụ **Dự toán Giá lăn bánh thực tế** tự động tính lệ phí trước bạ, phí cấp biển số theo tỉnh/thành phố cùng bảo hiểm TNDS.

![Giao diện chi tiết xe kèm bộ tính trả góp và giá lăn bánh thực tế](images/ui_detail_onroad.png){width=11.2}

Ở chức năng khôi phục tài khoản (Hình 4.3), người dùng có thể yêu cầu gửi mã OTP 6 chữ số về hộp thư Gmail đã đăng ký, kèm cơ chế đếm ngược 60 giây trước khi yêu cầu gửi lại mã mới.

![Giao diện yêu cầu mã OTP khôi phục mật khẩu qua Gmail SMTP](images/ui_forgot_otp.png){width=11.2}

Sau khi chốt đơn hàng hoặc đặt cọc, cửa sổ thanh toán trực tuyến (Hình 4.4) gọi PayOS API sinh liên kết thanh toán (`pay.payos.vn`), hiển thị mã QR VietQR gắn tài khoản ngân hàng BIDV thực tế của đơn vị bán hàng, đồng thời cho phép kiểm tra hoặc chỉnh sửa **Email nhận biên lai thanh toán** độc lập với tài khoản đang đăng nhập và tự động cập nhật trạng thái giao dịch.

![Cửa sổ thanh toán PayOS API, mã QR VietQR và email nhận biên lai độc lập](images/ui_payos_modal.png){width=11.2}

Tại phân hệ quản trị (`admin.html`, Hình 4.5), Quản trị viên theo dõi tập trung các giao dịch thanh toán, thực hiện đối soát thủ công hoặc bấm **Đối soát PayOS ngay** để đồng bộ hàng loạt các giao dịch đang chờ, cũng như theo dõi hạn giữ xe và kích hoạt **Quét & Hủy cọc quá hạn** khi cần thiết.

![Giao diện quản trị đối soát thanh toán PayOS và quản lý phiếu đặt cọc](images/ui_admin_payments.png){width=11.2}

## Kết quả kiểm thử và chuẩn bị triển khai thực tế

Toàn bộ các phân hệ của hệ thống đã được kiểm thử bằng kịch bản tự động kết hợp kiểm thử giao diện trực quan trên trình duyệt Chrome Headless qua giao thức CDP. Bảng 4.1 tổng hợp kết quả nghiệm thu các hạng mục chính.

Table: Bảng tổng hợp kết quả kiểm thử hệ thống MotoVN
| Hạng mục kiểm thử | Kịch bản & Phạm vi kiểm tra | Kết quả đạt được |
|---|---|---|
| Kiểm thử toàn vẹn CSDL (`checkDatabaseIntegrity.js`) | Đối chiếu khóa ngoại các bảng `don_hang`, `dat_coc`, `thanh_toan`, `hop_dong_tra_gop`, `lich_tra_gop` | **PASS** — 0 bản ghi mồ côi |
| Cổng thanh toán PayOS API thực tế (`test_payos_live.js`) | Gọi `POST /v2/payment-requests`, đồng bộ `PENDING` → `CANCELLED` qua PayOS API thật | **PASS** — Sinh link `pay.payos.vn` & QR BIDV thành công |
| Bảo mật Webhook & Đối soát PayOS (`test_feature1_payos.js`) | Sai chữ ký (`401`), sai số tiền (`409`), đối soát idempotent (`200`), RBAC (`403`/`200`), cronjob mock | **PASS** — Toàn bộ kiểm tra bảo mật đạt |
| Khôi phục mật khẩu Gmail OTP (`test_feature5.js`) | Gửi Gmail SMTP thật, che OTP trên đĩa, cooldown `429`, khóa sau 5 lần sai, thu hồi Refresh Token | **PASS** — `mail_mode=smtp`, đăng nhập mật khẩu mới thành công |
| Tách tài khoản đăng nhập & `email_nhan` (`test_cross_email.js`) | Tài khoản phụ huynh đặt đơn/cọc, đổi `email_nhan` tại modal PayOS, đối soát Sandbox & bàn giao xe | **PASS** — 100% thư giao dịch gửi đúng về `email_nhan` |
| Kiểm thử giao diện trình duyệt (Chrome Headless CDP) | Mở trang bán hàng, modal Quên mật khẩu, modal PayOS, trang Admin (`ui_cdp_test_f1.js`, `f5`) | **PASS** — 0 lỗi Console, 0 lỗi JS Runtime |

Để chuyển giao từ môi trường phát triển sang vận hành trên Internet (Production), hệ thống đã bổ sung sẵn các cơ chế gia cố mã nguồn gồm: cấu hình `trust proxy` cho bộ giới hạn tần suất sau Reverse Proxy, lọc `CORS` theo danh sách miền `CORS_ORIGINS`, bảo vệ route xem trước Email HTML bằng xác thực JWT khi `NODE_ENV=production` và tự động ẩn nút điền tài khoản mẫu trên giao diện khi chạy thực tế. Quy trình cấu hình `.env` (tắt `PAYMENT_SANDBOX_MODE=false`, xoay bí mật, gắn PayOS Webhook HTTPS) và danh sách kiểm thử sau triển khai được chuẩn hóa chi tiết trong tài liệu `HANDOFF.md`.

# Kết luận

Đồ án **Website bán xe máy** đã hoàn thành toàn bộ các mục tiêu đặt ra ban đầu, giải quyết trọn vẹn bài toán kinh doanh và vận hành showroom xe máy đa chi nhánh từ tầng cơ sở dữ liệu, dịch vụ máy chủ đến giao diện người dùng. Toàn bộ 12 nhóm tính năng nâng cao cùng yêu cầu tách biệt tài khoản đăng nhập và email người nhận chứng từ đều đã được cài đặt đồng bộ và kiểm chứng thông qua các kịch bản kiểm thử tự động, kiểm thử kết nối dịch vụ thực tế (PayOS API, Gmail SMTP) và kiểm thử trình duyệt.

Về mặt thực tiễn, hệ thống bảo đảm tính chính xác cao trong các nghiệp vụ tài chính nhạy cảm như khóa số khung chống bán trùng, tính toán trả góp theo dư nợ giảm dần, giải phóng xe cọc quá hạn và đối soát thanh toán tự động qua chữ ký số. Quá trình thực hiện đồ án cũng giúp nhóm củng cố toàn diện kỹ năng phân tích thiết kế hướng đối tượng theo chuẩn UML, thiết kế cơ sở dữ liệu quan hệ có ràng buộc chặt chẽ, xử lý bảo mật ứng dụng web hiện đại và quy trình kiểm thử, đóng gói phần mềm chuẩn bị triển khai thực tế.

Trong thời gian tới, hệ thống có thể tiếp tục mở rộng theo các hướng: chuyển bộ đếm rate-limit và hàng đợi tác vụ nền sang **Redis / BullMQ** để sẵn sàng mở rộng đa tiến trình (horizontal scaling); tích hợp thêm cổng thanh toán ví điện tử và hóa đơn điện tử theo chuẩn cơ quan thuế; đồng thời phát triển ứng dụng di động cho nhân viên kho để quét mã vạch số khung trực tiếp tại showroom.

# Tài liệu tham khảo

[1] OpenJS Foundation, “Node.js v24 Documentation & Express 4.x API Reference,” 2026.

[2] Tailwind Labs, “Tailwind CSS Utility-First Framework Documentation,” 2025.

[3] M. Jones, J. Bradley, and N. Sakimura, “JSON Web Token (JWT),” IETF RFC 7519, May 2015.

[4] PayOS (Casso), “Tài liệu tích hợp PayOS REST API v2 & Xác thực Webhook,” 2025.

[5] Bộ Tài chính Việt Nam, “Thông tư số 60/2023/TT-BTC quy định mức thu, chế độ thu, nộp, miễn, quản lý lệ phí đăng ký, cấp biển phương tiện giao thông cơ giới đường bộ,” 2023.

[6] Chính phủ Việt Nam, “Nghị định số 67/2023/NĐ-CP quy định về bảo hiểm bắt buộc trách nhiệm dân sự của chủ xe cơ giới,” 2023.
