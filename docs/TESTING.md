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


## Checklist — Nhập CSV từng dòng (2026-12-18)

**Trạng thái:** GitHub Actions run #52 đã build thành công frontend và backend; chưa thực hiện kiểm thử runtime trên trình duyệt và cơ sở dữ liệu.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-ROW-01 | Nhập file sinh viên có cả dòng hợp lệ và email/mã đã tồn tại | Dòng hợp lệ được tạo; dòng trùng được báo đúng số dòng; mật khẩu được băm | Chưa chạy |
| CSV-ROW-02 | Nhập file cuộc bầu cử có một dòng ngày giờ sai | Các dòng hợp lệ được tạo; dòng sai được báo lỗi; không tạo cuộc bầu cử từ dòng sai | Chưa chạy |
| CSV-ROW-03 | Nhập ứng viên vào cuộc bầu cử chưa đóng, chưa có phiếu | Dòng hợp lệ được thêm; mã trùng được báo theo dòng | Chưa chạy |
| CSV-ROW-04 | Nhập ứng viên vào cuộc bầu cử đã đóng hoặc đã có phiếu/lượt tham gia | API từ chối thao tác và không thêm ứng viên | Chưa chạy |
| CSV-ROW-05 | Kiểm tra giao diện sau khi API trả về kết quả một phần | Hiển thị tổng số dòng, số thành công, số lỗi và nội dung lỗi theo số dòng | Chưa chạy |

Không đánh dấu các kịch bản runtime là đạt chỉ dựa trên kết quả build CI.
