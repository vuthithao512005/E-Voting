# 02 – RESTful API

> Tài liệu nhiệm vụ độc lập – E-Voting
> Ma trận được đối chiếu với các router hiện có trên nhánh main; status là các nhánh xử lý khai báo trong mã nguồn, chưa thay thế kiểm thử HTTP trên database thật.

### 3.2. RESTful API

**Mục tiêu:** cung cấp API cho frontend quản lý dữ liệu và thực hiện quy trình bầu cử.

**Quy ước chung**
- Base URL local: http://localhost:3000.
- Dữ liệu request/response dùng JSON; token truyền qua Authorization: Bearer <token>.
- Nhóm quản trị yêu cầu JWT hợp lệ và vai trò ADMIN; API bỏ phiếu yêu cầu JWT hợp lệ.
- Middleware 404 trả 404; validation thường trả 400; xung đột dữ liệu/trạng thái trả 409; thiếu/sai token trả 401; không đủ quyền trả 403.

## Ma trận endpoint

### Authentication – /api/auth
| Method | Endpoint | Quyền | Mục đích / status chính |
|---|---|---|---|
| POST | /login | Công khai | Đăng nhập; 200, 400 dữ liệu sai, 401 thông tin không đúng. |
| GET | /me | JWT | Lấy tài khoản hiện tại; 200, 401, 404. |\n| PATCH | /me/profile | JWT | Cập nhật họ tên/email; 200, 400 validation, 409 email trùng. |\n| PATCH | /me/password | JWT | Đổi mật khẩu sau khi xác minh mật khẩu hiện tại; 200, 400 dữ liệu/mật khẩu sai. |

### Students – /api/students (ADMIN)
| Method | Endpoint | Mục đích / status chính |
|---|---|---|
| GET | / | Danh sách sinh viên; 200. |
| POST | / | Tạo sinh viên; 201, 400 validation/lớp không tồn tại, 409 mã/email trùng. |
| POST | /bulk | Nhập tối đa 500 dòng; 200 có summary/lỗi từng dòng, 400 file rỗng/quá giới hạn. |
| PUT | /:id | Cập nhật sinh viên; 200, 400 ID/body/lớp sai, 404 không tồn tại, 409 trùng. |
| DELETE | /:id | Xóa sinh viên trong transaction; 200, 400 ID sai, 404 không tồn tại. |

### Classes – /api/classes (ADMIN)
| Method | Endpoint | Mục đích / status chính |
|---|---|---|
| GET | / | Danh sách lớp; 200. |
| POST | / | Tạo lớp; 201, 400 validation, 409 mã lớp trùng. |
| POST | /bulk | Nhập tối đa 500 lớp; 200 có summary/lỗi từng dòng, 400 dữ liệu không hợp lệ. |
| PATCH | /:id | Cập nhật một phần thông tin lớp; 200, 400 ID/body sai, 404, 409 trùng mã. |
| DELETE | /:id | Xóa lớp; 200, 400 ID sai, 404. |

### Elections – /api/elections
| Method | Endpoint | Quyền | Mục đích / status chính |
|---|---|---|---|
| GET | / | JWT | Danh sách cuộc bầu cử; 200. |
| GET | /:id | JWT | Chi tiết; sinh viên phải thuộc danh sách đủ điều kiện; 200, 400, 403, 404. |
| POST | / | ADMIN | Tạo cuộc bầu cử; 201, 400 validation/thời gian, 409 dữ liệu trùng. |
| POST | /bulk | ADMIN | Nhập danh sách cuộc bầu cử. |
| POST | /:id/candidates/bulk | ADMIN | Nhập ứng viên hàng loạt. |
| PATCH | /:id/status | ADMIN | Thay đổi trạng thái cuộc bầu cử; kiểm tra điều kiện mở/đóng. |
| DELETE | /:id | ADMIN | Xóa cuộc bầu cử; phụ thuộc ràng buộc dữ liệu. |
| POST | /:id/candidates | ADMIN | Thêm ứng viên. |
| PATCH | /:id/candidates/:candidateId | ADMIN | Cập nhật ứng viên. |
| DELETE | /:id/candidates/:candidateId | ADMIN | Xóa ứng viên. |
| GET | /my/participations | JWT | Lịch sử tham gia và mã biên nhận; không trả candidateId. |\n| GET | /:id/eligibility/me | JWT | Kiểm tra quyền tham gia của tài khoản hiện tại. |
| POST | /:id/vote | JWT | Gửi phiếu; kiểm tra điều kiện, trạng thái và chống bỏ phiếu trùng. |
| GET | /:id/results | ADMIN | Lấy kết quả tổng hợp theo trạng thái nghiệp vụ. |
| GET | /:id/eligibility | ADMIN | Danh sách người đủ điều kiện. |
| POST | /:id/eligibility | ADMIN | Thêm sinh viên đủ điều kiện; khóa khi đã bắt đầu/phát sinh phiếu. |
| DELETE | /:id/eligibility/:studentId | ADMIN | Xóa quyền tham gia; tuân thủ khóa trạng thái. |

### Rules – /api/rules (ADMIN)
| Method | Endpoint | Mục đích |
|---|---|---|
| GET | /catalog | Danh mục luật, phase, field và operator. |
| GET | / | Danh sách luật. |
| POST | / | Tạo luật động; 201, 400 validation/field/operator, 409 mã trùng. |
| POST | /bulk | Nhập luật hàng loạt, tối đa 500 dòng. |
| PATCH | /:id | Cập nhật tên/mô tả/thông báo/trạng thái hoạt động. |
| DELETE | /:id | Ngừng kích hoạt luật, giữ lịch sử thực thi. |
| GET | /groups | Danh sách nhóm luật và các mục theo thứ tự. |
| POST | /groups | Tạo nhóm AND/OR/NOT/SEQUENCE. |
| PUT | /groups/:id/items | Thay thế danh sách luật/nhóm con; kiểm tra phase, NOT, trùng và vòng lặp. |
| GET | /elections/:id | Đọc cấu hình bộ luật/snapshot. |
| PUT | /elections/:id | Gắn bộ luật khi cuộc bầu cử chưa bắt đầu/chưa khóa. |
| POST | /test | Chạy thử nhóm luật với context. |
| GET | /executions | Xem tối đa 100 bản ghi thực thi; hỗ trợ query electionId. |

## Kiểm tra API bằng PowerShell

Ví dụ kiểm tra health và đăng nhập (thay thông tin tài khoản bằng dữ liệu seed hợp lệ):

```powershell
$base = "http://localhost:3000"
Invoke-RestMethod "$base/api/health"
$login = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" -Body (@{ studentCode = "ADMIN"; password = "YOUR_PASSWORD" } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod "$base/api/students" -Headers $headers
```

Kiểm tra trường hợp lỗi:

```powershell
try { Invoke-RestMethod "$base/api/students" } catch { $_.Exception.Response.StatusCode.value__ }
try { Invoke-RestMethod "$base/api/students" -Headers @{ Authorization = "Bearer invalid" } } catch { $_.Exception.Response.StatusCode.value__ }
```

## Các ca kiểm thử API bắt buộc trước khi nghiệm thu
- [ ] Login thiếu trường, sai mật khẩu, tài khoản không tồn tại.
- [ ] Thiếu token, sai định dạng token, token hết hạn.
- [ ] STUDENT gọi endpoint ADMIN phải nhận 403 và dữ liệu không đổi.
- [ ] CRUD: ID sai định dạng/không tồn tại, thiếu dữ liệu bắt buộc, dữ liệu trùng.
- [ ] Import: file rỗng, quá 500 dòng, dòng lỗi, mã/email trùng trong file và DB.
- [ ] Election: endAt trước startAt, ứng viên trùng, người không đủ điều kiện bỏ phiếu, bỏ phiếu hai lần và request đồng thời.
- [ ] Rules: field/operator ngoài whitelist, nhóm NOT không đúng một phần tử, tạo vòng lặp nhóm, sửa bộ luật sau khi khóa.
- [ ] Database: xác minh rollback khi một bước transaction lỗi và trạng thái sau request thất bại.

**Trạng thái:** đã lập ma trận endpoint và có 6 kiểm thử HTTP chạy qua Express app thật cho login thiếu dữ liệu (400), thiếu token (401), sai vai trò (403), election/rule sai dữ liệu (400). CI đã có PostgreSQL 16 tạm thời và 1 integration test trực tiếp với Prisma xác nhận unique constraint, liên kết Ballot–Candidate–Election và rollback transaction. Chưa bao phủ toàn bộ CRUD, luồng bỏ phiếu API, request đồng thời hoặc transaction mở election trên DB.

## Nhật ký cập nhật
- 21/12/2026: Ghi nhận CI chạy migration trên PostgreSQL 16 và integration test constraint/rollback thành công.
- 21/12/2026: Thêm 6 kiểm thử HTTP ở cấp Express app cho xác thực, phân quyền và validation; CI thành công.
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
- 21/12/2026: Bổ sung ma trận endpoint theo router, quyền truy cập, status chính và checklist kiểm thử PowerShell.


## Bằng chứng kiểm thử bổ sung (21/12/2026)
- CI PostgreSQL 16 chạy API bỏ phiếu thật qua Express với hai request đồng thời cho cùng sinh viên: một request thành công HTTP 201, request còn lại HTTP 409.
- Kiểm tra database sau request: đúng một `VoteParticipation`, một `Ballot`; response chỉ trả `receiptId`, không trả `ballotId`.
- 6 test HTTP cấp Express tiếp tục kiểm tra 400/401/403. Các test này không thay thế kiểm thử E2E trình duyệt.


## Kiểm thử API công bố kết quả (PostgreSQL 16, 21/12/2026)
- Tạo cuộc bầu cử với snapshot gồm nhóm luật mở và nhóm luật công bố kết quả.
- Nhánh đạt: mở election, gửi phiếu qua API, đóng election; `GET /api/elections/:id/results` trả 200 và số phiếu tổng hợp đúng.
- Nhánh không đạt: mở rồi đóng election nhưng không có người tham gia; API kết quả trả 403 theo luật tỷ lệ tham gia, RuleExecution ghi nhận `passed=false`.
- Hai nhánh xác nhận giai đoạn `BEFORE_RESULT_PUBLICATION` sử dụng snapshot đã khóa từ lúc mở election.


## Kiểm thử CRUD sinh viên và lớp học (PostgreSQL 16, 21/12/2026)
- Qua HTTP API với JWT Admin: tạo lớp, lấy danh sách, cập nhật tên lớp và xóa lớp.
- Tạo sinh viên gắn với lớp vừa tạo, lấy danh sách, cập nhật mã/tên/email/lớp và xóa sinh viên.
- Sau thao tác xóa, truy vấn PostgreSQL xác nhận bản ghi sinh viên và lớp đã được xóa.
- Đây là kiểm thử CRUD cơ bản cho hai module; chưa bao phủ nhập hàng loạt, phân trang/tìm kiếm mọi tổ hợp và toàn bộ API election/candidate/eligibility.


## Kiểm thử API ứng viên và danh sách đủ điều kiện (PostgreSQL 16, 21/12/2026)
- Tạo ứng viên qua API, cập nhật thông tin ứng viên và xóa ứng viên khi election chưa phát sinh phiếu.
- Thêm sinh viên vào danh sách đủ điều kiện, lấy danh sách, xóa quyền đủ điều kiện và thêm lại qua API.
- Các request sử dụng JWT Admin và được kiểm tra trong luồng tích hợp mở election/công bố kết quả.
- Chưa bao phủ mọi nhánh lỗi, nhập hàng loạt và các thao tác bị khóa sau khi đã có phiếu.


## Khóa nghiệp vụ sau khi election mở (PostgreSQL 16, 21/12/2026)
- Sau khi trạng thái chuyển sang `OPEN`, API từ chối thêm/sửa/xóa ứng viên, nhập ứng viên hàng loạt, thêm/xóa sinh viên đủ điều kiện và xóa election (HTTP 409).
- Không cho phép chuyển election từ `OPEN` ngược về `DRAFT`/`SCHEDULED`; chỉ được đóng. Không cho phép đóng election khi chưa từng mở; election `CLOSED` không được mở lại.
- CI kiểm tra các nhánh trên qua Express API và xác nhận dữ liệu không bị thay đổi giữa cuộc bầu cử.


## Cập nhật 22/12/2026 – JWT và API tài khoản
- Bổ sung vào ma trận endpoint hai API tài khoản: cập nhật hồ sơ PATCH /api/auth/me/profile và đổi mật khẩu PATCH /api/auth/me/password.
- Ghi rõ API lịch sử GET /api/elections/my/participations: trả mã biên nhận, không trả candidateId.
- Middleware xác thực chỉ nhận HS256 và kiểm tra claim bắt buộc. CI #594/#595 PASS 5/5 cho unit và HTTP integration test.
