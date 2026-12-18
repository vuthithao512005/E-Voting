# Nhật ký thay đổi\n\n## [Unreleased]\n- Bổ sung nhập hàng loạt Dynamic Rules bằng CSV, tải file mẫu, kiểm tra từng dòng và báo lỗi theo số dòng.\n- Thông báo kết quả nhập hiển thị 10 giây; hướng dẫn từng cột được rút gọn còn một dòng.\n

## [Unreleased]

### Cải thiện giao diện nhập CSV
- Bổ sung hướng dẫn tiếng Việt giải thích ý nghĩa từng cột khi nhập danh sách cuộc bầu cử, sinh viên và ứng viên.
- Hiển thị riêng tên cột bắt buộc trong file CSV để người dùng đặt đúng tiêu đề.
- Bổ sung ví dụ dữ liệu tương ứng với từng loại file.
- Làm rõ yêu cầu CSV UTF-8, dòng tiêu đề và định dạng ngày giờ ISO 8601 có múi giờ đối với cuộc bầu cử.

- Cải thiện API nhập CSV: xử lý từng dòng độc lập, trả về tổng số dòng, số dòng nhập thành công, số dòng lỗi và thông báo lỗi theo số dòng.
- Áp dụng cho nhập sinh viên, cuộc bầu cử và ứng viên; mật khẩu sinh viên tiếp tục được băm bằng bcrypt trước khi lưu.
- Kiểm tra trùng mã sinh viên/email/ứng viên, bao gồm so sánh không phân biệt chữ hoa chữ thường ở các trường định danh.
- Giao diện hiển thị kết quả tổng hợp và lỗi theo từng dòng sau khi nhập.

> Trạng thái kiểm thử: thay đổi backend/frontend đã được đẩy lên `main`; GitHub Actions run #52 đã xác nhận frontend build, Prisma Client generate và backend TypeScript build đều thành công.
