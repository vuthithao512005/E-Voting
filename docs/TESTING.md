# Kiểm thử E-Voting

## Checklist — Hướng dẫn nhập CSV (2026-12-17)

**Trạng thái hiện tại:** Chưa thực hiện kiểm thử sau thay đổi giao diện.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-UI-01 | Mở phần nhập danh sách cuộc bầu cử | Hiển thị giải thích tiếng Việt cho `title`, `description`, `startAt`, `endAt` | Chưa chạy |
| CSV-UI-02 | Mở phần nhập sinh viên | Hiển thị giải thích tiếng Việt cho mã sinh viên, họ tên, email và mật khẩu | Chưa chạy |
| CSV-UI-03 | Mở phần nhập ứng viên | Hiển thị giải thích tiếng Việt cho mã ứng viên, họ tên và chương trình hành động | Chưa chạy |
| CSV-UI-04 | Kiểm tra ví dụ CSV | Tên cột và thứ tự trong ví dụ khớp định dạng hệ thống yêu cầu | Chưa chạy |
| CSV-UI-05 | Chọn file CSV UTF-8 có dòng tiêu đề hợp lệ | Hệ thống đọc file và hiển thị dữ liệu xem trước | Chưa chạy |
| CSV-UI-06 | Chọn file sai tiêu đề hoặc sai thứ tự cột | Hiển thị thông báo lỗi tiêu đề | Chưa chạy |
| CSV-UI-07 | Nhập cuộc bầu cử có ngày giờ ISO 8601 kèm múi giờ | Chấp nhận ngày giờ hợp lệ; từ chối ngày giờ không có múi giờ hoặc kết thúc trước bắt đầu | Chưa chạy |

## Cách xác minh
1. Chạy frontend theo hướng dẫn trong README.
2. Đăng nhập bằng tài khoản quản trị.
3. Mở lần lượt các mục quản lý có chức năng nhập CSV.
4. Đối chiếu nội dung hướng dẫn, bảng giải thích và ví dụ.
5. Chọn file CSV mẫu, kiểm tra xem trước và chỉ xác nhận nhập khi dữ liệu hợp lệ.

Không đánh dấu kịch bản là đạt nếu chưa thực sự thực hiện và quan sát kết quả.
