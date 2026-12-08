---
name: shift-handoff-manager
description: Quy trình quản lý ca làm việc (Shift) và bàn giao trạng thái dự án qua file HANDOFF.md để tiết kiệm token và đảm bảo tính liên tục.
---

# shift-handoff-manager

## 1. Mục tiêu
- Chia nhỏ dự án thành các Ca làm việc (Shift) độc lập, mỗi ca hoàn thành trọn vẹn **1 module nhỏ**.
- Duy trì `HANDOFF.md` tại thư mục gốc như **nguồn sự thật duy nhất (Single Source of Truth)** để ca sau không phải đọc lại toàn bộ mã nguồn của các ca trước.

## 2. Quy trình Đầu Ca (Start of Shift)
1. Đọc `HANDOFF.md` (chỉ đọc phần tổng quan và log của Ca gần nhất).
2. Xác định chính xác **1 Ca mục tiêu** đang ở trạng thái `[ ]` (hoặc `[~]`) tiếp theo.
3. Nạp đúng skill chuyên môn của ca đó (`db-backend-architect` hoặc `frontend-moto-ui`).
4. Chỉ đọc các file liên quan trực tiếp đến ca hiện tại.

## 3. Quy trình Cuối Ca (End of Shift)
1. **Kiểm tra (Verify):**
   - Nếu là Ca DB/API: kiểm tra cú pháp PHP (`php -l`), test endpoint thực tế hoặc script kiểm tra JSON response.
   - Nếu là Ca Frontend: kiểm tra không lỗi console/JS syntax, giao diện hiển thị đúng và gọi được API thật.
2. **Cập nhật Checklist:** Đánh dấu `[x]` cho Ca vừa hoàn thành trong `HANDOFF.md`.
3. **Ghi Log Bàn Giao** vào cuối `HANDOFF.md` theo đúng 5 trường bắt buộc:
   - `[Trạng thái]`: Hoàn thành / Chưa hoàn thành (ghi rõ lý do nếu dừng giữa chừng).
   - `[File đã tạo/sửa]`: Danh sách đường dẫn file cụ thể.
   - `[API/DB Schema hiện tại]`: Tóm tắt các bảng mới, endpoint mới & payload mẫu để ca sau dùng ngay không cần đọc lại code cũ.
   - `[Lỗi tồn đọng]`: Lỗi đã biết hoặc edge-case chưa xử lý (ghi `Không có` nếu sạch).
   - `[Nhiệm vụ chính xác cho Ca tiếp theo]`: Chỉ định rõ việc cần làm ngay ở ca kế tiếp.
