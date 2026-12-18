# 04 – PostgreSQL, Prisma và transaction

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.4. PostgreSQL, Prisma và transaction

**Mục tiêu:** lưu trữ dữ liệu quan hệ có schema rõ ràng, migration có kiểm soát và đảm bảo tính nhất quán cho các thao tác nhiều bước.

**Đã triển khai:** PostgreSQL là cơ sở dữ liệu; Prisma là ORM/schema client; có migration cho thay đổi dữ liệu. Luồng mở cuộc bầu cử dùng transaction Serializable để khóa snapshot luật và đánh giá điều kiện trước khi chuyển trạng thái.

**Cách hoạt động:** schema Prisma mô tả model và quan hệ; migration cập nhật cấu trúc database; Prisma Client thực hiện truy vấn. Transaction gom nhiều thao tác thành một đơn vị: nếu điều kiện không đạt hoặc có lỗi thì rollback thay vì để dữ liệu ở trạng thái dở dang.

**Cách thực thi/kiểm tra:**
- Kiểm tra biến môi trường kết nối đúng database local/test.
- Chạy migration bằng quy trình Prisma của dự án; không chạy trên production khi chưa backup và xác nhận.
- Sinh Prisma Client sau thay đổi schema.
- Kiểm tra dữ liệu trước/sau transaction và trường hợp rollback.

**Còn làm:** kiểm thử migration trên PostgreSQL thực tế, đồng thời, backup/restore và quy trình triển khai an toàn.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
