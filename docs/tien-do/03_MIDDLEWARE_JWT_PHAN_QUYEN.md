# 03 – Middleware, JWT và phân quyền

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.3. Middleware, JWT và phân quyền

**Mục tiêu:** chỉ cho phép người dùng đã xác thực và đúng vai trò thực hiện thao tác tương ứng.

**Cách hoạt động tổng quát:**
1. Người dùng đăng nhập; backend xác minh thông tin đăng nhập.
2. Mật khẩu được kiểm tra bằng cơ chế hash phù hợp; không lưu mật khẩu dạng rõ.
3. Backend cấp JWT sau khi đăng nhập hợp lệ.
4. Frontend gửi token trong header Authorization cho endpoint cần bảo vệ.
5. Middleware xác minh token và đưa thông tin người dùng vào request.
6. Middleware/logic phân quyền kiểm tra vai trò trước khi cho phép thao tác.

**Cách kiểm tra:** thử request không token, token sai/hết hạn và token của vai trò không đủ quyền; xác nhận API trả lỗi phù hợp và không thay đổi dữ liệu.

**Còn làm:** rà soát xử lý lỗi tập trung, logging an toàn, hết hạn/thu hồi token và kiểm thử ma trận quyền.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
