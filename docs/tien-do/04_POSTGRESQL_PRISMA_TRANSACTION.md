# 04 – PostgreSQL, Prisma và transaction

> Tài liệu nhiệm vụ độc lập – E-Voting  

### 3.4. PostgreSQL, Prisma và transaction

**Mục tiêu:** lưu trữ dữ liệu quan hệ có schema rõ ràng, migration có kiểm soát và đảm bảo tính nhất quán cho các thao tác nhiều bước.

**Đã triển khai:** PostgreSQL là cơ sở dữ liệu; Prisma là ORM/schema client; có migration cho thay đổi dữ liệu. Luồng mở cuộc bầu cử dùng transaction Serializable để khóa snapshot luật và đánh giá điều kiện trước khi chuyển trạng thái.

**Cách hoạt động:** schema Prisma mô tả model và quan hệ; migration cập nhật cấu trúc database; Prisma Client thực hiện truy vấn. Transaction gom nhiều thao tác thành một đơn vị: nếu điều kiện không đạt hoặc có lỗi thì rollback thay vì để dữ liệu ở trạng thái dở dang.

**Cách thực thi/kiểm tra:**
- Kiểm tra biến môi trường kết nối đúng database local/test.
- Chạy migration bằng quy trình Prisma của dự án; không chạy trên production khi chưa backup và xác nhận.
- Sinh Prisma Client sau thay đổi schema.
- Kiểm tra dữ liệu trước/sau transaction và trường hợp rollback.

**Kiểm thử PostgreSQL trên CI:** workflow khởi tạo PostgreSQL 16 dùng riêng cho từng lần chạy, thực thi `prisma migrate deploy`, sau đó chạy integration test thật với Prisma. Test xác nhận unique constraint của Eligibility và VoteParticipation, ràng buộc Candidate phải thuộc đúng Election khi tạo Ballot, transaction rollback, API bỏ phiếu đồng thời (hai request cùng sinh viên chỉ có một request 201 và một request 409; database có đúng một lượt tham gia và một lá phiếu), cùng vòng đời Rules snapshot/RuleExecution. Dữ liệu test dùng mã ngẫu nhiên và được xóa trong `finally`; không kết nối database local của người phát triển.

**Còn làm:** mở rộng kiểm thử CRUD, transaction ở các nghiệp vụ còn lại và triển khai an toàn. CI đã xác minh rollback toàn transaction của API mở election khi cố ý gây lỗi PostgreSQL sau bước đánh giá Rules.

## Nhật ký cập nhật
- 21/12/2026: CI bổ sung PostgreSQL 16 tạm thời, chạy migration và integration test constraint/rollback; workflow hoàn thành Success.
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Kiểm thử PostgreSQL bổ sung – 21/12/2026
- Bỏ phiếu đồng thời qua Express: hai request gửi cùng lúc với cùng tài khoản; kết quả mong đợi và đã xác nhận là HTTP 201/409, `VoteParticipation` = 1 và `Ballot` = 1.
- Rules Engine: tạo Rule, RuleCondition, RuleGroup, ElectionRuleSet; khóa và lưu RuleVersion; sửa điều kiện gốc sau khóa; đánh giá vẫn dùng snapshot cũ; lưu RuleExecution và context vào PostgreSQL; gọi khóa lần hai không tạo thêm version.
- Workflow PostgreSQL 16: migrate deploy, backend build, frontend build và toàn bộ test đều thành công.


- 21/12/2026: Thêm test PostgreSQL kích hoạt lỗi có chủ đích sau bước đánh giá Rules trong API mở election; xác nhận transaction rollback toàn bộ cập nhật trạng thái, snapshot và lịch sử thực thi chưa commit. CI PostgreSQL 16 thành công.

- 21/12/2026: Kiểm thử PostgreSQL 16 cho API `GET /results`: luật công bố kết quả đạt khi tỷ lệ tham gia đạt ngưỡng và bị chặn HTTP 403 khi không đạt; cả hai nhánh ghi RuleExecution dựa trên snapshot đã khóa.


## Kiểm thử lưu hồ sơ qua PostgreSQL và trình duyệt

Browser E2E chạy với Backend và PostgreSQL CI thật, cập nhật họ tên/email của Student qua giao diện, xác nhận API response, reload trình duyệt và xác minh dữ liệu vẫn tồn tại. Test khôi phục hồ sơ seed sau khi chạy để không để lại dữ liệu tạm. Bằng chứng CI: run #51219555489, commit `94c6b0972ac38ac9d60fb33ba49ee0c39bcb4763`.
