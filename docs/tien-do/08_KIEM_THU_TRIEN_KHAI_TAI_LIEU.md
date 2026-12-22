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


## Cập nhật 22/12/2026 – Browser E2E và bằng chứng CI

- Browser E2E Chromium trên PostgreSQL đã kiểm thử luồng Admin tạo cuộc bầu cử, thêm ứng viên/cử tri, mở election và khóa snapshot; Student đăng nhập, bỏ phiếu, nhận biên nhận, xem lịch sử, reload vẫn ở đúng trang và bị từ chối bỏ phiếu lần hai; Admin đóng election và xem kết quả.
- Browser E2E tiếp tục publish commitment lên Hardhat JSON-RPC tạm, xác nhận anchor CONFIRMED và xác minh off-chain/on-chain.
- Browser E2E CSV cho sinh viên, cuộc bầu cử, ứng viên và Rules đã được kiểm thử; các API có kiểm tra phân quyền và dữ liệu PostgreSQL.
- CI #584, #586 và #587 PASS 5/5: Backend, Frontend, Blockchain, Audit Integration, Browser E2E. Backend build/test, PostgreSQL migration, backup/restore và request report đều thành công.
- Còn: checklist UI thủ công (responsive/sáng tối/ngôn ngữ), testnet/production, hướng dẫn triển khai hoàn chỉnh, báo cáo và video demo. CI local-chain không chứng minh độ an toàn production hoặc testnet.


## Cập nhật 22/12/2026 – Gia cố và tự động hóa bổ sung

- CI #601 PASS 5/5; audit-integration kiểm thử reorg local chain xuyên Backend/RPC/PostgreSQL: receipt biến mất, worker hạ anchor về PENDING và xóa block metadata cũ.
- CI #603 PASS 5/5; backend build/test, migration PostgreSQL, backup/restore, request report và `npm run maintenance:daily` đều thành công; Browser E2E hoàn tất luồng nghiệp vụ chính.
- Đã thêm kiểm tra JWT HS256 và claim bắt buộc; CI #594/#595 PASS 5/5.
- Còn UI checklist thủ công, kiểm thử Sepolia/testnet, triển khai production, báo cáo và video demo.


## Cập nhật 22/12/2026 – Responsive browser verification

- CI #611 PASS 5/5: Backend, Frontend, Blockchain, Audit Integration và Browser E2E.
- Browser E2E xác nhận ADMIN và STUDENT trên viewport 390px, 768px, 1280px; tất cả menu theo vai trò mở được, không có horizontal overflow ở document/body, dark mode và English mode hoạt động.
- Cùng job tiếp tục chạy real browser voting flow trên PostgreSQL: tạo election, mở, bỏ phiếu, biên nhận, chống trùng, lịch sử/reload, đóng election, kết quả và Blockchain audit.
- Phạm vi chưa được chứng minh: thiết bị vật lý/browser matrix ngoài Chromium, Sepolia/testnet và production.


## Cập nhật 22/12/2026 – HTTP security headers
- Thêm middleware security headers trước CORS và route handlers.
- CSP dành cho JSON API khóa default-src, frame-ancestors, base-uri và form-action; bổ sung nosniff, frame deny, referrer policy, permissions policy.
- Có unit test kiểm tra giá trị header và next().
- Không tự bật HSTS do chưa xác định TLS termination/proxy; headers không thay thế HTTPS, rate limiting hay security review.
- **Trạng thái:** mã và test đã commit; chờ CI.


## Cập nhật 22/12/2026 – Chuẩn hóa lỗi request
- Middleware xử lý body-parser error có kiểm soát: JSON quá 1 MB -> 413; JSON sai cú pháp -> 400; encoding/charset không hỗ trợ -> 415.
- Thông báo lỗi không trả parser internals hoặc payload người dùng.
- Bổ sung 3 unit test cho các nhánh trên; chờ CI.


## Cập nhật 22/12/2026 – CI #623 và HTTP hardening
- CI #623 PASS 5/5: Backend, Frontend, Blockchain, Audit Integration, Browser E2E.
- Backend test bao gồm env schema (port, CORS, HTTPS production, nhóm Audit config), security headers, JSON parser errors và kiểm tra body lỗi không bị ghi vào log.
- Browser E2E vẫn chạy luồng voting thật với PostgreSQL và audit local chain.
- Chưa triển khai Sepolia hoặc production; chưa nghiệm thu trên thiết bị vật lý.
