# 08 – Kiểm thử, triển khai và tài liệu

> Tài liệu nhiệm vụ độc lập – E-Voting  

### 3.8. Kiểm thử, triển khai và tài liệu

**Đã có:** unit/integration tests cho Rules Engine, Backend, PostgreSQL 16, Blockchain/Audit Registry; Frontend lint/build; migration, backup/restore, request report và daily maintenance. Browser E2E chạy Chromium với Backend và PostgreSQL thật, kiểm tra điều hướng Admin/Sinh viên, responsive ở 390/768/1280px, theme sáng/tối, tiếng Việt/Anh và luồng bỏ phiếu thực tế gồm tạo/mở cuộc bầu cử, bỏ phiếu, biên nhận, lịch sử, chống bỏ phiếu lần hai, đóng cuộc bầu cử và kiểm tra kết quả/audit.

**Còn làm:**
- Kiểm thử thủ công trên thiết bị vật lý và nhiều trình duyệt ngoài Chromium.
- Triển khai Sepolia/testnet theo cổng phê duyệt; kiểm tra RPC, gas và quy trình quản lý khóa.
- Hoàn thiện hướng dẫn triển khai production, báo cáo và video demo.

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


## Cập nhật 23/12/2026 – CI PR #721 PASS 7/7

- Workflow build đã tạo và chạy đủ 7 job sau khi chuẩn hóa khóa RPC local thành chuỗi YAML có dấu nháy; biến metadata cho verifier được truyền trực tiếp trong lệnh chạy.
- Blockchain: Hardhat build, unit tests, deploy EVoting và ElectionAuditRegistry trên cùng Hardhat JSON-RPC node, xác minh độc lập receipt/metadata qua RPC và kiểm tra cổng deploy Sepolia đều PASS.
- Frontend Node 22/24: lint và build PASS.
- Backend Node 22/24: Prisma generate, migration, build, test, backup/restore, request report và daily maintenance PASS.
- Audit Integration: Backend–Hardhat RPC–PostgreSQL PASS.
- Browser E2E: điều hướng Admin/Sinh viên và luồng bỏ phiếu thật trên PostgreSQL PASS; Chromium được cài đặt trong CI.
- Tổng kết: 7/7 job PASS trên commit `2ded5cd`. Đây là kiểm thử CI với dịch vụ dùng một lần, chưa phải nghiệm thu testnet/production.


## Cập nhật 23/12/2026 — Browser E2E hồ sơ sinh viên và CI 7/7

- Browser E2E Chromium/PostgreSQL bổ sung luồng Student cập nhật họ tên/email, kiểm tra required field, xác nhận API, reload vẫn giữ dữ liệu và khôi phục tài khoản seed sau kiểm thử.
- CI Build and test verification run #51219555489 PASS 7/7 trên commit `94c6b0972ac38ac9d60fb33ba49ee0c39bcb4763`: Backend 22/24, Frontend 22/24, Blockchain, Audit Integration và Browser E2E.
- Workflow actionlint run #51219555466 PASS.
- Còn nghiệm thu thiết bị vật lý/trình duyệt khác, Sepolia, staging/production và kiểm thử tải/security review độc lập.

## Kiểm thử nghiệm thu thủ công trước buổi demo

Các mục dưới đây cần người vận hành thực hiện trên máy/thiết bị thật; CI Chromium không tự xác nhận thay cho checklist này.

- [ ] Chrome phiên bản hiện hành: đăng nhập Admin/Student, tạo election, bỏ phiếu, đóng election và xem kết quả.
- [ ] Microsoft Edge phiên bản hiện hành: lặp lại luồng nghiệp vụ chính; kiểm tra không lỗi giao diện hoặc điều hướng.
- [ ] Firefox phiên bản hiện hành: lặp lại luồng nghiệp vụ chính; kiểm tra form, trạng thái đăng nhập và thông báo lỗi.
- [ ] Điện thoại thật: kiểm tra menu, biểu mẫu, danh sách ứng viên, nút xác nhận và biên nhận ở màn hình hẹp.
- [ ] Kiểm tra theme sáng/tối và VI/EN trên thiết bị thật; xác nhận không tràn ngang, không bị che nút thao tác.
- [ ] Kiểm tra quyền truy cập: Student không vào được chức năng Admin; tài khoản không đủ điều kiện không thể bỏ phiếu.
- [ ] Ghi lại model thiết bị, hệ điều hành, phiên bản trình duyệt, commit, kết quả PASS/FAIL và ảnh/video bằng chứng.

**Kịch bản demo:** xem [docs/KICH_BAN_DEMO.md](../KICH_BAN_DEMO.md). Chỉ đánh dấu các mục trên hoàn thành sau khi đã chạy và lưu bằng chứng thực tế.


## Cập nhật 23/12/2026 – Rà soát nút và thao tác giao diện

- Rà soát tĩnh 106 phần tử nút trong `App.tsx`, `ClassesManagement.tsx`, `RulesManagement.tsx`, `ElectionAuditPanel.tsx` và `VoteReceipt.tsx`; đối chiếu handler, form submit, API endpoint và middleware phân quyền tương ứng.
- Sửa trạng thái khóa thêm/sửa ứng viên để nhất quán với Backend khi cuộc bầu cử đã mở hoặc đã đóng.
- Loại bỏ lựa chọn chuyển thẳng từ Bản nháp/Sắp diễn ra sang Đã đóng; yêu cầu xác nhận trước khi đóng cuộc bầu cử đang mở.
- Chặn gửi lặp form tạo cuộc bầu cử; tránh hiển thị đồng thời form thêm lớp và modal sửa lớp.
- Đã đối chiếu các endpoint chính của Auth, Students, Classes, Elections, Eligibility, Voting, Rules và Audit với route Backend hiện có.
- **Giới hạn:** đây là rà soát mã nguồn; chưa xác nhận thao tác nhấn trực tiếp trên trình duyệt/thiết bị của người dùng. Không đánh dấu nghiệm thu thủ công là PASS.


## Mở rộng smoke test đa trình duyệt trên CI – 23/12/2026

- Script `frontend/tests/e2e-smoke.mjs` hỗ trợ chọn engine qua `PLAYWRIGHT_BROWSER`: Chromium, Firefox hoặc WebKit.
- Workflow `build.yml` cài cả ba engine và chạy kiểm tra điều hướng Admin/Sinh viên, viewport 390/768/1280px, theme sáng/tối, VI/EN và horizontal overflow trên từng engine.
- Luồng Browser E2E nghiệp vụ với PostgreSQL và Hardhat vẫn chạy trên Chromium; ba engine bổ sung là smoke test giao diện giả lập API, không thay thế luồng bỏ phiếu tích hợp hoặc kiểm thử thiết bị thật.
- Chưa ghi nhận trình duyệt hoặc thiết bị vật lý đã nghiệm thu.
