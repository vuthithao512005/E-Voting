# 08 – Kiểm thử, triển khai và tài liệu

> Tài liệu nhiệm vụ độc lập – E-Voting  

### 3.8. Kiểm thử, triển khai và tài liệu

**Đã có:** unit tests cho các nhánh Rules Engine; GitHub Actions kiểm tra Prisma Client generate, backend tests/build, frontend TypeScript/Vite build, migration PostgreSQL 16, backup/restore trên database tạm và request report CSV; tài liệu CHANGELOG và tiến độ.

**Còn làm:**
- E2E cho toàn luồng tạo cuộc bầu cử → chọn ứng viên/cử tri → cấu hình nhóm luật → mở bầu cử → bỏ phiếu → đóng bầu cử → công bố kết quả.
- Kiểm thử phân quyền, dữ liệu biên, transaction rollback khi mở election phát sinh lỗi hệ thống và lỗi mạng.
- Chạy migration trên database mục tiêu sau khi backup.
- Kiểm tra giao diện sáng/tối, responsive và tiếng Việt/Anh trên trình duyệt.
- Hoàn thiện hướng dẫn cài đặt, API docs, báo cáo và video demo.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Bằng chứng CI ngày 21/12/2026
- Backend build, frontend build, migration PostgreSQL 16 và toàn bộ `npm test` thành công.
- PostgreSQL integration test kiểm tra unique constraints, quan hệ Ballot/Candidate/Election, transaction rollback, hai request bỏ phiếu đồng thời (201/409, một Participation và một Ballot), Rules snapshot/RuleExecution và API mở election theo nhánh luật đạt/không đạt và rollback toàn transaction khi phát sinh lỗi PostgreSQL.
- Workflow backup/restore: tạo dump, từ chối xác nhận database sai, phục hồi vào database CI tạm riêng và xác minh có bảng sau phục hồi.
- Workflow request report: đọc log JSONL mẫu, xuất CSV và xác minh số request/thời gian trung bình; dòng log sai định dạng được bỏ qua.
- Các kiểm thử trên CI không thay thế E2E giao diện trình duyệt hoặc kiểm thử triển khai production.


- 21/12/2026: CI xác nhận thêm lỗi PostgreSQL có chủ đích trong lúc mở election làm rollback toàn bộ transaction; trạng thái vẫn DRAFT, không lưu snapshot/RuleExecution dở dang.

- 21/12/2026: Bổ sung test PostgreSQL 16 cho API công bố kết quả theo luật đạt/không đạt; kiểm tra HTTP 200/403, số phiếu tổng hợp và RuleExecution dựa trên snapshot đã khóa.

- 21/12/2026: Bổ sung HTTP integration test CRUD lớp học và sinh viên với JWT Admin trên PostgreSQL 16: create/list/update/delete; xác minh dữ liệu đã xóa trong database.

- 21/12/2026: CI PostgreSQL 16 kiểm thử API ứng viên (create/update/delete) và danh sách đủ điều kiện (add/list/remove/re-add) với JWT Admin.

- 21/12/2026: CI PostgreSQL 16 xác minh các thao tác sửa ứng viên/danh sách đủ điều kiện/xóa election bị chặn sau khi mở; kiểm tra không thể quay về DRAFT hoặc đóng election chưa mở.
