---
title: XÂY DỰNG GIAO DIỆN VÀ NGHIỆP VỤ FRONTEND HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ BÁN XE MÁY TRỰC TUYẾN ĐA CHI NHÁNH (MOTOVN)
school: TRƯỜNG ĐẠI HỌC (ĐIỀN TÊN TRƯỜNG) | faculty: KHOA CÔNG NGHỆ THÔNG TIN
course: ĐỒ ÁN TỐT NGHIỆP KỸ SƯ / CỬ NHÂN CÔNG NGHỆ THÔNG TIN
authors: Sinh viên thực hiện: (Điền Họ và Tên) - MSSV: (Điền MSSV)
advisor: (Điền Học hàm/Học vị, Họ và Tên GVHD)
city: Hà Nội | year: 2026 | doc_type: BÁO CÁO ĐỒ ÁN TỐT NGHIỆP
---

# Lời cảm ơn

Trong suốt quá trình nghiên cứu, thiết kế và hoàn thiện đề tài đồ án tốt nghiệp với nội dung xây dựng giao diện và nghiệp vụ Frontend cho hệ thống thương mại điện tử bán xe máy trực tuyến **MotoVN**, nhóm thực hiện đã nhận được nhiều sự hướng dẫn, góp ý chuyên môn và hỗ trợ quý báu.

Trước hết, nhóm thực hiện xin trân trọng gửi lời cảm ơn sâu sắc đến Quý Thầy, Cô trong Khoa Công nghệ Thông tin đã truyền đạt nền tảng kiến thức vững chắc về kỹ thuật phần mềm, phát triển ứng dụng web, cơ sở dữ liệu và thiết kế trải nghiệm người dùng trong suốt thời gian học tập tại trường. Đặc biệt, nhóm xin bày tỏ lòng biết ơn chân thành tới Giảng viên hướng dẫn đã tận tình định hướng phương pháp tiếp cận bài toán, rà soát quy trình nghiệp vụ tài chính – kho vận và góp ý chỉnh sửa báo cáo hoàn chỉnh.

Cuối cùng, nhóm thực hiện xin cảm ơn gia đình, bạn bè đã luôn động viên, hỗ trợ kiểm thử hệ thống trên các môi trường máy tính khác nhau để sản phẩm đạt tính ổn định cao nhất.

# Tóm tắt

Báo cáo trình bày quá trình phân tích, thiết kế và triển khai lớp giao diện cùng toàn bộ nghiệp vụ Frontend cho hệ thống thương mại điện tử bán xe máy chính hãng đa chi nhánh **MotoVN**. Khác với các trang bán lẻ thông thường, bài toán kinh doanh xe máy đòi hỏi quản lý chính xác tồn kho theo từng số khung (`xe_cu_the`) tại mỗi cửa hàng, hỗ trợ quy trình đặt cọc giữ xe 10%, tính toán lịch trả góp theo dư nợ giảm dần (trả trước 10%–50%, lãi suất 8%/năm), đồng bộ giỏ hàng giữa trạng thái khách vãng lai và tài khoản đăng nhập, cũng như tích hợp biên lai xác nhận qua Email và cổng quản trị CRUD toàn diện.

Về mặt kỹ thuật, giao diện được xây dựng theo kiến trúc mô-đun thuần **Vanilla JavaScript (ES6+ Modules)** kết hợp **HTML5**, **Tailwind CSS** và biến CSS động, giao tiếp với máy chủ Express RESTful JSON API thông qua `fetch()` và xác thực **JSON Web Token (JWT)**. Kiến trúc White-label cho phép người quản trị thay đổi bộ nhận diện thương hiệu thông qua bảng cấu hình `cai_dat` mà không cần chỉnh sửa mã nguồn.

Kết quả kiểm thử tích hợp đầu-cuối (End-to-End) và kiểm thử trực quan trên trình duyệt thực tế cho thấy toàn bộ các luồng nghiệp vụ chính từ tìm kiếm gợi ý tức thì, ước tính trả góp, giữ giỏ hàng khi chưa đăng nhập, chốt đơn sinh Email HTML đến quản trị CRUD tại trang Admin hoạt động chính xác, không phát sinh lỗi console hay sai lệch dữ liệu trên cơ sở dữ liệu MariaDB.

# Mục lục

# Tổng quan đề tài

## Bối cảnh và lý do chọn đề tài

Trong bối cảnh chuyển đổi số ngành bán lẻ phương tiện giao thông tại Việt Nam, người tiêu dùng có xu hướng tra cứu thông số kỹ thuật, so sánh phiên bản, kiểm tra tồn kho theo từng chi nhánh và ước tính phương án tài chính trả góp trực tuyến trước khi đến showroom nhận xe. Tuy nhiên, nhiều website giới thiệu xe hiện nay mới dừng ở mức trưng bày thông tin tĩnh, thiếu cơ chế giữ đúng chiếc xe theo số khung, không cho phép cấu hình linh hoạt tỷ lệ trả trước khi đặt mua và thiếu trải nghiệm giỏ hàng liên tục khi người dùng chưa đăng nhập.

Bên cạnh đó, các doanh nghiệp phân phối xe máy thường sở hữu nhiều chi nhánh hoặc có nhu cầu chuyển giao, nhân bản hệ thống sang thương hiệu mới (mô hình White-label). Nếu toàn bộ mã nguồn giao diện gắn cứng (hardcode) tên cửa hàng, màu sắc chủ đạo và thông điệp tiếp thị, chi phí bảo trì và tái sử dụng phần mềm sẽ tăng cao. Xuất phát từ thực tế này, đề tài tập trung nghiên cứu và xây dựng hoàn chỉnh lớp Frontend cùng hệ thống nghiệp vụ tương tác cho nền tảng bán xe máy **MotoVN**, bảo đảm tính chính xác tài chính, trải nghiệm người dùng mượt mà và khả năng tùy biến thương hiệu linh hoạt.

## Mục tiêu của đề tài

Mục tiêu trọng tâm của đồ án là thiết kế và lập trình hoàn chỉnh phân hệ Frontend (bao gồm cả giao diện khách hàng và cổng quản trị Admin) kết nối chặt chẽ với hệ thống Backend RESTful API và cơ sở dữ liệu MySQL/MariaDB sẵn có. Các mục tiêu cụ thể gồm:

1. Xây dựng giao diện cửa hàng trực tuyến hiện đại, trực quan với phong cách showroom cao cấp, tích hợp tìm kiếm gợi ý tức thì (Live Search Autocomplete), bộ lọc đa tiêu chí và trang chi tiết xe kèm bộ tính trả góp tương tác.
2. Triển khai chính xác nghiệp vụ giỏ hàng đa trạng thái: cho phép khách vãng lai thêm xe và chọn hình thức giao dịch (đặt cọc 10%, mua một lần, trả góp 10%–50%) trước khi đăng nhập, tự động hợp nhất giỏ hàng khi đăng nhập/đăng ký thành công và thực hiện chốt đơn kèm hiển thị biên lai Email xác nhận.
3. Xây dựng cổng quản trị Admin (`admin.html`) phục vụ đầy đủ các tác vụ CRUD (Hãng xe, Dòng xe, Mẫu xe, Thư viện ảnh, Kho xe cụ thể theo số khung/biển số, Cửa hàng), quy trình duyệt cọc, đối soát thanh toán, quản lý hợp đồng trả góp và cấu hình thương hiệu White-label.
4. Chuẩn hóa cấu trúc mã nguồn gọn nhẹ bằng Vanilla JavaScript ES6+ Modules không phụ thuộc framework nặng, đồng thời xây dựng tài liệu hướng dẫn cài đặt đầy đủ để dễ dàng triển khai trên máy tính khác.

## Phạm vi và giới hạn

Phạm vi nghiên cứu của báo cáo tập trung vào thiết kế kiến trúc Frontend, luồng xử lý trạng thái phía trình duyệt, chuẩn hóa hợp đồng giao tiếp API và kiểm thử nghiệp vụ giao diện người dùng trên cả hai vai trò Khách hàng (`khach_hang`) và Quản trị viên (`admin`). Hệ thống Backend Node.js/Express (chạy tại cổng `3002`) và cơ sở dữ liệu MariaDB (`v2_xe_may_` trên XAMPP cổng `3307`) đóng vai trò hạ tầng cung cấp dịch vụ dữ liệu và thực thi ràng buộc giao dịch.

Về giới hạn, chức năng thanh toán trực tuyến trong môi trường thử nghiệm nội bộ dừng ở bước ghi nhận giao dịch chờ đối soát và mô phỏng thông tin chuyển khoản kèm mã tham chiếu, chưa tích hợp cổng thanh toán ngân hàng thực tế (VNPay/MoMo). Chức năng gửi Email hỗ trợ chế độ kép gồm tài khoản kiểm thử Ethereal kèm tệp HTML xem trước nội bộ và sẵn sàng chuyển sang Gmail SMTP thực tế qua cấu hình biến môi trường.

## Phương pháp tiếp cận

Nhóm thực hiện áp dụng quy trình phát triển phần mềm lặp theo từng phân hệ chức năng: khảo sát mô hình dữ liệu và các API sẵn có ở Backend, đối chiếu với yêu cầu giao diện đã chốt để phân rã thành các mô-đun ES6 độc lập (`api.js`, `cart.js`, `app.js`, `admin.js`). Toàn bộ công thức tính toán tài chính phía Frontend được đối chiếu trực tiếp với dịch vụ tính toán phía máy chủ (`traGopService.js`) để bảo đảm không sai lệch dù chỉ 1 đồng VND. Quá trình nghiệm thu sử dụng đồng thời kiểm thử tự động đầu-cuối (End-to-End API test) và kiểm thử giao diện trực quan trên trình duyệt thực tế.

## Bố cục báo cáo

Nội dung báo cáo được tổ chức thành năm chương chính:

- **Chương 1** trình bày bối cảnh, lý do chọn đề tài, mục tiêu, phạm vi và phương pháp thực hiện.
- **Chương 2** hệ thống hóa cơ sở lý thuyết về kiến trúc Frontend thuần ES6+ Modules, Tailwind CSS, cơ chế xác thực JWT, lưu trữ cục bộ và mô hình toán học tài chính trả góp.
- **Chương 3** phân tích chi tiết các luồng nghiệp vụ Frontend, thiết kế kiến trúc phân lớp, thiết kế trải nghiệm người dùng (UI/UX) và cơ chế giỏ hàng đa trạng thái.
- **Chương 4** trình bày kết quả triển khai mã nguồn thực tế cho phân hệ Khách hàng, phân hệ Admin, kèm kết quả kiểm thử tự động và trình duyệt.
- **Chương 5** tổng kết các kết quả đạt được, nêu rõ hạn chế còn tồn tại và đề xuất hướng mở rộng.

# Cơ sở lý thuyết và công nghệ Frontend

## Kiến trúc Vanilla JavaScript và ES6+ Modules

Trong các ứng dụng web quản trị và thương mại điện tử quy mô vừa, việc sử dụng **Vanilla JavaScript (ECMAScript 6+)** kết hợp chuẩn **ES Modules** (`<script type="module">`) mang lại hiệu năng tải trang nhanh, không cần bước biên dịch phức tạp (zero build step) và dễ dàng bàn giao, bảo trì [1]. Cơ chế `import` và `export` cho phép tách biệt rạch ròi tầng giao tiếp mạng, tầng lưu trữ trạng thái giỏ hàng và tầng điều khiển giao diện DOM, tránh xung đột biến toàn cục.

So với các thư viện SPA nặng như React hay Angular vốn đòi hỏi cài đặt hàng trăm gói phụ thuộc `node_modules` cho Frontend, kiến trúc ES6+ Modules giúp dung lượng mã nguồn giao diện gọn nhẹ, dễ kiểm soát từng thao tác DOM và phản hồi tức thì các sự kiện người dùng.

## Hệ thống thiết kế với Tailwind CSS và Biến CSS White-label

**Tailwind CSS** là framework CSS theo hướng tiện ích (Utility-first), cung cấp bộ lớp nguyên tử để xây dựng bố cục lưới (Grid, Flexbox), khoảng cách, kiểu chữ và trạng thái tương tác trực tiếp trên thẻ HTML [2]. Trong hệ thống MotoVN, Tailwind CSS được nhúng qua CDN kết hợp cùng tệp CSS tùy biến `styles.css` nhằm định nghĩa các hiệu ứng chuyển động modal, đổ bóng thẻ sản phẩm và đặc biệt là hệ thống **CSS Custom Properties** (`--brand-primary`, `--brand-primary-hover`, `--brand-primary-soft`).

Nhờ sử dụng biến CSS động, khi ứng dụng khởi động và gọi API cấu hình thương hiệu, JavaScript chỉ cần cập nhật giá trị thuộc tính gốc `document.documentElement.style.setProperty('--brand-primary', primary)`. Toàn bộ nút hành động chính, nhãn nổi bật và điểm nhấn giao diện sẽ tự động đổi màu đồng bộ mà không cần biên dịch lại mã CSS.

## Giao tiếp RESTful API, Fetch API và Xác thực JWT

Lớp Frontend giao tiếp với máy chủ Express thông qua chuẩn **Fetch API** bất đồng bộ (`async/await`) sử dụng định dạng trao đổi dữ liệu **JSON**. Để bảo đảm tính bảo mật và phân quyền rõ ràng giữa Khách hàng và Quản trị viên, hệ thống áp dụng chuẩn **JSON Web Token (JWT)** theo giao thức Bearer Token trong header `Authorization` [3].

Khi người dùng đăng nhập thành công, mã token và thông tin hồ sơ cơ bản được lưu vào `localStorage` của trình duyệt. Mọi yêu cầu tới các API được bảo vệ (như tạo đơn hàng, xem lịch trả góp hoặc thao tác CRUD Admin) đều được hàm bọc `apiFetch()` tự động đính kèm token, đồng thời chuẩn hóa việc bắt lỗi HTTP (`400`, `401`, `403`, `404`, `409`) để hiển thị thông báo tiếng Việt rõ ràng tới người dùng.

## Mô hình toán học đặt cọc và tính lịch trả góp

Một nghiệp vụ cốt lõi tại giao diện chi tiết xe và giỏ hàng là ước tính chính xác số tiền thanh toán theo thời gian thực. Theo quy định nghiệp vụ của hệ thống, mọi giá niêm yết xe máy $P$ là số nguyên VND dương chia hết cho $10$.

Đối với hình thức **đặt cọc giữ xe**, số tiền đặt cọc $D$ được xác định cố định bằng $10\%$ giá niêm yết theo công thức (2.1):

$$ D = \text{round}(0{,}10 \cdot P) $$ {#eq}

Đối với hình thức **mua trả góp**, khách hàng được lựa chọn tỷ lệ trả trước $r \in \{10, 20, 30, 50\}$ (tính theo $\%$) và kỳ hạn vay $N \in \{6, 12, 24, 36\}$ tháng với lãi suất cố định $i = 8\%$ mỗi năm áp dụng phương pháp **dư nợ giảm dần**. Số tiền trả trước $T_{\text{trước}}$ và dư nợ gốc ban đầu $B_0$ được xác định theo (2.2) và (2.3):

$$ T_{\text{trước}} = \text{round}\left(\frac{P \cdot r}{100}\right) $$ {#eq}

$$ B_0 = P - T_{\text{trước}} $$ {#eq}

Tại mỗi kỳ thanh toán $k = 1, 2, \dots, N$, phần tiền gốc phải trả $G_k$, tiền lãi tháng $L_k$ và tổng số tiền phải đóng trong kỳ $M_k$ được tính lần lượt theo các công thức (2.4), (2.5) và (2.6):

$$ G_k = \begin{cases} \lfloor B_0 / N \rfloor, & k < N \\ B_{k-1}, & k = N \end{cases} $$ {#eq}

$$ L_k = \text{round}\left(B_{k-1} \cdot \frac{0{,}08}{12}\right) $$ {#eq}

$$ M_k = G_k + L_k, \quad B_k = B_{k-1} - G_k $$ {#eq}

Trong đó $B_{k-1}$ là dư nợ gốc còn lại trước kỳ thứ $k$ (đơn vị: VND), đảm bảo dư nợ cuối kỳ $B_N = 0$ và tổng tiền gốc các kỳ bằng chính xác $B_0$. Công thức này được cài đặt đồng nhất giữa hàm `calcInstallmentPreview()` ở Frontend và `tinhLichTraGop()` ở Backend.

# Phân tích và thiết kế nghiệp vụ Frontend

## Phân tích tác nhân và các phân hệ nghiệp vụ

Hệ thống phục vụ ba nhóm trạng thái người dùng với quyền hạn và luồng thao tác tách biệt, được tổng hợp trong Bảng 3.1.

Table: Phân rã nghiệp vụ Frontend theo nhóm người dùng
| Nhóm người dùng | Phân hệ tiếp cận | Nghiệp vụ trọng tâm tại Frontend |
|---|---|---|
| Khách vãng lai (Chưa đăng nhập) | Trang chủ (`index.html`) | Xem danh mục, tìm kiếm autocomplete, lọc đa chiều, xem chi tiết, tính trả góp, thêm/sửa/xóa giỏ hàng tạm, yêu thích, so sánh 2–3 xe |
| Khách hàng đã đăng nhập (`khach_hang`) | Trang chủ & Trung tâm tài khoản | Tự động hợp nhất giỏ hàng, chốt đơn đặt cọc/mua 1 lần/trả góp, xem biên lai & Email HTML, thanh toán kỳ trả góp, đặt lịch lái thử, đánh giá, chat hỗ trợ |
| Quản trị viên (`admin`) | Cổng Quản trị (`admin.html`) | Đăng nhập bảo vệ bởi `admin-check`, Dashboard thống kê, CRUD Hãng/Dòng/Mẫu xe/Ảnh/Kho xe cụ thể/Cửa hàng, duyệt cọc, đối soát thanh toán, quản lý hợp đồng trả góp, cấu hình White-label |

Đối với nhóm **Khách vãng lai**, thiết kế tập trung vào việc giảm tối đa rào cản trải nghiệm: khách có thể thao tác gần như toàn bộ quy trình chọn xe, chọn chi nhánh showroom, cấu hình phương án trả góp và đưa xe vào giỏ hàng trước khi được yêu cầu đăng nhập ở bước xác nhận giao dịch cuối cùng.

## Kiến trúc phân lớp mô-đun Frontend

Toàn bộ mã nguồn giao diện được đặt trong thư mục `public/` và được máy chủ Express phục vụ trực tiếp dưới dạng tệp tĩnh. Kiến trúc phân lớp mô-đun ES6+ được minh họa ở Hình 3.1.

![Kiến trúc phân lớp Frontend ES6+ và giao tiếp hệ thống](images/fig_fe_architecture.png){width=14.5}

Như thể hiện tại Hình 3.1, lớp giao diện được chia làm bốn tầng logic rõ ràng:

- **Tầng Trình bày (Presentation Layer):** Gồm `index.html` (giao diện bán hàng) và `admin.html` (giao diện quản trị), kết hợp `styles.css` và Tailwind CSS định nghĩa bố cục đáp ứng (Responsive Grid) trên cả máy tính và thiết bị di động.
- **Tầng Điều khiển (Controller Layer):** Gồm `app.js` quản lý trạng thái danh mục, bộ lọc, các hộp thoại modal của khách hàng và `admin.js` quản lý 12 phân hệ nghiệp vụ quản trị.
- **Tầng Dịch vụ dùng chung (Shared Core Modules):** `api.js` chuẩn hóa kết nối HTTP, quản lý JWT, định dạng tiền tệ `tabular-nums`, tính toán trả góp và hiển thị thông báo Toast; `cart.js` đóng gói toàn bộ logic đọc/ghi và hợp nhất giỏ hàng theo khóa người dùng.
- **Tầng Lưu trữ trình duyệt và Giao tiếp API:** Kết hợp `localStorage` cho phiên đăng nhập/giỏ hàng tạm và giao thức `fetch()` kết nối tới các cụm endpoint `/api/*`.

## Thiết kế giao diện người dùng (UI/UX)

Để tạo ấn tượng thị giác cao cấp và thúc đẩy quyết định mua xe trực tuyến, giao diện được thiết kế theo phương án tương phản **Luxury Automotive Showroom**:

- **Khu vực Header và Hero (Nền tối Obsidian `#090D16` – `#131B2E`):** Tạo chiều sâu sang trọng, làm nổi bật hình ảnh studio của mẫu xe chủ lực (như Honda SH 160i) cùng cụm thông số cam kết uy tín (`Giá từ 18.000.000 ₫`, `10% - 50% Trả trước linh hoạt`, `Số khung 100% Kiểm định chính hãng`).
- **Khu vực Danh mục và Chi tiết (Nền sáng Pearl Alabaster `#F8FAFC` & Pure White `#FFFFFF`):** Tối ưu khả năng đọc thông số kỹ thuật, giá niêm yết hiển thị bằng màu nhấn thương hiệu (`--brand-primary`, mặc định Crimson Ruby `#E11D48`) kết hợp thuộc tính `tabular-nums` giúp các chữ số thẳng hàng khi so sánh.
- **Tìm kiếm gợi ý tức thì (Live Search Autocomplete):** Khi người dùng nhập từ khóa vào ô tìm kiếm trên thanh điều hướng, hệ thống lọc ngay trên bộ nhớ đệm sau độ trễ debounce 120 ms, hiển thị tối đa 4 kết quả kèm ảnh thu nhỏ, số lượng xe sẵn kho, giá bán và nút xem toàn bộ kết quả.
- **Hộp thoại Chi tiết xe & Tồn kho theo chi nhánh:** Hiển thị đồng thời dải ảnh thu nhỏ, bảng thông số tự động thích ứng giữa **xe xăng** (xi-lanh, hộp số, tiêu thụ L/100km) và **xe điện** (dung lượng pin kWh, quãng đường/lần sạc, công suất kW). Danh sách chọn cửa hàng hiển thị số lượng xe `con_ban` thực tế tại từng chi nhánh để khách hàng chọn đúng nơi nhận xe.

## Thiết kế luồng giỏ hàng đa trạng thái và chốt đơn

Nghiệp vụ giỏ hàng là điểm kết nối quan trọng nhất nhằm giữ chân khách hàng từ lúc chưa có tài khoản đến khi hoàn tất thanh toán. Luồng chuyển đổi trạng thái giỏ hàng được trình bày ở Hình 3.2.

![Luồng nghiệp vụ giỏ hàng đa trạng thái và chốt đơn thanh toán](images/fig_cart_checkout_flow.png){width=14.5}

Theo quy trình tại Hình 3.2, `cart.js` phân tách khóa lưu trữ thành hai không gian: `motovn_guest_cart_v2` khi chưa đăng nhập và `motovn_user_cart_<ma_tai_khoan>` khi đã đăng nhập. Bên trong giỏ hàng, người dùng vẫn có thể chỉnh sửa trực tiếp cửa hàng nhận xe, chuyển đổi qua lại giữa 3 hình thức (`Đặt cọc giữ xe 10%`, `Mua một lần 100%`, `Trả góp 8%/năm`) và chọn tỷ lệ trả trước/kỳ hạn mà không cần quay lại trang chi tiết.

Khi khách vãng lai nhấn nút chốt đơn, biểu mẫu được gắn thuộc tính `novalidate` trong trạng thái chưa đăng nhập để bỏ qua kiểm tra ô Email bắt buộc của trình duyệt, lập tức mở hộp thoại Đăng nhập/Đăng ký và ghi nhớ tác vụ chờ (`state.pendingActionAfterAuth`). Ngay khi đăng nhập hoặc đăng ký thành công, hàm `mergeGuestCartToUser()` tự động gộp các xe đã chọn vào giỏ tài khoản và mở lại ngay màn hình xác nhận thanh toán. Lúc này, hệ thống gọi `POST /api/thanh-toan/chot-gio-hang` để khóa nguyên tử từng số khung xe trong giao dịch MySQL, tạo bản ghi `dat_coc` / `don_hang` + `thanh_toan`, đồng thời trả về biên lai kèm liên kết xem trực tiếp nội dung Email HTML vừa gửi.

## Thiết kế nghiệp vụ cổng quản trị Admin và White-label

Trang quản trị `admin.html` sử dụng cơ chế bảo vệ hai lớp: kiểm tra JWT hợp lệ và gọi `GET /api/auth/admin-check` xác nhận vai trò `admin` trước khi mở không gian làm việc. Giao diện được chia thành thanh điều hướng bên trái gồm nhóm **Tổng quan**, **7 phân hệ CRUD chính** (Hãng xe, Dòng xe, Mẫu xe & Ảnh, Kho xe cụ thể, Cửa hàng, Đơn hàng & Trả góp, Đặt cọc & Thanh toán) và **5 phân hệ vận hành** (Tài khoản, Lịch lái thử, Đánh giá xe, Tin nhắn hỗ trợ, Thương hiệu White-label).

Đặc biệt tại phân hệ **Kho xe cụ thể**, khi Admin nhập xe mới, Frontend chỉ gửi `ma_xe`, `ma_cua_hang`, `so_may`, `ghi_chu` và hệ thống Backend tự động sinh mã số khung và biển số duy nhất; khi chỉnh sửa xe đã giao dịch (`trang_thai !== 'con_ban'`), giao diện tự động khóa (`disabled`) các trường định danh nhằm bảo toàn tính toàn vẹn dữ liệu theo trigger CSDL.

# Triển khai giao diện và kiểm thử hệ thống

## Cấu trúc mã nguồn và thông số triển khai

Toàn bộ mã nguồn Frontend đã được xây dựng hoàn chỉnh trong thư mục `public/` với quy mô được thống kê cụ thể tại Bảng 4.1.

Table: Thống kê tệp mã nguồn và tài nguyên Frontend đã triển khai
| Đường dẫn tệp | Kích thước (KB) | Số dòng mã | Vai trò chính |
|---|---|---|---|
| `public/index.html` | 36,9 | 589 | Khung HTML5 trang bán hàng và 10 hộp thoại modal nghiệp vụ |
| `public/admin.html` | 8,5 | 132 | Khung cổng đăng nhập và giao diện quản trị Admin |
| `public/assets/css/styles.css` | 3,3 | 151 | Biến màu White-label, hiệu ứng showroom, pill và modal |
| `public/assets/js/api.js` | 7,5 | 196 | Wrapper `apiFetch()`, quản lý JWT, tính trả góp và Toast |
| `public/assets/js/cart.js` | 2,6 | 94 | Quản lý giỏ hàng Guest/User và gộp giỏ khi đăng nhập |
| `public/assets/js/app.js` | 95,8 | 2.121 | Controller nghiệp vụ cửa hàng, bộ lọc, chi tiết và tài khoản |
| `public/assets/js/admin.js` | 72,8 | 1.484 | Controller 12 phân hệ CRUD, đối soát và cấu hình White-label |
| `public/assets/images/bikes/*.jpg` | 5.043,7 | — | 9 ảnh studio chất lượng cao cho toàn bộ 10 phiên bản xe |

Tổng dung lượng mã nguồn giao diện thuần (không tính ảnh) chỉ khoảng `227,4 KB` với `4.767` dòng mã, bảo đảm tốc độ tải trang và phản hồi tức thì trên môi trường local cũng như triển khai thực tế.

## Kết quả triển khai giao diện khách hàng

Khi truy cập vào địa chỉ gốc `http://localhost:3002/`, người dùng được chào đón bởi khu vực Showroom Hero tối sang trọng với thanh điều hướng gắn kết, ô tìm kiếm gợi ý tức thì, nút mở nhanh giỏ xe/so sánh/yêu thích và trình chiếu các mẫu xe nổi bật như minh họa tại Hình 4.1.

![Giao diện trang chủ Hero Showroom MotoVN](images/ui_hero.png){width=14.5}

Bên dưới khu vực Hero là không gian danh mục sản phẩm được bố trí theo lưới 3 cột kết hợp thanh lọc bên trái (Hãng xe, Loại xe, Khoảng giá, Tình trạng sẵn kho) và công cụ sắp xếp như thể hiện ở Hình 4.2. Mỗi thẻ xe hiển thị rõ số lượng xe sẵn có tại hệ thống, giá niêm yết, ước tính trả góp hằng tháng cùng hai nút thao tác nhanh `Đặt cọc ngay` và `Chi tiết`.

![Giao diện danh mục xe và bộ lọc đa chiều](images/ui_catalog.png){width=14.5}

Khi nhấn chọn một mẫu xe, hộp thoại Chi tiết xe hiển thị đầy đủ thông số kỹ thuật, danh sách chọn cửa hàng kèm tồn kho thực tế tại từng chi nhánh và bảng **Ước tính trả góp** tương tác tức thì theo tỷ lệ trả trước (`10%`, `20%`, `30%`, `50%`) và kỳ hạn (`6`, `12`, `24`, `36` tháng) như Hình 4.3.

![Hộp thoại chi tiết xe và bộ ước tính trả góp tương tác](images/ui_detail_installment.png){width=14.5}

Trong quy trình mua hàng, khách hàng có thể thêm xe vào giỏ ngay khi chưa đăng nhập, sau đó chuyển sang đăng nhập hoặc đăng ký tài khoản để hệ thống giữ nguyên giỏ hàng và tự động điền thông tin liên hệ (Email, địa chỉ nhận xe) tại giao diện chốt đơn như minh họa tại Hình 4.4.

![Giao diện giỏ hàng và xác nhận đặt cọc sau khi đăng nhập](images/ui_cart_checkout.png){width=14.5}

## Kết quả triển khai cổng quản trị Admin

Khi truy cập `http://localhost:3002/admin.html` và đăng nhập bằng tài khoản có quyền `admin`, quản trị viên có thể theo dõi ngay số liệu tổng quan gồm số mẫu xe đang kinh doanh, số lượng xe sẵn kho/đã cọc/đã bán, tổng doanh thu đã đối soát và nhật ký các Email xác nhận đã gửi cho khách hàng như Hình 4.5.

![Giao diện tổng quan hệ thống tại trang quản trị Admin](images/ui_admin_dashboard.png){width=14.5}

Tại mục cấu hình **Thương hiệu White-label** (Hình 4.6), quản trị viên chỉ cần chỉnh sửa các trường thông tin như tên thương hiệu, màu chủ đạo (bộ chọn màu Hex), hotline, tiêu đề Hero và nhấn lưu để áp dụng ngay ra trang bán hàng mà không cần can thiệp mã nguồn.

![Giao diện cấu hình thương hiệu White-label trong trang Admin](images/ui_admin_whitelabel.png){width=14.5}

## Kịch bản và kết quả kiểm thử hệ thống

Nhóm thực hiện tiến hành kiểm thử ở ba cấp độ: kiểm thử cú pháp tĩnh JavaScript, kiểm thử tự động API đầu-cuối (`backend/scripts/verifyEndToEnd.js`) và kiểm thử trực quan trên trình duyệt thực tế (`http://localhost:3002/`). Kết quả kiểm thử được tổng hợp tại Bảng 4.2.

Table: Kết quả kiểm thử chức năng và giao diện hệ thống MotoVN
| STT | Kịch bản kiểm thử | Phương pháp kiểm chứng | Kết quả ghi nhận |
|---|---|---|---|
| 1 | Kiểm tra cú pháp ES6+ các tệp `app.js`, `admin.js`, `api.js`, `cart.js` | Chạy `node --check` | Thoát mã `0`, không lỗi cú pháp |
| 2 | Hiển thị trang chủ, 10 mẫu xe, ảnh studio và Live Search từ khóa `Vision` | Trình duyệt thực tế | Tải đủ 10 xe, 0 ảnh lỗi, 0 lỗi console, dropdown gợi ý chính xác |
| 3 | Tính trả góp 20% / 12 tháng trên `Honda Vision Tiêu chuẩn 2026` (32.500.000 ₫) | Trình duyệt & đối chiếu công thức | Trả trước 6.500.000 ₫; góp kỳ đầu ~2.339.999 ₫/tháng (khớp Backend) |
| 4 | Thêm xe vào giỏ khi chưa đăng nhập → đăng nhập `khach@gmail.com` | Trình duyệt thực tế | Badge giỏ giữ giá trị `1`, tự động gộp giỏ & điền sẵn địa chỉ/email |
| 5 | Chốt giỏ hàng gồm 1 xe đặt cọc 10% + 1 xe trả góp 20% 12 tháng & sinh Email | Script `verifyEndToEnd.js` | HTTP `201`, khóa đúng 2 số khung, đọc thành công tệp Email HTML |
| 6 | Admin CRUD (Hãng → Dòng → Mẫu xe → Xe cụ thể → Sửa → Xóa) | Script `verifyEndToEnd.js` | Toàn bộ 6 bước thêm/sửa/xóa trả về HTTP `200`/`201` |
| 7 | Admin duyệt thanh toán, lập & ký hợp đồng trả góp 20% và bàn giao xe | Script `verifyEndToEnd.js` | Chuyển trạng thái hợp lệ tới `hoan_thanh`, kích hoạt trigger đồng bộ kho |
| 8 | Kiểm tra toàn vẹn khóa ngoại và bản ghi mồ côi sau kiểm thử | Script `checkDatabaseIntegrity.js` | `PASS - KHONG PHAT HIEN BAN GHI MO COI` |

Trong quá trình kiểm thử trình duyệt ban đầu, hệ thống phát hiện 3 lỗi nhỏ về trải nghiệm người dùng gồm: biểu mẫu thanh toán yêu cầu trường `Email` trước khi mở modal đăng nhập cho khách vãng lai, nút đóng hộp thoại chưa ủy quyền sự kiện cho nội dung sinh động, và ký hiệu `₫` bị xuống dòng ở bảng Admin. Nhóm thực hiện đã khắc phục triệt để bằng thuộc tính `novalidate` khi chưa đăng nhập, ủy quyền sự kiện đóng modal (kèm phím `Escape`) và lớp `whitespace-nowrap`, sau đó chạy lại toàn bộ kiểm thử tự động `verifyEndToEnd.js` và `checkDatabaseIntegrity.js` đạt kết quả thông qua hoàn toàn.

# Kết luận và hướng phát triển

## Kết quả đạt được

Đối chiếu với các mục tiêu đề ra ở Chương 1, đề tài đã hoàn thành toàn diện các nhiệm vụ nghiệp vụ Frontend:

- Xây dựng thành công giao diện bán hàng **MotoVN** chuẩn Showroom hiện đại, tối ưu trải nghiệm người dùng từ tìm kiếm gợi ý, lọc đa chiều, xem chi tiết tồn kho theo cửa hàng đến tính toán trả góp minh bạch theo dư nợ giảm dần.
- Hoàn thiện luồng nghiệp vụ cốt lõi không gián đoạn: giỏ hàng hoạt động mượt mà ở cả trạng thái khách vãng lai và tài khoản đăng nhập, chốt đơn khóa chính xác số khung xe và gửi Email HTML xác nhận chế độ kép.
- Triển khai đầy đủ cổng quản trị **Admin Portal** đáp ứng chính xác các nghiệp vụ CRUD danh mục, quản lý kho xe cụ thể, đối soát thanh toán, quản lý hợp đồng trả góp và tùy biến thương hiệu White-label trực quan.

## Hạn chế của đề tài

Mặc dù các nghiệp vụ chính hoạt động ổn định và đã qua kiểm thử, hệ thống vẫn tồn tại một số giới hạn nhất định:

- Chức năng thanh toán trực tuyến mới dừng ở quy trình tạo yêu cầu thanh toán và đối soát thủ công bởi Admin, chưa tích hợp webhook tự động từ cổng thanh toán ngân hàng (VietQR/VNPay/MoMo).
- Dữ liệu giỏ hàng và danh sách so sánh khi chưa đăng nhập lưu tại `localStorage` của từng trình duyệt, do đó không đồng bộ giữa các thiết bị khác nhau trước khi người dùng đăng nhập.
- Việc tải Tailwind CSS qua CDN phụ thuộc kết nối Internet ở lần truy cập đầu tiên nếu chưa đóng gói tệp CSS cục bộ.

## Hướng phát triển

Trong giai đoạn tiếp theo, hệ thống có thể được mở rộng theo các hướng thực tế sau:

1. Tích hợp API cổng thanh toán trực tuyến (VNPay hoặc VietQR Webhook) để tự động xác nhận giao dịch tiền vào và chuyển trạng thái đơn hàng theo thời gian thực.
2. Biên dịch Tailwind CSS thành tệp CSS tĩnh nội bộ để website hoạt động hoàn toàn độc lập trong mạng nội bộ không cần Internet.
3. Bổ sung biểu đồ thống kê doanh thu theo tháng, xuất hóa đơn điện tử PDF cho khách hàng và cơ chế thông báo thời gian thực qua WebSocket cho khung chat hỗ trợ.

# Tài liệu tham khảo

[1] MDN Web Docs, "JavaScript modules — JavaScript guide," Mozilla Foundation, 2025.

[2] Tailwind Labs, "Tailwind CSS Documentation — Utility-First Fundamentals," Tailwind CSS, 2025.

[3] M. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)," IETF RFC 7519, 2015.

[4] Express.js, "Express 4.x API Reference — Routing and Static Files," OpenJS Foundation, 2025.

[5] Sequelize Contributors, "Sequelize v6 Documentation — Model Querying and Transactions," 2025.

[6] Nodemailer, "Nodemailer Documentation — SMTP and Ethereal Test Accounts," 2025.
