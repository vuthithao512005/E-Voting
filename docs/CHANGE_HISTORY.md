# Lịch sử thay đổi chi tiết

## 2026-12-17 — Cải thiện hướng dẫn nhập file CSV

- **Nhánh:** `feature/combined-election-setup`
- **Pull Request liên quan:** [PR #3](https://github.com/vuthithao512005/E-Voting/pull/3)
- **Commit giao diện:** `065bfaa921f08116c944775032336f517b8bb51d`
- **Tệp thay đổi:** `frontend/src/App.tsx`

### Vấn đề
Hướng dẫn cũ hiển thị tên trường kỹ thuật như `title`, `description`, `startAt`, `endAt` nhưng không giải thích ý nghĩa. Người dùng quản trị có thể không biết cần nhập thông tin gì vào từng cột.

### Thay đổi
- Thêm bảng giải thích bằng tiếng Việt cho ba loại dữ liệu: cuộc bầu cử, sinh viên và ứng viên.
- Giữ nguyên tên cột kỹ thuật và thứ tự cột mà API nhập CSV đang yêu cầu; không đổi cấu trúc dữ liệu gửi lên backend.
- Thêm ví dụ dòng tiêu đề và một dòng dữ liệu mẫu cho từng loại file.
- Nhắc rõ yêu cầu CSV UTF-8 và dòng tiêu đề.
- Với cuộc bầu cử, giải thích ngày giờ phải theo ISO 8601 có múi giờ và thời gian kết thúc phải sau thời gian bắt đầu.

### Ảnh hưởng kỹ thuật
Đây là thay đổi nội dung giao diện trong hàm `renderBulkImport`. Logic đọc CSV, kiểm tra tiêu đề, kiểm tra dữ liệu và endpoint nhập hàng loạt không được chủ động thay đổi trong commit này.

### Kiểm thử
- Chưa chạy build frontend hoặc kiểm thử thủ công sau thay đổi.
- Cần kiểm tra giao diện ở cả ba mục nhập CSV; xác nhận bảng giải thích và ví dụ hiển thị đúng.
- Cần thử chọn file CSV hợp lệ và xác nhận quy trình xem trước/nhập dữ liệu vẫn hoạt động.
