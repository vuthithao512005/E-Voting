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


## 2026-12-18 — Nhập CSV theo từng dòng và báo lỗi chi tiết

- **Nhánh:** `main`
- **Tệp thay đổi:** `backend/src/routes/student.routes.ts`, `backend/src/routes/election.routes.ts`, `frontend/src/App.tsx`
- **Commits:** `ee3a299`, `4829212`, `fae0ea8`

### Thay đổi
- API nhập sinh viên, cuộc bầu cử và ứng viên nhận danh sách dòng qua trường `rows`.
- Mỗi dòng được kiểm tra riêng; dòng hợp lệ được nhập, dòng lỗi được bỏ qua và ghi lại số dòng cùng nguyên nhân.
- Phản hồi API có `summary.total`, `summary.imported`, `summary.failed`, danh sách dữ liệu đã tạo và lỗi theo dòng.
- Mật khẩu sinh viên được băm bằng bcrypt trước khi lưu; không trả mật khẩu hoặc password hash trong kết quả.
- Kiểm tra trùng mã/email/ứng viên và khóa nhập ứng viên nếu cuộc bầu cử đã đóng hoặc đã phát sinh phiếu/lượt tham gia.
- Giao diện hiện tại được giữ nguyên, không thêm một bảng nhập CSV thứ hai; sau khi nhập, giao diện hiển thị số dòng thành công/thất bại và lỗi theo số dòng.

### Kiểm thử
- Đã merge PR #3 và xác nhận CI build frontend/backend thành công tại commit `831299b`.
- GitHub Actions run #52 tại commit `5e03c26` đã thành công: frontend build, Prisma Client generate và backend build đều đạt. Chưa thực hiện kiểm thử runtime với cơ sở dữ liệu thật.

## 23/12/2026 – Thiết kế lại trang quản lý cuộc bầu cử

- Chuyển danh sách cuộc bầu cử sang dạng thẻ, làm rõ trạng thái, thời gian, số ứng viên, số cử tri và lượt tham gia.
- Tập trung chỉnh sửa thông tin cuộc bầu cử, thêm ứng viên và cấp quyền cử tri trong cửa sổ quản lý của từng cuộc bầu cử.
- Cho phép tìm kiếm, lọc theo lớp và tích chọn nhiều sinh viên để thêm ứng viên hoặc cấp quyền bỏ phiếu.
- Bổ sung API cập nhật tên, mô tả và thời gian; chỉ cho phép cập nhật khi cuộc bầu cử chưa mở và chưa phát sinh lượt bỏ phiếu.
- Giữ nguyên màn hình chi tiết và thao tác đi đến lá phiếu dành cho sinh viên.
- Không thay đổi cơ sở dữ liệu, không phát sinh migration.
