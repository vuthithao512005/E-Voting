# 02 – RESTful API

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.2. RESTful API

**Mục tiêu:** cung cấp API cho frontend quản lý dữ liệu và thực hiện quy trình bầu cử.

**Phạm vi chức năng:** các nhóm API quản lý cuộc bầu cử, sinh viên/cử tri, ứng viên, lớp học, nhóm luật và Dynamic Rules.

**Cách hoạt động:** frontend gửi HTTP request tới endpoint; backend xác thực đầu vào và quyền truy cập; xử lý nghiệp vụ; đọc/ghi PostgreSQL qua Prisma; trả JSON và mã trạng thái phù hợp. Các lỗi nghiệp vụ cần được trả về theo cấu trúc có thể hiển thị trên giao diện.

**Cách thực thi/kiểm tra:**
- Kiểm tra từng endpoint theo ma trận: method, URL, vai trò được phép, body/query, status thành công và lỗi.
- Kiểm tra trường bắt buộc, dữ liệu trùng, ID không tồn tại, trạng thái không hợp lệ và dữ liệu biên.
- Có thể dùng PowerShell `Invoke-RestMethod` để kiểm tra API; không bắt buộc dùng Postman.

**Còn làm:** lập ma trận endpoint đầy đủ và kiểm thử dữ liệu biên/E2E.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
