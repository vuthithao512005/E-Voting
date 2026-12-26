# BẢNG TIẾN ĐỘ TRIỂN KHAI NGÔN NGỮ KỊCH BẢN – E-VOTING

> Cập nhật: 26/12/2026  
> Repository: `vuthithao512005/E-Voting`  
> Phạm vi: Đối chiếu mã nguồn trên `main` tại commit `0dfe90e5055ce294b11a483422849320c80b53dc` sau khi PR #131 được hợp nhất. CI của commit này đã hoàn tất 7/7 job; các kết quả CI và kiểm thử thủ công được phân biệt riêng. Trạng thái "đã có" phản ánh chức năng/mã nguồn đã được ghi nhận, không đồng nghĩa mọi trường hợp đã được kiểm thử trên môi trường thực tế.

## 1. Tổng quan tiến độ

**Tiến độ tổng thể ước tính: 96,5% (làm tròn: 97%)** (trung bình tỷ lệ 8 giai đoạn: 93%, 100%, 99%, 99%, 99%, 95%, 88%, 99%). Điều chỉnh dựa trên các phần việc có mã nguồn và bằng chứng mới: cấu hình proxy tin cậy có kiểm tra đầu vào; luồng cập nhật hồ sơ được kiểm thử từ trình duyệt đến PostgreSQL và qua reload; gia cố kiểm tra chain ID khi deploy/xác minh Audit Registry. Đây là ước lượng mức hoàn thiện phạm vi chức năng và kiểm thử tự động của đồ án, không phải tỷ lệ test pass hay tuyên bố sẵn sàng production. CI mới nhất trên commit `0dfe90e5055ce294b11a483422849320c80b53dc` PASS 7/7 job: Frontend Node.js 22/24, Backend Node.js 22/24, Blockchain, Audit Integration và Browser E2E. Kết quả này xác nhận pipeline tự động, không thay thế nghiệm thu thủ công trên máy cá nhân. Các phần còn lại gồm triển khai Sepolia thật, KMS/HSM, Redis/API gateway cho nhiều replicas, kiểm thử thiết bị/trình duyệt bổ sung, staging/production, tải và security review độc lập.

| STT | Giai đoạn | Trạng thái | 📊 **TIẾN ĐỘ HOÀN THÀNH** | Nội dung đã có | Việc còn cần làm | Chi tiết nhiệm vụ |
|---|---|---|---:|---|---|
| 1 | Nền tảng Node.js | Đã kiểm tra tương thích Frontend và Backend trên Node.js 22 và 24 | 🟩 **93%** | Node.js, NPM, ES Modules, TypeScript, Express 5, module backend, scripts build/dev, Prisma Adapter; env schema kiểm tra port, CORS origin, HTTPS production, Audit Reader/Publisher và `TRUST_PROXY_HOPS` (0–10, mặc định 0); Backend build/test trên Node.js 22 và 24. | Chốt phiên bản/runtime trên máy triển khai và xác minh khởi động với secret manager thực tế; Frontend/Blockchain vẫn dùng Node.js 22 trong CI. | [Xem chi tiết](docs/tien-do/01_NODEJS_TYPESCRIPT_EXPRESS.md) |
| 2 | RESTful API | Đã triển khai và kiểm thử gần đầy đủ nghiệp vụ chính | 🟩 **100%** | Các API nghiệp vụ cốt lõi: đăng nhập/hồ sơ/mật khẩu, sinh viên, lớp học, election, ứng viên, quyền tham gia, bỏ phiếu, lịch sử biên nhận, kết quả và Rules; HTTP/PostgreSQL integration; Browser E2E xác minh cập nhật hồ sơ, dữ liệu trả về và trạng thái sau reload; body parser chuẩn hóa JSON sai 400, payload quá 1 MB 413, encoding không hỗ trợ 415. | Còn kiểm thử tải và rà soát API contract trước triển khai. | [Xem chi tiết](docs/tien-do/02_RESTFUL_API.md) |
| 3 | Middleware và xác thực | Đã gia cố HTTP security, cache protection và giới hạn đăng nhập theo IP/tài khoản | 🟩 **99%** | JWT HS256 và claim validation; cấu hình Express chỉ tin số lớp proxy do vận hành khai báo (`TRUST_PROXY_HOPS`, mặc định 0); security headers cho API; CSP; Cache-Control no-store/Pragma no-cache/Expires 0; JSON parser errors trả 400/413/415; log không ghi body lỗi/validation payload; login rate limit 10 request/IP/15 phút và 30 request/mã sinh viên/15 phút (mã sinh viên được băm SHA-256 làm khóa); bộ đếm có giới hạn dung lượng, không đẩy bỏ record còn hiệu lực; unit/HTTP tests cho headers, cache protection, rate limit theo IP/tài khoản và chống rò nội dung body; CI #51092391202 xác nhận 5/5 job pass. | Còn Redis/API gateway limiter dùng chung khi chạy nhiều replicas, token revocation/session, kiểm thử tải và security review độc lập. | [Xem chi tiết](docs/tien-do/03_MIDDLEWARE_JWT_PHAN_QUYEN.md) |
| 4 | Tích hợp cơ sở dữ liệu | Đã triển khai và kiểm thử toàn vẹn/transaction | 🟩 **99%** | PostgreSQL 16, Prisma migrations, quan hệ và unique constraints, Serializable transaction, rollback, concurrent voting, Rules snapshot/RuleExecution, backup/restore trên database tạm; Browser E2E cập nhật hồ sơ Student qua API và xác nhận dữ liệu tồn tại sau reload trên PostgreSQL thật. | Còn migration rehearsal và restore drill trên môi trường triển khai; không thao tác production khi chưa có phê duyệt. | [Xem chi tiết](docs/tien-do/04_POSTGRESQL_PRISMA_TRANSACTION.md) |
| 5 | Rules Engine bằng JavaScript/TypeScript | Đã hoàn thiện phần nghiệp vụ và gia cố fail-closed | 🟩 **99%** | Fixed Rules F01–F07; Dynamic Rules; AND/OR/NOT/SEQUENCE; whitelist; snapshot; execution history; GLOBAL/GROUP_ONLY; soft delete/restore; giới hạn cây 8 cấp/200 node/50 mục; kiểm tra NOT, operand mơ hồ, kiểu số và finite number. CI unit/API/Browser đều xanh. | Còn kiểm thử tải chuyên biệt và review bảo mật độc lập cho cấu hình luật. | [Xem chi tiết](docs/tien-do/05_DYNAMIC_RULES_ENGINE.md) |
| 6 | File System và Automation | Đã bổ sung kiểm tra toàn vẹn backup và restore an toàn | 🟩 **95%** | CSV/Excel; JSONL request log; backup `.partial` được promote nguyên tử; retention; restore có xác nhận; request report CSV; `npm run maintenance:daily` chạy backup rồi report. CI #603/#611 xác nhận build/test, backup/restore và orchestration. | Còn cấu hình lịch trên máy triển khai, giám sát job, kiểm tra backup/restore trên staging và restore drill production. | [Xem chi tiết](docs/tien-do/06_FILE_SYSTEM_AUTOMATION.md) |
| 7 | Tích hợp Blockchain | Đã kiểm thử reorg và gia cố xác nhận receipt/metadata của quy trình deploy Audit Registry lên Sepolia | 🟩 **88%** | Contract prototype và Audit Registry; Backend publisher/verify/reconcile; salted commitment; mã hóa payload; worker kiểm tra canonical receipt/block; CI audit integration mô phỏng reorg bằng Hardhat snapshot/revert, mine block thay thế tại cùng chiều cao và xác nhận canonical block hash thay đổi; chạy worker thật với Prisma/PostgreSQL; workflow deploy Sepolia thủ công có chain ID preflight, xác minh code hash, receipt thành công, owner/deployer và artifact metadata; CI xác minh deployment receipt trên Hardhat local. | Còn deploy/xác minh thực tế trên Sepolia, multi-replica coordination, KMS/HSM, threat-model và security review. Prototype EVoting.sol không ẩn danh; không dùng cho bầu cử thật. | [Xem chi tiết](docs/tien-do/07_BLOCKCHAIN_SMART_CONTRACT.md) |
| 8 | Kiểm thử, triển khai và tài liệu | CI và Browser E2E bao phủ nghiệp vụ và cấu hình bảo mật | 🟩 **99%** | CI 7 job/matrix; Frontend lint/build và Backend build/test trên Node.js 22/24; PostgreSQL migration/integration; backup/restore có SHA-256 và test từ chối dump bị sửa; Audit Integration/reorg; Chromium E2E Admin/Student và responsive 390/768/1280px; env config, security headers, body parser errors, log sanitization, cache protection và login throttling có unit/HTTP tests. | Còn nghiệm thu UI trực quan trên thiết bị, triển khai/testnet, báo cáo và video demo. | [Kiểm thử & triển khai](docs/tien-do/08_KIEM_THU_TRIEN_KHAI_TAI_LIEU.md) · [Giao diện quản trị](docs/tien-do/09_GIAO_DIEN_QUAN_TRI.md) |

> **Chú giải màu:** 🟩 Từ 70% trở lên · 🟨 Từ 20% đến dưới 70% · 🟥 Dưới 20%.  
> **Cách hiểu phần trăm:** Đây là ước lượng tiến độ theo khối lượng chức năng đã được ghi nhận so với phạm vi cần hoàn thiện của từng giai đoạn. Không nên hiểu 85% là đã kiểm thử đạt 85% hay 85% số API đã pass. Tỷ lệ sẽ được điều chỉnh khi có thêm mã nguồn, test và bằng chứng triển khai.

## 2. Tài liệu chi tiết theo từng giai đoạn

Mỗi dòng trong bảng tiến độ có liên kết đến tài liệu nhiệm vụ tương ứng. Giai đoạn 8 gồm hai tài liệu riêng để tách phần kiểm thử/triển khai khỏi phần hoàn thiện giao diện quản trị.

## 3. Chi tiết các chức năng nghiệp vụ đã có

### Backend và API
- Endpoint cấp quyền tham gia bầu cử chỉ chấp nhận tài khoản có vai trò `STUDENT`; đã bổ sung kiểm thử PostgreSQL/API để xác nhận tài khoản `ADMIN` bị từ chối và không tạo bản ghi Eligibility.
- Đăng nhập, lấy thông tin tài khoản và xác thực JWT.
- Quản lý sinh viên và lớp học.
- Quản lý cuộc bầu cử, ứng viên và danh sách người đủ điều kiện.
- Sinh viên xem cuộc bầu cử đủ điều kiện và gửi phiếu.
- API lịch sử tham gia `/api/elections/my/participations` chỉ cho vai trò `STUDENT`, trả mã biên nhận/thời điểm/tên cuộc bầu cử từ `VoteParticipation`, không truy vấn hoặc tiết lộ ứng viên trong `Ballot`.
- Admin xem kết quả tổng hợp sau khi cuộc bầu cử đóng.
- Worker lịch bầu cử tự động kiểm tra mỗi 15 giây: mở cuộc bầu cử đã đến giờ khi Rules đạt, giữ trạng thái SCHEDULED khi Rules không đạt hoặc chưa đến giờ, đóng cuộc bầu cử hết hạn và không mở muộn cuộc bầu cử đã quá hạn kết thúc.
- Kiểm tra quyền tham gia và trạng thái cuộc bầu cử trước khi nhận phiếu.

### Toàn vẹn dữ liệu bỏ phiếu
- Tách bảng `VoteParticipation` và `Ballot`; bảng lá phiếu không lưu trực tiếp `studentId`.
- Dùng transaction để ghi nhận lượt tham gia và lá phiếu.
- Unique constraint trên cặp `(electionId, studentId)` trong `VoteParticipation` nhằm ngăn bỏ phiếu nhiều lần.
- Không cung cấp API sửa lá phiếu đã ghi nhận.
- Kiểm tra số lượt tham gia và số lá phiếu trước khi công bố kết quả.

> Thiết kế tách bảng giúp giảm liên kết trực tiếp giữa danh tính và lựa chọn trong mô hình dữ liệu ứng dụng; không nên tuyên bố ẩn danh tuyệt đối nếu chưa có đánh giá bảo mật độc lập đối với database, log, quyền truy cập và vận hành.

### Lịch bầu cử tự động và kiểm thử tích hợp (PR #100–#103)
- PR #100: kiểm thử worker tự đóng cuộc bầu cử OPEN hết hạn và đóng cuộc bầu cử SCHEDULED đã quá cả thời điểm bắt đầu/kết thúc mà không mở muộn.
- PR #101: kiểm thử tự động mở cuộc bầu cử đến giờ khi Rules đạt; xác nhận khóa Rules, lưu một snapshot bất biến và ghi RuleExecution; trường hợp Rules không đạt phải giữ SCHEDULED và gỡ snapshot tạm.
- PR #102: kiểm thử cuộc bầu cử chưa đến giờ bắt đầu vẫn giữ trạng thái SCHEDULED sau khi worker chạy.
- PR #103: kiểm thử worker chạy lặp sau khi mở không làm đổi trạng thái, không tạo RuleExecution trùng và không nhân đôi snapshot.
- Cả bốn PR đã được hợp nhất vào `main`; CI sau merge của PR #100, #101 và #102 đã xác nhận thành công 7/7 job. CI của PR #103 cũng thành công 7/7 job trước khi hợp nhất; cần theo dõi CI sau merge trên commit mới nhất.
- Các kiểm thử tích hợp PostgreSQL này xác nhận hành vi worker ở cấp cơ sở dữ liệu; không thay thế kiểm thử vận hành trên môi trường triển khai thực tế.

### Rules Engine
- Fixed Rules F01–F07 được định nghĩa trong backend.
- Dynamic Rules cấu hình theo hai giai đoạn: trước khi mở bầu cử và trước khi công bố kết quả.
- Có các toán tử so sánh và danh sách trường dữ liệu được whitelist.
- Hỗ trợ nhóm luật AND, OR, NOT và SEQUENCE.
- Có kiểm tra liên kết nhóm luật, phát hiện vòng lặp và lưu snapshot khi khóa bộ luật.
- Lưu lịch sử đánh giá luật và ngữ cảnh thực thi.


## 3.1. Hoàn thiện module quản lý dữ liệu theo yêu cầu bài tập lớn

**Module được chọn:** Quản lý sinh viên trong hệ thống E-Voting (không tạo module Product riêng). Các chức năng được triển khai trên nhánh `main`:

| Yêu cầu | Trạng thái | Cách đáp ứng |
|---|---|---|
| Phân trang 10–15 bản ghi | Đã triển khai | Hiển thị 10 sinh viên mỗi trang. |
| Thêm mới | Đã có | Tạo tài khoản sinh viên, kiểm tra dữ liệu và mã/email trùng. |
| Cập nhật | Đã có | Cập nhật mã, họ tên, email và lớp. |
| Xem chi tiết | Đã triển khai | Mở cửa sổ chi tiết bản ghi sinh viên. |
| Xóa một bản ghi | Đã có | Xóa từng tài khoản qua API hiện tại. |
| Xóa nhiều bản ghi | Đã triển khai | Chọn nhiều sinh viên và xử lý xóa lần lượt qua API; thông báo số lượng thành công/thất bại. |
| Tìm kiếm | Đã có | Tìm theo mã, họ tên, email và thông tin lớp; kết hợp lọc lớp. |
| Sao chép một bản ghi | Đã triển khai | Sao chép thông tin vào biểu mẫu tạo mới, tự điền mã/email dạng bản sao để người quản trị kiểm tra. |
| Sao chép nhiều bản ghi | Đã triển khai | Sao chép các bản ghi đã chọn vào clipboard dưới dạng JSON. |
| Nhập/xuất dữ liệu | Đã có/hoàn thiện | Nhập CSV/Excel; xuất danh sách sinh viên thành CSV hoặc JSON. |
| Ẩn/hiện cột | Đã triển khai | Tùy chọn hiển thị mã, họ tên, email, lớp và vai trò. |
| Phím tắt CRUD | Đã triển khai | Alt + Shift + N: thêm; Alt + Shift + U: sửa sinh viên đã chọn; Alt + Shift + D: xóa sinh viên đã chọn (có xác nhận); Alt + Shift + F: tìm kiếm; Ctrl + Shift + E: xuất JSON. Phím tắt không chạy khi đang nhập trong ô biểu mẫu. |

**Lưu ý kiểm thử:** Các thay đổi giao diện và thao tác đã được ghi nhận trên GitHub. Cần chạy build Frontend và kiểm thử trực tiếp các thao tác với Backend/PostgreSQL trước khi xác nhận hoàn thành toàn bộ module. Chọn tất cả chỉ áp dụng cho các bản ghi trên trang hiện tại; bộ lọc tìm kiếm/lớp đưa phân trang về trang đầu. Sao chép một sinh viên không tự đặt mật khẩu mặc định; quản trị viên phải nhập mật khẩu tạm thời trước khi tạo tài khoản.

## 4. Các đầu việc tiếp theo theo thứ tự ưu tiên

| Ưu tiên | Đầu việc | Kết quả cần đạt |
|---|---|---|
| P0 | Mở rộng kiểm thử Middleware và xác thực | Đã có test Middleware/Error/JWT, request logger, 6 test HTTP API và 1 test PostgreSQL constraint/rollback; CI build, migrate và test đều thành công. Tiếp tục kiểm thử API nghiệp vụ và bỏ phiếu đồng thời. |
| P0 | Viết bộ kiểm thử cho API và bỏ phiếu | Có test cho quyền truy cập, token, CRUD, bỏ phiếu trùng, gửi đồng thời, trạng thái bầu cử và rollback. |
| P1 | Hoàn thiện Automation bằng Node.js | CI đã xác nhận retention backup quá hạn, backup PostgreSQL 16, từ chối restore khi tên xác nhận sai, restore thành công vào database tạm riêng và xuất CSV request report đúng với log mẫu. Còn lịch tự động và kiểm thử vận hành trên môi trường triển khai. |
| P1 | Hoàn thiện test Rules Engine | Đã có 10 test đơn vị AND/OR/NOT/SEQUENCE, 3 test mock Prisma và test PostgreSQL thật cho snapshot, khóa idempotent, RuleExecution, API mở election đạt/không đạt, rollback transaction khi lỗi PostgreSQL và API công bố kết quả theo snapshot đạt/không đạt; còn rà soát giới hạn độ sâu/kích thước nhóm luật. |
| P2 | Phát triển Smart Contract | Prototype bỏ phiếu có 13 test Mocha; `ElectionAuditRegistry.sol` có 7 test; Backend neo (PR #36), API đối soát/xác minh (PR #37), UI (PR #38), worker (PR #39), deploy Registry (PR #40), Global/Group Rules (PR #41), gia cố UI kiểm toán (PR #42) và theo dõi reorg (PR #44) đã merge. CI PR #44: Backend 56/56 tests, Frontend build và Blockchain build/test/deploy mô phỏng đều pass. Đã có mô phỏng reorg local-chain qua PR #45; CI run #50803983444 pass. Còn kiểm thử reorg trên testnet, tích hợp Backend–RPC–PostgreSQL, KMS/HSM và đánh giá bảo mật. |
| P2 | Tích hợp ethers.js | Backend gửi giao dịch, nhận transaction hash, theo dõi receipt/trạng thái và xử lý lỗi RPC. |
| P2 | Kiểm thử và tài liệu cuối kỳ | API docs, báo cáo học phần, hướng dẫn demo và video demo. |

## 5. Tiêu chí xác nhận hoàn thành

Không chuyển một giai đoạn sang "Hoàn thành" chỉ vì đã có file hoặc giao diện. Cần có bằng chứng phù hợp:

- **Nền tảng/API:** build thành công và kiểm thử endpoint bằng request thực tế.
- **Middleware:** test được luồng hợp lệ, thiếu token, token sai/hết hạn, sai vai trò và lỗi server.
- **Database:** kiểm tra quan hệ, transaction, rollback, constraint và dữ liệu đồng thời.
- **Rules:** test từng toán tử, nhóm lồng nhau, điều kiện thiếu/không hợp lệ, snapshot và lịch sử thực thi.
- **Automation:** chạy được backup, restore thử trên môi trường kiểm thử và xuất được báo cáo.
- **Blockchain:** compile, test contract, deploy lên mạng thử nghiệm, gọi được từ backend và xác nhận transaction receipt.
- **Kiểm thử/tài liệu:** có kết quả test, hướng dẫn tái lập, báo cáo và video demo.

## 6. Quy ước cập nhật bảng tiến độ

Mỗi khi hoàn thành một đầu việc:
1. Cập nhật trạng thái và tỷ lệ ước tính tại bảng tương ứng.
2. Ghi rõ bằng chứng: đường dẫn file, API, test hoặc PR/commit.
3. Chỉ tăng tỷ lệ khi có thay đổi thực tế và bằng chứng phù hợp.
4. Không ghi thông tin bí mật như mật khẩu, JWT secret, private key hoặc chuỗi kết nối thật vào tài liệu.

---
*Tài liệu tiến độ được lập từ tình trạng mã nguồn và tài liệu đã rà soát; các mục chưa được kiểm thử trực tiếp được ghi rõ là cần xác minh, không mặc định là đã hoàn thành.*


## 3.2. Biểu mẫu nghiệp vụ phục vụ yêu cầu học phần

| Biểu mẫu/yêu cầu tham khảo | Cách thể hiện trong E-Voting | Trạng thái |
|---|---|---|
| Danh sách sản phẩm | Danh sách cuộc bầu cử và danh sách ứng viên | Đã có |
| Chi tiết sản phẩm | Chi tiết cuộc bầu cử, thời gian, trạng thái và ứng viên | Đã có |
| Hóa đơn | Biên nhận điện tử xác nhận lượt tham gia bỏ phiếu | Đã bổ sung giao diện |
| Thanh toán | Luồng xác nhận và gửi lá phiếu; không phát sinh thanh toán tiền | Đã có |
| Đăng ký | Tạo tài khoản sinh viên | Quản trị viên tạo tài khoản; chưa có đăng ký công khai |
| Đăng nhập | Đăng nhập bằng mã sinh viên và mật khẩu | Đã có |
| Liên hệ | Biểu mẫu gửi câu hỏi/góp ý | Chưa triển khai |

### Biên nhận điện tử sau khi bỏ phiếu
- Sau khi API ghi nhận phiếu thành công, giao diện hiển thị biên nhận gồm mã biên nhận, tên cuộc bầu cử, mã sinh viên, họ tên, thời điểm và trạng thái.
- Có chức năng in biên nhận.
- Biên nhận **không hiển thị ứng viên đã chọn**, không chứa nội dung lá phiếu và không được dùng để tra cứu lựa chọn; mục tiêu là xác nhận lượt tham gia nhưng không làm lộ tính bí mật của lá phiếu.
- Mã biên nhận sử dụng ID của bản ghi `VoteParticipation` (lượt tham gia), không sử dụng ID của `Ballot` (lá phiếu). API không trả mã bản ghi lá phiếu về giao diện. Đây là mã tham chiếu kỹ thuật, chưa phải mã xác minh độc lập hoặc bằng chứng blockchain.
- Cần kiểm thử thao tác bỏ phiếu thành công, in biên nhận, đóng biên nhận và trường hợp API trả lỗi trước khi đánh dấu hoàn tất.

**Giới hạn đối chiếu đề bài:** Đây là cách ánh xạ các ví dụ biểu mẫu sang nghiệp vụ bầu cử. E-Voting không có danh mục hàng hóa, hóa đơn bán hàng hoặc cổng thanh toán. Nếu giảng viên yêu cầu đúng module Product với các trường ProductID, ProductName, Quantity, Unit, Price..., cần triển khai module Product riêng; không nên mô tả biên nhận bỏ phiếu là hóa đơn thương mại.
- Quy ước thời gian bỏ phiếu thống nhất: `startAt` được tính, `endAt` không được tính; Backend và giao diện đã đồng bộ với Smart Contract, bổ sung PostgreSQL integration test từ chối phiếu sau `endAt`.
## 3.3. Hoàn thiện không gian sinh viên

- Trang tổng quan sinh viên hiển thị số cuộc bầu cử đủ điều kiện, số cuộc đang mở, số lượt đã bỏ phiếu và số lượt chưa thực hiện.
- Trang Cuộc bầu cử hiển thị thời gian, trạng thái và danh sách ứng viên; trang Lá phiếu kiểm tra quyền tham gia và trạng thái trước khi cho gửi phiếu.
- Bổ sung trang Lịch sử bỏ phiếu để xem lại các lượt tham gia sau khi đăng nhập lại; có thể mở/in lại biên nhận.
- Bổ sung trang Hồ sơ cá nhân ở chế độ chỉ xem, hiển thị mã sinh viên, họ tên, email và vai trò.
- API lịch sử chỉ đọc `VoteParticipation`, không nối với `Ballot` hoặc `Candidate`; không hiển thị lựa chọn ứng viên nhằm bảo vệ bí mật lá phiếu.
- Đã bổ sung PostgreSQL integration test xác nhận lịch sử có mã biên nhận và tên cuộc bầu cử nhưng không có `candidateId`; HTTP API test xác nhận ADMIN bị từ chối.
- **Còn cần xác minh:** kiểm thử trực tiếp giao diện trên trình duyệt ở kích thước desktop/mobile và E2E toàn luồng đăng nhập → xem quyền → bỏ phiếu → tải lại trang → xem/in biên nhận.
## 3.4. Giới hạn danh sách cuộc bầu cử theo quyền sinh viên

- API `GET /api/elections` hiện chỉ trả các cuộc bầu cử có bản ghi `Eligibility` của sinh viên đang đăng nhập; ADMIN vẫn xem được toàn bộ danh sách và số liệu quản trị.
- API `GET /api/elections/:id` tiếp tục kiểm tra quyền trước khi trả chi tiết; sinh viên không đủ điều kiện nhận HTTP 403.
- Bổ sung PostgreSQL integration test: sinh viên nhìn thấy cuộc bầu cử đã được cấp quyền, không nhận cuộc bầu cử chưa được cấp quyền và không mở được chi tiết cuộc bầu cử đó.
- Mục tiêu: tránh gửi dữ liệu tên/mô tả/ứng viên của các cuộc bầu cử không dành cho tài khoản sinh viên; không chỉ ẩn dữ liệu ở giao diện.
- **Còn cần xác minh:** E2E trên trình duyệt với hai tài khoản có quyền khác nhau và kiểm tra khi ADMIN thay đổi danh sách Eligibility trong lúc sinh viên đang đăng nhập.


## 3.5. Rà soát điều hướng và thông tin hồ sơ sinh viên

- Bổ sung các mục **Lịch sử bỏ phiếu** và **Hồ sơ cá nhân** vào danh sách trang mà ô tìm kiếm nhanh của sinh viên có thể điều hướng tới.
- Điều chỉnh lời chào trên trang sinh viên theo ngữ cảnh học tập, không dùng lời chào dành cho quản trị viên.
- Bỏ nhãn “Tài khoản đang hoạt động” khỏi hồ sơ vì giao diện chưa lấy trạng thái hoạt động từ một trường dữ liệu chuyên biệt; tránh hiển thị trạng thái không có căn cứ.
- Phạm vi thay đổi chỉ nằm ở giao diện frontend/src/App.tsx; không sửa API, cơ sở dữ liệu, xác thực hoặc nghiệp vụ bỏ phiếu.
- **Cần xác minh sau cập nhật:** tìm kiếm nhanh với các từ khóa “lịch sử”, “hồ sơ”, “lá phiếu”; kiểm tra lời chào ở hai vai trò ADMIN/STUDENT.


## 3.6. Điều hướng nhanh từ tổng quan đến lá phiếu

- Khi sinh viên chọn **Tham gia bỏ phiếu** trên thẻ cuộc bầu cử đang mở, giao diện lưu đúng mã cuộc bầu cử, xóa lựa chọn ứng viên cũ và chuyển sang trang Lá phiếu.
- Với cuộc bầu cử chưa mở, đã kết thúc hoặc sinh viên đã bỏ phiếu, nút vẫn chỉ mở trang trạng thái chung, không tự chọn cuộc bầu cử để gửi phiếu.
- Không thay đổi API hoặc quy tắc xác thực; Backend vẫn là nơi quyết định quyền và thời gian bỏ phiếu.


## 3.7. Xóa dữ liệu cá nhân khỏi giao diện khi đăng xuất

- Khi đăng xuất, giao diện xóa lịch sử tham gia, lỗi tải lịch sử, biên nhận đang mở, trạng thái quyền bỏ phiếu và lựa chọn cuộc bầu cử/ứng viên đang chọn khỏi state phía trình duyệt.
- Mục đích: tránh hiển thị tạm dữ liệu của tài khoản trước nếu một sinh viên khác đăng nhập trên cùng trình duyệt.
- Không thay đổi dữ liệu lịch sử trên máy chủ hoặc bản ghi bỏ phiếu trong cơ sở dữ liệu.


## 3.11. Kiểm thử ranh giới thời gian bỏ phiếu trên Smart Contract

- Bổ sung Hardhat test kiểm tra thời điểm đúng bằng `endAt`: giao dịch bỏ phiếu phải bị từ chối với lỗi `ElectionNotInVotingWindow`.
- Xác nhận sau giao dịch bị từ chối, `hasVoted` vẫn là `false`, tổng phiếu vẫn bằng 0 và số phiếu ứng viên không thay đổi.
- Kiểm thử dùng mạng Hardhat mô phỏng và helper điều khiển thời gian; không gửi giao dịch lên testnet/mainnet.
- Quy ước cửa sổ bỏ phiếu `[startAt, endAt)` được kiểm tra riêng ở Smart Contract, đồng bộ với Backend.
- Chỉ đánh dấu hoàn tất sau khi workflow Blockchain chạy test thành công.

## 3.10. Kiểm thử tính nguyên tử của giao dịch bỏ phiếu

- Bổ sung kiểm thử tích hợp PostgreSQL gọi endpoint bỏ phiếu thật.
- Tạo trigger kiểm thử làm phát sinh lỗi có chủ đích khi chèn bản ghi `Ballot`.
- Xác nhận API trả lỗi máy chủ và transaction rollback cả `VoteParticipation`, không để lại biên nhận tham gia khi lá phiếu chưa được ghi.
- Trigger và function chỉ tồn tại trong phạm vi kiểm thử, được xóa trong khối `finally`; không thay đổi schema hoặc logic bỏ phiếu đang chạy.
- Chờ GitHub Actions xác nhận test tích hợp mới trước khi coi đầu việc này đã hoàn tất.

## 3.9. Mở rộng kiểm thử các trường hợp từ chối bỏ phiếu

- Bổ sung PostgreSQL integration test gọi HTTP API thật để xác nhận dữ liệu đầu vào sai định dạng bị từ chối.
- Kiểm tra sinh viên không thể gửi ứng viên thuộc cuộc bầu cử khác.
- Kiểm tra tài khoản ADMIN không thể gửi lá phiếu qua API dành cho STUDENT.
- Kiểm tra sinh viên không có Eligibility bị từ chối và không tạo `VoteParticipation` hoặc `Ballot`.
- Giữ nguyên các kiểm thử đã có về bỏ phiếu đồng thời (chỉ một request thành công), thời điểm `endAt` không được tính, lịch sử không tiết lộ ứng viên và tính nhất quán giữa lượt tham gia với lá phiếu.
- Các kiểm thử mới cần được GitHub Actions chạy thành công trước khi xác nhận hoàn tất đợt cập nhật; chưa thay đổi logic ghi phiếu đang hoạt động.

## 3.8. Giữ nguyên trang đang mở sau khi tải lại

- Lưu tên trang hiện tại vào `sessionStorage` với khóa `evoting_active_section` khi người dùng đã đăng nhập.
- Khi tải lại trình duyệt, khôi phục trang gần nhất thay vì luôn quay về **Tổng quan**.
- Kiểm tra danh sách trang hợp lệ theo vai trò ADMIN/STUDENT; nếu trang đã lưu không thuộc quyền truy cập của tài khoản hiện tại thì chuyển về **Tổng quan**.
- Khi đăng xuất, xóa khóa trang đã lưu để không mang trạng thái điều hướng sang tài khoản khác.
- Chỉ lưu tên trang; không lưu token, dữ liệu cá nhân, lá phiếu hoặc lựa chọn ứng viên bổ sung vào khóa này.


## 3.12. Tự cập nhật trạng thái thời gian bỏ phiếu trên giao diện

- Giao diện cập nhật đồng hồ nội bộ mỗi 15 giây khi người dùng giữ trang mở.
- Các khu vực Tổng quan sinh viên, Chi tiết cuộc bầu cử và Lá phiếu dùng cùng mốc thời gian cập nhật để tự chuyển trạng thái khi đến `startAt` hoặc `endAt`, không yêu cầu tải lại trang.
- Backend vẫn là nơi quyết định cuối cùng: API chỉ nhận phiếu trong cửa sổ thời gian `[startAt, endAt)`; đồng hồ Frontend chỉ phục vụ hiển thị và trải nghiệm.
- Phạm vi thay đổi: `frontend/src/App.tsx`; không thay đổi API, database hoặc Smart Contract.
- Trạng thái: đã triển khai trên nhánh `fix/voting-window-live-refresh`, PR #31; chờ GitHub Actions xác nhận build.

### 3.13. Kiểm thử chặn bỏ phiếu trước giờ bắt đầu

- Bổ sung PostgreSQL integration test gọi trực tiếp API bỏ phiếu với cuộc bầu cử đã ở trạng thái `OPEN` nhưng thời điểm hiện tại vẫn trước `startAt`.
- Xác nhận API trả HTTP 409 và không tạo `VoteParticipation` hoặc `Ballot`.
- Bổ sung trường hợp ID cuộc bầu cử đúng định dạng UUID nhưng không tồn tại: API phải trả HTTP 404.
- Các kiểm thử chạy trong transaction/database PostgreSQL CI; không thay đổi logic nghiệp vụ hoặc giao diện.

### 3.14. Kiểm thử bất biến danh sách người đủ điều kiện trên Smart Contract

- Bổ sung Hardhat test xác nhận địa chỉ ví zero và mã cuộc bầu cử không tồn tại bị từ chối.
- Kiểm tra cấp quyền lặp lại không làm tăng bộ đếm; thu hồi lặp lại không làm giảm bộ đếm lần thứ hai hoặc gây underflow.
- Kiểm tra cấp lại quyền sau khi thu hồi cập nhật đúng mapping và `eligibleVoterCount`.
- Chỉ bổ sung kiểm thử, không thay đổi logic contract hoặc dữ liệu đang triển khai.
- Chờ CI Blockchain chạy thành công trước khi xác nhận đầu việc.


### 3.15. Rà soát kiến trúc tích hợp Backend – Blockchain

- Xác nhận contract prototype hiện tại là minh bạch, không ẩn danh: `candidateId` xuất hiện trong calldata và địa chỉ gửi giao dịch công khai.
- Chốt định hướng giai đoạn đầu: PostgreSQL tiếp tục là nguồn dữ liệu nghiệp vụ; Blockchain chỉ nhận commitment của snapshot kết quả đã chốt, không nhận từng lá phiếu hoặc dữ liệu định danh.
- Bổ sung yêu cầu salt ngẫu nhiên mật mã, canonicalization có version, idempotency, theo dõi transaction confirmation, xử lý RPC/reorg và quản lý khóa riêng.
- Ghi rõ giới hạn: commitment chứng minh snapshot không đổi sau khi neo, không tự chứng minh quy trình kiểm phiếu đúng và không phải ZKP/ẩn danh.
- Đây là tài liệu kiến trúc trước triển khai; chưa thêm ethers.js hoặc thay đổi luồng bỏ phiếu hiện tại.


### 3.16. Xây dựng hợp đồng neo commitment kiểm toán kết quả

- Thêm contract độc lập `contracts/ElectionAuditRegistry.sol`; không sửa `EVoting.sol` và không thay đổi luồng bỏ phiếu hiện tại.
- Chỉ owner của contract được quyền gửi commitment; dữ liệu on-chain chỉ gồm mã cuộc bầu cử dạng `bytes32` ngẫu nhiên/opaque và commitment `bytes32` đã được tạo từ snapshot + salt ở Backend.
- Từ chối mã cuộc bầu cử hoặc commitment bằng zero; cùng một commitment gửi lặp lại được xử lý idempotent; commitment khác cho cùng mã cuộc bầu cử bị từ chối, không thể ghi đè.
- Event chỉ phát ra mã tham chiếu opaque và commitment; không nhận hoặc phát tán mã sinh viên, địa chỉ ví cử tri, ứng viên, lá phiếu hay salt.
- Bổ sung 7 Hardhat tests: quyền publisher, giá trị zero, lưu và phát event, idempotency, chống ghi đè và cô lập dữ liệu giữa các mã cuộc bầu cử.
- Giới hạn: contract chỉ kiểm soát quyền ghi và tính bất biến của commitment; không tự xác minh cuộc bầu cử đã đóng, snapshot có đúng hay phép kiểm phiếu có chính xác. Backend phải chỉ gọi sau khi trạng thái đóng và Rules Engine cho phép công bố.
- Trạng thái: đã merge vào `main` qua PR #35; GitHub Actions xác nhận Backend, Frontend và Blockchain đều thành công. Chưa triển khai Sepolia.


### 3.17. Tích hợp Backend với Smart Contract kiểm toán Blockchain

- Thêm Prisma model `ElectionAuditAnchor` và migration để lưu electionRef opaque, commitment, chain ID, contract address, transaction hash, block number, trạng thái PENDING/CONFIRMED/FAILED và dữ liệu xác minh được mã hóa.
- Thêm snapshot kết quả phiên bản 1; chỉ chứa số liệu tổng hợp và mã tham chiếu ứng viên đã băm, không chứa mã sinh viên, tên/mã ứng viên hoặc lựa chọn của từng cử tri.
- Tạo salt 32 byte bằng CSPRNG; canonicalize JSON; tính commitment Keccak-256 có domain separation.
- Mã hóa snapshot và salt bằng AES-256-GCM trước khi lưu PostgreSQL; không lưu salt dạng rõ.
- Thêm ethers.js publisher adapter: xác minh chain ID, runtime bytecode hash theo allowlist, địa chỉ owner/publisher và commitment đã tồn tại trước khi gửi giao dịch.
- Thêm API Admin `POST /api/elections/:id/audit-anchor` và `GET /api/elections/:id/audit-anchor`; chỉ neo khi election CLOSED, participationCount khớp ballotCount, tổng phiếu theo ứng viên khớp tổng phiếu và Rules Engine cho phép công bố.
- Lưu transaction hash ngay sau khi broadcast; chỉ chuyển CONFIRMED khi receipt thành công và đủ confirmations. Giao dịch chưa rõ kết quả được giữ PENDING để tránh gửi trùng.
- Bổ sung 6 unit tests cho canonical JSON, commitment xác định, thay đổi snapshot/salt, AES-GCM round-trip, phát hiện sửa dữ liệu và input không hợp lệ.
- CI run #50792831213 trên head cuối PR #36: Backend Prisma generate/migrate/build và 47/47 tests thành công; Frontend build và Blockchain build/test/deploy mô phỏng thành công.
- Giới hạn còn lại: chưa chạy Sepolia thật; chưa có job đối soát PENDING và API xác minh on-chain độc lập; khóa mã hóa/publisher key cần KMS/HSM hoặc secret manager khi triển khai production.
- Trạng thái: đã merge vào `main` qua PR #36 (commit `e3e4384`); CI run #50792831213 thành công ở cả Backend, Frontend và Blockchain; Backend 47/47 tests. Chưa triển khai Sepolia và chưa yêu cầu cập nhật code local.


### 3.18. Đối soát giao dịch và xác minh commitment Blockchain

- Thêm API Admin `POST /api/elections/:id/audit-anchor/reconcile` để kiểm tra transaction receipt, trạng thái thành công/thất bại, số confirmation và commitment thực tế trong registry.
- Giao dịch chưa có receipt hoặc chưa đủ confirmation tiếp tục giữ trạng thái PENDING; chỉ chuyển CONFIRMED khi receipt thành công, registry lưu đúng commitment và đạt ngưỡng confirmations.
- Giao dịch revert, commitment xung đột hoặc receipt thành công nhưng registry không có đúng commitment được đánh dấu FAILED để quản trị viên kiểm tra.
- Thêm API Admin `GET /api/elections/:id/audit-anchor/verify`: giải mã payload nội bộ, tính lại commitment từ snapshot + salt, sau đó đọc commitment trên Blockchain và trả hai kết quả off-chain/on-chain.
- API xác minh không trả snapshot hoặc salt ra client; chỉ trả trạng thái kiểm tra và metadata. Trường `verified` chỉ true khi bản ghi đã CONFIRMED và cả commitment off-chain/on-chain đều khớp.
- Đối soát/xác minh bắt buộc dùng đúng chain ID, contract address và runtime bytecode hash đã lưu trong bản ghi; từ chối nếu cấu hình môi trường trỏ sang mạng hoặc contract khác.
- Còn cần kiểm thử API với RPC giả lập và tình huống reorg/RPC timeout; hiện chưa chạy testnet thật.
- Trạng thái: đã merge vào `main` qua PR #37 (commit `ac6d9b1`); CI run #50793861281 thành công ở Backend, Frontend và Blockchain; Backend 48/48 tests. Đây là đối soát do Admin chủ động gọi, chưa có worker định kỳ tự động.


### 3.19. Tích hợp giao diện Admin kiểm toán Blockchain

- Thêm `ElectionAuditPanel` vào trang Báo cáo, chỉ hiển thị khi Admin chọn cuộc bầu cử đã đóng.
- Cho phép Admin tạo/neo commitment, xem trạng thái PENDING/CONFIRMED/FAILED, transaction hash, block number, chain ID, contract address và runtime bytecode hash.
- Cho phép Admin đối soát giao dịch PENDING và xác minh commitment; hiển thị riêng kết quả kiểm tra off-chain và on-chain.
- Không hiển thị snapshot giải mã hoặc salt trên giao diện; không thêm dữ liệu lá phiếu/cử tri lên Blockchain.
- Hỗ trợ nội dung tiếng Việt/tiếng Anh và giao diện sáng/tối; hiển thị lỗi khi Backend chưa cấu hình RPC/contract/key.
- Trạng thái: đã merge vào `main` qua PR #38 (commit `956353f`); CI run #50794563501 thành công ở Frontend, Backend và Blockchain; Backend 48/48 tests.


### 3.20. Tự động đối soát giao dịch kiểm toán PENDING

- Thêm worker chạy nền cùng Backend; chỉ khởi động khi có RPC URL, chain ID, contract address và runtime bytecode hash hợp lệ.
- Worker truy vấn theo lô các bản ghi PENDING đã có transaction hash, kiểm tra đúng chain/contract/code hash rồi đọc receipt và commitment trong registry.
- Chỉ chuyển CONFIRMED khi transaction thành công, commitment on-chain khớp và đủ số confirmation; chuyển FAILED khi transaction revert hoặc commitment sai; giữ PENDING nếu chưa có receipt/chưa đủ confirmation.
- RPC lỗi hoặc cấu hình chain/contract không khớp không làm thay đổi bản ghi; worker ghi log và tiếp tục ở chu kỳ sau.
- Có cấu hình `AUDIT_RECONCILE_INTERVAL_MS` và `AUDIT_RECONCILE_BATCH_SIZE`; worker không chạy nếu chưa cấu hình Blockchain reader.
- Bổ sung 4 unit tests cho trạng thái CONFIRMED, FAILED, PENDING và bỏ qua bản ghi khác chain/contract.
- Trạng thái: đã merge vào `main` qua PR #39 (commit `2417048`); CI run #50795121902 thành công ở Backend, Frontend và Blockchain; Backend 52/52 tests.


### 3.21. Script triển khai ElectionAuditRegistry

- Thêm `scripts/deploy-audit-registry.ts` để deploy riêng `ElectionAuditRegistry` lên Sepolia hoặc Hardhat local.
- Script đợi receipt, đọc runtime bytecode và in JSON gồm chain ID, deployer, owner, contract address, runtime code hash, transaction hash và block number.
- Thêm lệnh `npm run deploy:audit-registry` và `npm run deploy:audit-registry:local`; CI chạy deploy mô phỏng để kiểm tra script.
- Bổ sung tài liệu cấu hình Hardhat keystore, chuyển quyền owner sang publisher wallet chuyên dụng và điền các biến `AUDIT_*` của Backend.
- Không triển khai Sepolia thật trong CI; không lưu RPC/private key/AES key trong repository.
- Trạng thái: đã merge vào `main` qua PR #40 (commit `49fc25f`); CI run #50795630752 thành công ở Backend, Frontend và Blockchain; Backend 52/52 tests; script deploy Audit Registry chạy thành công trên Hardhat mô phỏng.


### 3.22. Global/Group Rules và xóa mềm luật

- Bổ sung phạm vi `GLOBAL` và `GROUP_ONLY`; luật GLOBAL tự động áp dụng ở đúng phase cho mọi cuộc bầu cử, luật GROUP_ONLY chỉ áp dụng khi được gắn vào nhóm.
- Rules Engine đánh giá đồng thời luật toàn cục và cây luật theo nhóm theo logic AND; các luật trong snapshot đã khóa tiếp tục được dùng nhất quán khi mở bầu cử và công bố kết quả.
- Snapshot phiên bản mới lưu riêng `group` và `globalRules`; hỗ trợ đọc snapshot cũ để tương thích dữ liệu hiện có.
- Bổ sung `deletedAt` và xóa mềm: luật bị xóa sẽ tắt, không còn được thực thi/gắn vào nhóm; dữ liệu và lịch sử execution vẫn được giữ.
- Bổ sung API khôi phục luật; luật sau khi khôi phục vẫn ở trạng thái tắt để Admin chủ động bật lại.
- Cải thiện thao tác mở bầu cử trong transaction Serializable; nếu luật không đạt, rollback snapshot mới nhưng vẫn giữ RuleExecution để audit và cho phép Admin sửa cấu hình.
- Bổ sung UI chọn phạm vi, lọc trạng thái, khôi phục và xóa mềm; cập nhật kiểm thử PostgreSQL cho luật GLOBAL không có group và luồng xóa/khôi phục.
- Trạng thái: đã merge vào `main` qua PR #41 (commit `e27f638`); CI run #50798006933 thành công: Backend 54/54 tests, Frontend build và Blockchain build/test/deploy mô phỏng đều pass. PR #29 và #30 cũ đã đóng vì được thay thế bởi PR #41.


### 3.23. Gia cố thao tác Admin trong panel kiểm toán

- Không hiển thị nút gửi lại commitment khi giao dịch PENDING đã có transaction hash; Admin phải dùng nút đối soát.
- Thêm hộp xác nhận trước khi gửi giao dịch neo commitment vì thao tác Blockchain không thể xóa sau khi được xác nhận.
- Trạng thái FAILED hoặc PENDING chưa có transaction hash vẫn cho phép Admin thử neo lại theo kiểm tra idempotency của Backend.
- Trạng thái: đã có trên `main`; PR #42 đã merge và CI run #50798886587 thành công. PR #43 đóng vì bị thay thế bởi phiên bản mới hơn trên `main`.


### 3.24. Theo dõi reorg và xác minh block hash canonical

- Bổ sung `blockHash` vào `ElectionAuditAnchor` và migration PostgreSQL; Backend lưu hash của block chứa transaction khi neo commitment.
- Reconciliation kiểm tra receipt và truy vấn lại block tại `receipt.blockNumber`; chỉ chấp nhận block hash khớp canonical hash do RPC trả về.
- Worker quét cả PENDING và CONFIRMED theo batch, xoay vòng qua `updatedAt`; nếu receipt biến mất sau reorg, bản ghi CONFIRMED được hạ về PENDING, xóa block metadata cũ và bỏ `confirmedAt`.
- Nếu transaction được đưa lại vào block khác, worker cập nhật block number/hash mới và chỉ ghi nhận xác nhận sau khi đủ confirmations.
- API Admin reconcile cho phép kiểm tra lại cả bản ghi CONFIRMED; giao diện hiển thị block hash để quản trị viên đối chiếu.
- Bổ sung tests cho reorg làm mất receipt và transaction được re-include ở block mới.
- Giới hạn: chưa có integration test tạo reorg thực tế trên local chain; worker nhiều replica cần distributed lock/claim nếu triển khai scale-out.
- Trạng thái: đã merge vào `main` qua PR #44 (commit `cacc21b`). CI run #50801894622 thành công: Backend 56/56 tests, Frontend build và Blockchain build/test/deploy mô phỏng đều pass.


### 3.25. Mô phỏng reorg trên Hardhat local chain

- Bổ sung Hardhat test cho `ElectionAuditRegistry`: chụp snapshot mạng local sau khi deploy contract, gửi giao dịch neo commitment và xác nhận receipt cùng dữ liệu on-chain tồn tại.
- Gọi `evm_revert` để khôi phục trạng thái chain về trước giao dịch; xác nhận receipt không còn được RPC trả về và commitment trong registry trở về `ZeroHash`.
- Test này mô phỏng tình huống transaction bị loại khỏi canonical chain sau reorg ở cấp local EVM; không gửi giao dịch lên testnet và không giả lập đầy đủ fork cạnh tranh nhiều nhánh.
- Phạm vi test là hành vi receipt/chain state trên Hardhat. Unit tests Backend hiện có vẫn kiểm tra worker hạ CONFIRMED về PENDING khi receipt biến mất và cập nhật block hash khi transaction được đưa lại vào block khác.
- Chưa coi là kiểm thử end-to-end Backend–RPC–PostgreSQL; bước đó vẫn cần adapter/provider test và môi trường tích hợp riêng.


### 3.26. Xác nhận kiểm thử mô phỏng reorg

- PR #45 đã merge vào `main` (commit `b706ef6`).
- Hardhat test mô phỏng transaction neo commitment bị loại khỏi canonical local chain bằng `evm_snapshot`/`evm_revert`; kiểm tra receipt biến mất và commitment trở về zero.
- CI run #50803983444 thành công: Backend (bao gồm PostgreSQL, build, test, backup/restore và request report), Frontend build, Blockchain build/test/deploy local.
- Giới hạn: đây là mô phỏng local EVM, không phải kiểm thử reorg trên testnet hoặc end-to-end Backend–RPC–PostgreSQL.


### 3.27. Tránh worker kiểm toán bị kẹt batch khi RPC lỗi

- Phát hiện rủi ro: worker lấy anchor theo `updatedAt ASC`; nếu một số bản ghi đầu batch liên tục lỗi RPC và không được cập nhật, chúng có thể bị lấy lại ở mọi chu kỳ, làm các bản ghi phía sau bị trì hoãn.
- Khi reconcile gặp lỗi RPC, worker nay ghi `errorMessage` với tiền tố `AUDIT_RECONCILIATION_RETRY` nhưng giữ nguyên trạng thái PENDING/CONFIRMED và metadata xác nhận hiện có.
- Prisma tự cập nhật `updatedAt`, đưa bản ghi lỗi tạm thời về sau trong thứ tự oldest-first để batch tiếp theo có thể xử lý các anchor khác.
- Bổ sung unit test xác nhận lỗi RPC không làm đổi trạng thái, không ghi đè metadata trạng thái qua luồng update chính và có ghi nhận retry metadata.
- Trạng thái: đã merge PR #46 vào `main` (commit `9e2366e`). CI run #50806733933 thành công ở cả Backend, Frontend và Blockchain; Backend build/test, Prisma generate/migration, PostgreSQL backup/restore và request report đều pass.


### 3.28. Kiểm thử tích hợp Backend – Hardhat RPC – PostgreSQL

- Bổ sung bài kiểm thử tích hợp riêng: triển khai `ElectionAuditRegistry` lên Hardhat JSON-RPC node dùng trong CI, Backend gửi commitment và lưu transaction hash vào PostgreSQL, sau đó reconciliation worker đọc receipt/trạng thái on-chain và cập nhật anchor.
- Kiểm tra đồng thời chain ID, runtime bytecode hash, publisher owner, commitment on-chain, transaction receipt, block number/hash và trạng thái CONFIRMED trong PostgreSQL.
- Bổ sung network `localRpc` chỉ phục vụ kết nối tới Hardhat local node; CI sử dụng private key mặc định công khai của Hardhat trên mạng thử nghiệm cục bộ, không dùng khóa thật.
- Tách job `audit-integration` trong GitHub Actions với PostgreSQL và RPC node dùng riêng, không phụ thuộc database hay node của các job khác.
- Trạng thái: đã merge PR #47 vào `main` (commit `e823a30`). CI run #50811944613 thành công ở cả 4 job Backend, Frontend, Blockchain và audit-integration.


### 3.29. Cấu hình API Frontend và kiểm tra lint trong CI

- Frontend không còn cố định API URL trong mã nguồn; ưu tiên biến môi trường `VITE_API_URL`, mặc định `http://localhost:3000` cho môi trường phát triển.
- Thêm `frontend/.env.example` để hướng dẫn cấu hình API URL khi chạy local hoặc triển khai.
- Bổ sung `npm run lint` vào job Frontend của GitHub Actions trước bước build.
- Trạng thái: đã merge PR #48 vào main. CI PR #48 (run #469) và CI sau merge main (run #470) đều PASS 4/4 jobs.

### 3.30. Danh sách hạng mục toàn hệ thống còn phải hoàn thiện

Các mục dưới đây là phạm vi còn thiếu được ghi nhận từ mã nguồn/tài liệu hiện tại; không được xem là đã hoàn thành chỉ vì CI xanh.

- [ ] Chạy kiểm thử E2E từ trình duyệt cho toàn bộ vai trò Admin và Student: đăng nhập, tạo election, cấu hình ứng viên/danh sách đủ điều kiện, mở election, bỏ phiếu, khóa election, xem kết quả và kiểm toán.
- [ ] Kiểm thử triển khai thực tế trên môi trường staging với cấu hình Frontend/Backend tách máy; xác nhận CORS, API URL, HTTPS, session và refresh/reload.
- [ ] Triển khai thử nghiệm `ElectionAuditRegistry` trên Sepolia bằng ví test riêng; kiểm tra RPC timeout, transaction pending/revert, confirmations và reorg trên testnet.
- [ ] Hoàn thiện quản lý khóa publisher/AES bằng secret manager hoặc KMS/HSM; quy trình backup, luân chuyển và khôi phục khóa.
- [ ] Thiết kế distributed lock/claim hoặc cơ chế lease cho reconciliation worker khi chạy nhiều Backend replicas.
- [ ] Có đánh giá bảo mật độc lập và threat model cho quy trình bỏ phiếu, phân quyền, lưu trữ dữ liệu, audit và quản lý khóa.
- [ ] Nếu yêu cầu bỏ phiếu ẩn danh hoặc chống liên kết danh tính với lựa chọn: thiết kế lại lớp bỏ phiếu bằng giải pháp mật mã phù hợp (ví dụ commitment/nullifier và proof verifier); prototype `EVoting.sol` hiện tại không đáp ứng yêu cầu ẩn danh.
- [ ] Kiểm thử tải, khả năng phục hồi, backup/restore định kỳ và giám sát/alert cho Backend, PostgreSQL, RPC và worker.
- [ ] Rà soát thủ công tất cả màn hình, nút thao tác, trạng thái loading/empty/error, responsive và dữ liệu tiếng Việt trên trình duyệt.
- [ ] Hoàn thiện hướng dẫn triển khai/demo, dữ liệu demo an toàn và kịch bản trình bày cho môn Ngôn ngữ kịch bản.



### 3.31. Frontend lint baseline được phát hiện trong PR #48

- Khi bật ESLint trong CI, lần chạy đầu tiên phát hiện 82 lỗi và 4 cảnh báo tồn tại trong mã nguồn Frontend trước thay đổi cấu hình API. Sau khi thiết lập baseline cảnh báo, lần chạy tiếp theo không còn lỗi ESLint chặn CI; hiện còn 86 cảnh báo cần xử lý.
- Nhóm vấn đề chính: kiểu `any` chưa được thu hẹp, cập nhật state đồng bộ trong React effect, và biến khai báo bằng `let` nhưng không gán lại.
- Để không chặn toàn bộ build bởi khoản nợ kỹ thuật cũ, ba rule trên tạm chuyển thành warning; các rule lint còn lại tiếp tục là error. Không xem các warning này là đã sửa.
- Kế hoạch: xử lý dần từng component/utility, bắt đầu từ các luồng bỏ phiếu và quản lý quy tắc; sau mỗi đợt chạy lint + build + test. Chỉ nâng các rule về error sau khi số warning tương ứng bằng 0.
- Trạng thái: baseline được ghi nhận; cần tiếp tục giảm warning, không bỏ qua cảnh báo mới.


### 3.32. Xác nhận cấu hình Frontend và CI sau PR #48

- Đã merge PR #48 vào `main` (merge commit `63a67b461026cf8e804860fb7223a0efb61eb3fc`).
- Frontend lấy API origin từ `VITE_API_URL`; nếu không cấu hình thì dùng `http://localhost:3000` cho local.
- Đã thêm `frontend/.env.example`.
- GitHub Actions chạy `npm run lint` trước `npm run build`.
- Bằng chứng: PR run #469 và main run #470 đều PASS 4/4 jobs.
- ESLint hiện còn 86 warnings (không phải 0); cần giảm dần bằng sửa kiểu dữ liệu và React effects, không tắt toàn bộ rule.
- Trạng thái: hoàn thành cấu hình; khoản nợ lint vẫn đang mở.


### 3.33. Rà soát sâu luồng Student và nghiệp vụ bỏ phiếu

Đã đối chiếu `frontend/src/App.tsx`, `backend/src/routes/election.routes.ts`, `backend/src/routes/student.routes.ts` và `backend/tests/postgres.integration.test.ts`.

**Đã có trong mã nguồn và có kiểm thử API/DB tương ứng:**
- Sinh viên xem danh sách cuộc bầu cử, xem điều kiện tham gia và trạng thái đã bỏ phiếu.
- Bỏ phiếu qua transaction PostgreSQL; khóa dòng Election; kiểm tra trạng thái và thời gian, eligibility, candidate thuộc đúng election.
- Unique constraint ngăn bỏ phiếu hai lần; test gửi đồng thời hai request và xác nhận chỉ một request thành công.
- Participation receipt không tiết lộ candidateId; lịch sử tham gia không truy vấn/hiển thị ứng viên đã chọn.
- Test các trường hợp ngoài thời gian, sai ứng viên, không đủ điều kiện và rollback khi ghi Ballot thất bại.

**Còn phải hoàn thiện/đánh giá:**
- [x] Đã bổ sung trang Hồ sơ cá nhân cho sinh viên tự cập nhật họ tên/email và đổi mật khẩu; API yêu cầu JWT, kiểm tra mật khẩu hiện tại, kiểm tra email trùng và băm mật khẩu mới bằng bcrypt. PR #51 đã merge; CI PR pass 4/4 jobs. Kiểm thử runtime thủ công trên trình duyệt vẫn cần thực hiện.
- [x] Đã thay phần thông báo tĩnh bằng danh sách cập nhật được tổng hợp từ các cuộc bầu cử sinh viên được phép tham gia: sắp diễn ra, đang mở/chưa bỏ phiếu, đã bỏ phiếu, đã kết thúc. Nhấn mục để mở cuộc bầu cử. PR #52 đã merge; CI PR pass 4/4 jobs. Đây chưa phải thông báo đẩy/lưu lịch sử đã đọc; Admin chưa có nguồn sự kiện riêng.
- [ ] Chưa xác nhận giao diện thực tế trên trình duyệt cho các trạng thái: mất mạng khi gửi phiếu, gửi trùng, hết thời gian trong lúc đang chọn, reload ngay sau khi gửi phiếu.
- [ ] Chưa xác nhận toàn bộ thao tác từ Admin UI đến trang Student UI trên cùng một phiên triển khai.
- [ ] Cần quyết định rõ yêu cầu nghiệp vụ: Student có được xem kết quả tổng hợp sau khi election CLOSED hay kết quả chỉ dành cho Admin. API hiện mô tả route results chỉ dành cho Admin; không tự mở quyền khi chưa có yêu cầu được xác nhận.

**Trạng thái:** nghiệp vụ Backend bỏ phiếu đã có kiểm thử tích hợp đáng kể; các mục UI/UX và quyết định chính sách kết quả vẫn chưa được xác nhận hoàn tất. Không đánh dấu toàn bộ luồng Student là hoàn thành chỉ dựa vào test API.


### 3.34. Hồ sơ cá nhân và đổi mật khẩu cho Student

- Đã merge PR #51 vào `main` (head `adc2380777f03d60f5a97d1573528571e0403402`).
- Sinh viên có thể cập nhật họ tên và email; email được chuẩn hóa chữ thường và kiểm tra trùng.
- Mã sinh viên và vai trò không cho phép tự sửa.
- API đổi mật khẩu yêu cầu mật khẩu hiện tại, mật khẩu mới tối thiểu 8 ký tự; từ chối mật khẩu mới trùng mật khẩu cũ; hash bằng bcrypt.
- Không trả `passwordHash` trong response.
- Bổ sung PostgreSQL/API integration test cho cập nhật hồ sơ, từ chối mật khẩu hiện tại sai và đổi mật khẩu thành công.
- CI PR #51 (run #476) pass 4/4 jobs; main sau merge (run #477) pass.
- Giới hạn xác minh: chưa chạy kiểm thử thao tác thực tế trên trình duyệt ở môi trường staging.

### 3.35. Thông báo cập nhật cuộc bầu cử cho Student

- Đã merge PR #52 vào `main` (merge commit `74558f1b1375780db4652751468e2ecd83dc1929`).
- Thông báo được tổng hợp từ danh sách election và trạng thái bỏ phiếu hiện có: sắp diễn ra, đang mở/chưa bỏ phiếu, đã bỏ phiếu và đã kết thúc.
- Có thể nhấn thông báo để mở đúng cuộc bầu cử; bổ sung trạng thái rỗng, giao diện responsive và dark mode.
- CI PR #52 (run #478) pass 4/4 jobs. CI main sau merge run #479 đang chờ tại thời điểm ghi nhận.
- Đây là thông báo suy diễn từ trạng thái dữ liệu hiện tại, không phải sự kiện được lưu bền vững, push notification hoặc hệ thống đã đọc/chưa đọc. Admin chưa có feed cảnh báo riêng.
- Cần kiểm thử trực tiếp trên trình duyệt với election ở từng trạng thái và xác nhận điều hướng đến đúng election.


### 3.36. Kiểm tra dữ liệu ứng viên trước khi tạo cuộc bầu cử

- Đã bổ sung kiểm tra ở Frontend: mọi sinh viên được chọn làm ứng viên phải còn tồn tại trong danh sách đã tải và có mã sinh viên/họ tên hợp lệ.
- Chuẩn hóa mã sinh viên trước khi kiểm tra trùng; nếu có lựa chọn cũ không còn hợp lệ hoặc mã bị trùng, dừng thao tác và hiển thị hướng dẫn chọn lại thay vì phát sinh lỗi truy cập thuộc tính của giá trị không tồn tại.
- Payload tạo cuộc bầu cử được dựng từ danh sách ứng viên đã kiểm tra.
- Sửa thông báo dự phòng khi tải kết quả để hiển thị tiếng Việt có dấu.
- Giới hạn xác minh: chưa có bộ kiểm thử component/browser cho Frontend; cần kiểm tra thủ công các trường hợp chọn ứng viên, tải lại danh sách sinh viên và gửi form.
- Trạng thái: thay đổi đã đưa vào PR để CI kiểm tra; chưa đánh dấu hoàn tất cho đến khi CI thành công.


### 3.37. Đồng nhất kiểm tra mã ứng viên ở API

- API tạo cuộc bầu cử kiểm tra mã ứng viên trùng sau khi loại khoảng trắng đầu/cuối và không phân biệt chữ hoa/chữ thường.
- API thêm ứng viên kiểm tra mã đã tồn tại trong cùng cuộc bầu cử trước khi ghi dữ liệu; trả HTTP 409 nếu trùng.
- API sửa ứng viên cũng kiểm tra trùng mã không phân biệt hoa/thường, loại trừ chính ứng viên đang sửa.
- Bổ sung kiểm thử tích hợp PostgreSQL cho trường hợp thêm mới và cập nhật mã ứng viên trùng khác kiểu chữ.
- Không thay đổi quy tắc khóa chỉnh sửa ứng viên khi cuộc bầu cử đã mở/đóng hoặc đã phát sinh lượt bỏ phiếu.
- Trạng thái: chờ CI kiểm tra; chưa đánh dấu hoàn thành trước khi CI thành công.


## 3.38. Đồng bộ khóa thao tác quản trị trên giao diện

- Giao diện quản lý cuộc bầu cử và ứng viên hiện khóa thao tác khi trạng thái là `OPEN` hoặc `CLOSED`, hoặc đã phát sinh lá phiếu/lượt tham gia; khớp với điều kiện từ chối của Backend API.
- Nút xóa cuộc bầu cử cũng bị vô hiệu hóa khi cuộc bầu cử đã mở/đóng, thay vì chỉ chờ API trả lỗi.
- Nội dung mô tả trang quản lý ứng viên được cập nhật để phản ánh đủ thao tác thêm/sửa/xóa.
- Đây là điều chỉnh trạng thái điều khiển trên UI; cần chạy kiểm thử thủ công trình duyệt để xác nhận thao tác và thông báo. Không coi CI build là bằng chứng E2E.


### 3.39. Đối chiếu biên nhận khi phản hồi gửi phiếu bị gián đoạn

- Khi POST gửi phiếu gặp lỗi hoặc không nhận được phản hồi, Frontend truy vấn API lịch sử tham gia của chính sinh viên để xác minh trạng thái trước khi kết luận thao tác thất bại.
- Nếu tìm thấy biên nhận của đúng cuộc bầu cử, giao diện cập nhật trạng thái đã bỏ phiếu và hiển thị biên nhận; không gửi lại yêu cầu POST.
- Nếu không tìm thấy biên nhận, hoặc API đối chiếu cũng lỗi, giao diện hiển thị hướng dẫn kiểm tra/tải lại trạng thái; không tự động gửi lại phiếu.
- Đối chiếu chỉ sử dụng thông tin tham gia (mã biên nhận, thời điểm, cuộc bầu cử), không truy vấn hay tiết lộ ứng viên được chọn.
- Backend vẫn là lớp bảo vệ cuối cùng chống bỏ phiếu trùng thông qua transaction và ràng buộc duy nhất.
- Cần kiểm thử runtime với tình huống phản hồi bị ngắt sau khi máy chủ đã ghi nhận phiếu; chưa coi CI build là bằng chứng cho kịch bản này.


### 3.40. Kiểm thử quyền truy cập API công bố kết quả

- Bổ sung kiểm thử tích hợp HTTP cho endpoint kết quả: Admin được truy cập theo trạng thái và Rules Engine; tài khoản Student nhận HTTP 403; request không có JWT nhận HTTP 401.
- Khi kết quả được phép trả về, kiểm tra tổng số phiếu và số lượt tham gia; xác nhận payload không chứa danh sách lượt tham gia hoặc mã sinh viên của người bỏ phiếu.
- Giữ nguyên chính sách hiện tại: kết quả tổng hợp chỉ dành cho Admin và chỉ sau khi cuộc bầu cử đóng. Chưa thay đổi chính sách hiển thị kết quả cho Student.
- CI sẽ chạy PostgreSQL integration test; kiểm thử này xác nhận API và payload, không thay thế kiểm thử giao diện trên trình duyệt.


## 3.41. Kiểm thử HTTP cho quyền truy cập audit anchor

- Mở rộng audit Blockchain integration test để khởi chạy Express app trên cổng ngẫu nhiên và gọi endpoint thật `GET /api/elections/:id/audit-anchor`.
- Kiểm tra request ẩn danh nhận HTTP 401; Student nhận HTTP 403; Admin nhận HTTP 200 với trạng thái `CONFIRMED` và transaction hash khớp bản ghi PostgreSQL.
- Kiểm tra response không trả `encryptedVerificationData` hoặc salt xác minh.
- Đây là kiểm thử API qua middleware JWT và PostgreSQL sau khi publisher/worker đối soát trên Hardhat; chưa phải kiểm thử toàn bộ thao tác publish qua HTTP, kiểm thử giao diện hay kiểm toán bảo mật độc lập.
- **Trạng thái:** Chờ CI.


## 3.42. Kiểm thử publish commitment qua HTTP trong môi trường CI

- Mở rộng audit Blockchain integration test để gọi trực tiếp POST /api/elections/:id/audit-anchor qua Express HTTP server.
- Dùng một cuộc bầu cử CLOSED với snapshot rỗng nhưng nhất quán (0 cử tri đủ điều kiện, 0 lượt tham gia, 0 lá phiếu) để kiểm thử đường đi publish thực tế mà không tạo dữ liệu bỏ phiếu giả.
- Kiểm tra ẩn danh nhận 401, Student nhận 403; Admin nhận 200 và commitment được publish lên Hardhat, xác nhận và lưu vào PostgreSQL.
- Gọi POST lần hai để xác nhận tính idempotent: dùng lại anchor đã CONFIRMED, transaction hash không đổi và chỉ có một bản ghi anchor.
- Kiểm tra response không làm lộ dữ liệu mã hóa hoặc salt xác minh. CI tạo khóa mã hóa thử nghiệm tạm thời cho job; không dùng khóa production.
- Giới hạn: đây là tích hợp HTTP–Backend–Hardhat–PostgreSQL trong CI, không phải kiểm thử trình duyệt, kiểm toán hợp đồng thông minh độc lập hoặc chứng nhận bảo mật production.
- Trạng thái: Chờ CI.

### 3.43. Làm mới trạng thái bỏ phiếu và chỉnh sửa hồ sơ Student
- Bổ sung nút **Làm mới trạng thái** ở trang Lá phiếu: tải lại danh sách cuộc bầu cử (kéo theo kiểm tra lại quyền tham gia/trạng thái đã bỏ phiếu) và lịch sử biên nhận.
- Khóa nút trong khi một trong hai yêu cầu tải đang chạy để tránh thao tác làm mới chồng lấn từ giao diện.
- Sửa hai trường họ tên/email trong Hồ sơ cá nhân dùng trực tiếp state của form. Trước đây toán tử fallback về dữ liệu cũ khi người dùng xóa trắng trường khiến họ không thể nhập lại thuận tiện.
- Kiểm thử UI tương ứng đã được thêm vào `docs/TESTING.md`; chưa đánh dấu đạt vì chưa có thao tác trình duyệt thực tế.


### 3.44. Xuất báo cáo kết quả bầu cử chi tiết
- Bổ sung nút **Xuất kết quả CSV** tại phần kết quả của Admin sau khi API trả dữ liệu hợp lệ.
- File CSV gồm tên cuộc bầu cử, tổng số phiếu, số cử tri đủ điều kiện, số người tham gia, tỷ lệ tham gia và bảng số phiếu/tỷ lệ theo từng ứng viên.
- File sử dụng ký tự BOM UTF-8 thực và xuống dòng CRLF để Excel nhận diện tiếng Việt; các ô được escape dấu ngoặc kép theo định dạng CSV. Đã rà soát và sửa escape chuỗi để không ghi nhầm văn bản `\\uFEFF`/`\\r\\n` vào file.
- Không xuất danh tính cử tri, lịch sử tham gia hoặc nội dung lá phiếu.
- Trạng thái: đã cập nhật mã nguồn; cần CI build và kiểm tra tải/mở file trên Excel hoặc LibreOffice trước khi xác nhận hoàn tất.


### 3.45. Sửa cấu hình API cho quản lý lớp học
- Chuyển toàn bộ request trong `ClassesManagement`, `ElectionAuditPanel` và `RulesManagement` sang dùng `VITE_API_URL`, mặc định `http://localhost:3000`, đồng bộ với cấu hình của ứng dụng.
- Loại bỏ cấu hình API hardcode riêng lẻ ở các màn hình quản lý lớp, kiểm toán Blockchain và quản lý Rules; tránh lỗi khi triển khai frontend và backend ở hai host khác nhau.
- Nút lưu lớp hiển thị đúng hành động thêm mới hoặc cập nhật khi đang sửa.
- Trạng thái: đã cập nhật mã nguồn; chờ CI. Cần kiểm tra thủ công trên môi trường có API URL khác localhost.


### 3.46. Ngăn dữ liệu kiểm toán cũ ghi đè khi đổi cuộc bầu cử
- Bổ sung mã định danh cho từng yêu cầu tải trạng thái Audit Blockchain.
- Khi Admin chuyển nhanh giữa các cuộc bầu cử, chỉ phản hồi của yêu cầu mới nhất cho đúng cuộc bầu cử đang chọn mới được cập nhật giao diện.
- Hủy hiệu lực phản hồi cũ khi đổi cuộc bầu cử hoặc token; xóa trạng thái neo cũ trong lúc tải dữ liệu mới để tránh hiển thị nhầm commitment.
- Trạng thái: đã cập nhật mã nguồn; chờ CI và kiểm tra chuyển đổi nhanh giữa nhiều cuộc bầu cử trên trình duyệt.


## 3.47. Bảo toàn mẫu số cử tri đủ điều kiện sau khi mở bầu cử

- Khi cuộc bầu cử chuyển sang trạng thái OPEN, Backend lưu snapshot số cử tri đủ điều kiện tại thời điểm mở.
- API kết quả và dữ liệu snapshot dùng để tạo Blockchain commitment lấy cùng mẫu số đã chốt; việc xóa tài khoản sinh viên sau đó không làm giảm mẫu số hoặc làm tăng giả tạo tỷ lệ tham gia.
- Cuộc bầu cử cũ chưa có snapshot tiếp tục dùng số Eligibility hiện có theo cơ chế tương thích ngược; không tự suy đoán số liệu lịch sử.
- Đã bổ sung kiểm thử hồi quy: mở cuộc bầu cử với 2 cử tri, ghi nhận 1 lượt bỏ phiếu, xóa tài khoản cử tri còn lại sau khi đóng; kết quả vẫn tính 2 cử tri đủ điều kiện và tỷ lệ tham gia 50%.
- Trạng thái triển khai: đang chờ CI trên PR; chưa yêu cầu cập nhật code về máy.


## 3.48. Khóa gửi phiếu ở Frontend và cố định ngữ cảnh yêu cầu

- Thêm khóa đồng bộ bằng ref để chặn lần gọi submit thứ hai ngay cả khi React chưa kịp render trạng thái nút bị vô hiệu hóa.
- Chụp cố định electionId/candidateId tại thời điểm xác nhận; luồng gửi phiếu và đối chiếu biên nhận không bị lệch sang cuộc bầu cử khác nếu người dùng đổi lựa chọn trong lúc request đang chạy.
- Khóa được giải phóng trong finally cho cả trường hợp thành công, lỗi hoặc đối chiếu thất bại; Backend unique constraint vẫn là lớp chống ghi nhận trùng cuối cùng.
- Trạng thái: chờ CI; kiểm thử thao tác nhanh trên trình duyệt vẫn cần thực hiện.


## 3.49. Giữ lựa chọn mới khi request bỏ phiếu cũ hoàn tất

- Khi Student đang gửi phiếu cho cuộc bầu cử A, giao diện vẫn cho phép chuyển sang cuộc bầu cử B; request và bước đối chiếu biên nhận tiếp tục gắn với A.
- Trước đây, khi request A thành công hoặc đối chiếu được biên nhận, Frontend xóa selectedCandidateId vô điều kiện. Nếu Student đã chọn ứng viên ở B trong lúc chờ, lựa chọn mới có thể bị xóa nhầm.
- Chuyển sang cập nhật state theo điều kiện: chỉ xóa candidateId nếu lựa chọn hiện tại vẫn chính là ứng viên đã gửi cho A; không ảnh hưởng lựa chọn khác vừa được chọn.
- Cần kiểm thử trình duyệt với request chậm và chuyển A → B; CI build không thay thế kiểm thử thao tác thực tế.


## 3.50. Rà soát phạm vi kiểm thử giao diện đầu-cuối (E2E)

- Rà soát workflow CI hiện tại: Backend có kiểm thử tự động với PostgreSQL; Blockchain có kiểm thử Hardhat và tích hợp audit; Frontend hiện chỉ chạy ESLint và TypeScript/Vite build.
- Chưa có Playwright, Cypress hoặc công cụ browser automation trong workflow; vì vậy các thao tác đăng nhập, điều hướng menu, biểu mẫu, tải CSV và luồng bỏ phiếu chưa được thực thi tự động trên trình duyệt.
- Không đánh dấu các checklist UI hiện có là đạt chỉ vì frontend build thành công.
- Bổ sung ma trận kiểm thử trình duyệt cho Admin và Student trong `docs/TESTING.md`. Các ca kiểm thử bỏ phiếu thực tế, Admin tạo/đóng bầu cử, xem kết quả và neo/xác minh commitment đã có Browser E2E trên CI. Các checklist UI khác vẫn giữ trạng thái **Chưa chạy UI** cho đến khi có bằng chứng thực thi.
- Không thay đổi nghiệp vụ hoặc dữ liệu bầu cử trong đợt rà soát này.
- **Trạng thái:** đã rà soát mã nguồn và CI; kiểm thử trình duyệt thực tế vẫn còn thiếu.


## 3.51. Hoàn thiện Browser E2E cho luồng bỏ phiếu thực tế

- CI PR #73 xác nhận Backend, Frontend, Blockchain và Audit Integration đều PASS; Browser E2E chạy được đăng nhập Student, gửi phiếu, đọc mã biên nhận và xác minh API lịch sử/đồng gửi lần hai.
- Lần chạy đầu thất bại ở bước chuyển sang menu Lịch sử vì hộp thoại biên nhận vẫn mở và chặn tương tác. Đây là lỗi điều khiển luồng trong test; không phải lỗi ghi nhận phiếu.
- Đã sửa `frontend/tests/e2e-voting-real.mjs`: nhấn nút **Hoàn tất**, chờ dialog biên nhận chuyển sang hidden, sau đó mới mở Lịch sử và xác nhận biên nhận hiển thị.
- Chỉ thay đổi test, không thay đổi nghiệp vụ bỏ phiếu hoặc dữ liệu ứng dụng.
- Lượt CI #538 phát hiện selector menu bị trùng tên accessible; đã giới hạn selector vào `button.side-link` để chọn đúng điều hướng.
- Lượt CI #539 xác nhận PASS: Backend, Frontend, Blockchain, Audit Integration và Browser E2E đều xanh. Log trình duyệt xác nhận Student gửi phiếu, nhận biên nhận, xem lịch sử và lần gửi trùng bị từ chối.
- **Trạng thái:** đã kiểm thử thành công trên CI với PostgreSQL riêng; PR #73 vẫn đang mở, chưa merge.


## 3.52. Kiểm thử Admin tạo cuộc bầu cử bằng giao diện thật

- Mở rộng Browser E2E trên PostgreSQL để đăng nhập Admin bằng JWT thật và chờ danh sách sinh viên tải xong.
- Thực hiện qua giao diện: tạo cuộc bầu cử, nhập thời gian, chọn ứng viên, chọn cử tri đủ điều kiện.
- Xác minh HTTP 201, trạng thái DRAFT, dữ liệu ứng viên và số cử tri; tiếp tục mở cuộc bầu cử bằng API thật và xác minh trạng thái OPEN cùng snapshot số cử tri đủ điều kiện đã khóa.
- Fixture được làm sạch cuộc bầu cử cùng tên trước mỗi lần chạy để tránh dữ liệu trùng.
- Trong quá trình xác minh, test được chỉnh theo đúng hợp đồng API: endpoint đổi trạng thái trả đối tượng cuộc bầu cử tại `data.election`, không phải `data` trực tiếp. Không thay đổi Backend vì nghiệp vụ và response contract hiện tại đã đúng.
- CI #539 xác nhận PASS cho luồng Admin tạo DRAFT qua giao diện, chọn ứng viên/cử tri, mở thành OPEN và khóa snapshot cử tri đủ điều kiện.
- **Trạng thái:** đã kiểm thử thành công trên CI với Backend/JWT/PostgreSQL thật; PR #73 vẫn đang mở, chưa merge.


## 3.53. Nối liền luồng Admin tạo bầu cử và Student bỏ phiếu trên cùng dữ liệu thật

- Tách fixture thành ba tài khoản riêng: Admin, Student cử tri và Student ứng viên; tránh dùng cùng một tài khoản cho cả vai trò ứng viên và cử tri.
- Browser E2E đăng nhập Admin bằng JWT thật, tạo cuộc bầu cử qua giao diện, chọn ứng viên và cử tri, sau đó mở cuộc bầu cử và xác minh snapshot cử tri đã khóa.
- Tiếp tục đăng nhập Student, tải đúng cuộc bầu cử vừa được Admin tạo, chọn ứng viên, gửi phiếu, nhận biên nhận và xác minh lịch sử.
- Test so sánh election ID do Admin tạo với election ID Student nhìn thấy; xác nhận Student bỏ phiếu đúng cuộc bầu cử vừa tạo, không phải fixture độc lập.
- Gửi phiếu lần hai cho cùng cuộc bầu cử phải nhận HTTP 409; lịch sử chỉ trả dữ liệu biên nhận và không làm lộ candidateId.
- CI run #546 (commit `03551b431a1cac777053071c55b33e49b9af8006`) PASS toàn bộ 5 job: Backend, Frontend, Blockchain, Audit Integration và Browser E2E. Log Browser E2E xác nhận cả luồng Admin tạo/mở cuộc bầu cử và luồng Student gửi phiếu/biên nhận/lịch sử/chống bỏ phiếu trùng.
- **Trạng thái:** đạt CI trên PostgreSQL kiểm thử; PR #73 vẫn mở, chưa merge vào `main`. Chưa kiểm thử đóng bầu cử và công bố kết quả trong cùng luồng trình duyệt.


## 3.54. Hoàn thiện thao tác đóng cuộc bầu cử và xem kết quả qua giao diện Admin

- Rà soát phát hiện giao diện khóa toàn bộ điều khiển trạng thái khi cuộc bầu cử ở OPEN; Admin không thể chuyển sang CLOSED dù Backend cho phép đóng sau khi nhận phiếu.
- Sửa giao diện: cuộc bầu cử OPEN được phép chuyển sang CLOSED; cuộc bầu cử CLOSED không thể mở lại; quyền xóa vẫn bị khóa khi cuộc bầu cử đã mở/đóng hoặc đã có phiếu.
- Mở rộng Browser E2E trên PostgreSQL: sau khi Student bỏ phiếu, Admin dùng chính giao diện để đóng cuộc bầu cử; sau đó mở Báo cáo, chọn cuộc bầu cử vừa đóng và xem kết quả.
- Xác minh kết quả qua API thật: 1 phiếu, 1 cử tri đủ điều kiện, 1 lượt tham gia, ứng viên nhận 1 phiếu; giao diện hiển thị `1 phiếu · 100%`.
- CI run #549 (commit `37798ab0ff1660fcc1221426f6cf509419490e27`) PASS cả 5 job: Backend, Frontend, Blockchain, Audit Integration và Browser E2E. Log xác nhận Admin đóng cuộc bầu cử qua UI và xem được kết quả tổng hợp.
- **Trạng thái:** đạt CI trên PostgreSQL kiểm thử. Chưa hoàn tất kiểm thử publish/verify/reconcile Blockchain trên cùng luồng trình duyệt và kiểm thử thủ công trên máy triển khai.


## 3.55. Kiểm thử Browser E2E cho publish và xác minh commitment Blockchain

- Mở rộng job Browser E2E bằng một Hardhat JSON-RPC node riêng; deploy `ElectionAuditRegistry` trong chính job kiểm thử, dùng khóa mã hóa và tài khoản publisher chỉ dành cho CI.
- Sau khi Admin đóng cuộc bầu cử và xem kết quả, thao tác trên giao diện **Kiểm toán Blockchain** để tạo và neo commitment.
- Xác minh API trả anchor trạng thái CONFIRMED, có transaction hash và không làm lộ `encryptedVerificationData`.
- Tiếp tục nhấn **Xác minh commitment** trên giao diện; kiểm tra `offChainValid`, `onChainMatches` và `verified` đều true; giao diện hiển thị thông báo xác minh thành công.
- CI run #552 (commit `361d8cb4b167d89dfd69032e65b38d1ae2c8b507`) PASS cả 5 job: Backend, Frontend, Blockchain, Audit Integration và Browser E2E. Log trình duyệt xác nhận publish commitment, đọc anchor CONFIRMED và xác minh khớp off-chain/on-chain.
- **Trạng thái:** đạt CI với PostgreSQL và Hardhat cục bộ tạm thời. Chưa kiểm thử testnet/mainnet, KMS/HSM, kiểm thử reorg thật trên testnet hoặc kiểm toán bảo mật độc lập.


## 3.56. Xác nhận Student giữ nguyên trang đang mở sau khi reload

- Mở rộng Browser E2E: sau khi Student bỏ phiếu, mở mục **Lịch sử bỏ phiếu**, xác nhận mã biên nhận, sau đó reload trang trình duyệt.
- Kiểm tra ứng dụng khôi phục đúng mục **Lịch sử bỏ phiếu** thay vì tự chuyển về **Tổng quan**; mã biên nhận vẫn được tải lại từ Backend.
- Lượt CI #554 phát hiện selector heading bị trùng giữa điều hướng và nội dung; đã giới hạn kiểm tra vào `.student-history-panel`, không thay đổi logic ứng dụng.
- CI run #555 (commit `c2fb4ada0874f4b089934d03b31f5982cc2e560d`) PASS cả 5 job. Log xác nhận reload giữ nguyên trang Student và biên nhận vẫn hiển thị.
- **Trạng thái:** đạt Browser E2E trên Chromium, Backend/JWT thật và PostgreSQL kiểm thử.



## 3.57. Bổ sung kiểm thử tích hợp cho ba API bulk import

- Bổ sung test qua Express HTTP API thật và PostgreSQL cho ba luồng nhập dữ liệu đang có: sinh viên, cuộc bầu cử và ứng viên.
- Sinh viên: kiểm tra một dòng hợp lệ, mã sinh viên trùng không phân biệt chữ hoa/thường, mã lớp không tồn tại; xác minh summary, số dòng lỗi và mật khẩu được băm bcrypt.
- Cuộc bầu cử: kiểm tra dòng hợp lệ và dòng có thời gian kết thúc trước thời gian bắt đầu; chỉ bản ghi hợp lệ được tạo.
- Ứng viên: kiểm tra mã trùng không phân biệt chữ hoa/thường; chỉ các mã duy nhất được thêm.
- Dữ liệu kiểm thử được tạo với hậu tố ngẫu nhiên và đăng ký dọn dẹp trong khối `finally`; không dùng dữ liệu bầu cử thật.
- Tài liệu `docs/TESTING.md` có ma trận CSV-BULK-API-01 đến 03. Các ca chỉ được đánh dấu đạt sau khi CI PostgreSQL hoàn tất.
- **Trạng thái:** đã commit test và tài liệu; chờ CI xác nhận.


## 3.58. Xác nhận bulk import và bổ sung kiểm thử phân quyền

- CI #557 PASS 5/5: Backend, Frontend, Blockchain, Audit Integration và Browser E2E đều thành công.
- PostgreSQL integration test xác nhận ba API bulk import: sinh viên (dòng hợp lệ, mã trùng không phân biệt hoa/thường, lớp không tồn tại, bcrypt), cuộc bầu cử (thời gian kết thúc không hợp lệ) và ứng viên (mã trùng khác kiểu chữ).
- Bổ sung kiểm thử bảo mật cho API nhập sinh viên: không JWT phải bị 401, tài khoản STUDENT phải bị 403, Admin gửi danh sách rỗng phải bị 400. Test và tài liệu đã commit; CI #559 PASS 5/5.
- **Tiến độ giai đoạn 2:** 96%. **Tổng thể hiện tại:** 90,0% theo trung bình 8 giai đoạn; xem mục 3.68 để biết công thức và bằng chứng mới.


## 3.59. Rút gọn hướng dẫn nhập Excel/CSV

- Thay bảng mô tả nhiều dòng bằng một dòng hướng dẫn gồm thứ tự cột, giới hạn nhập và định dạng Excel/CSV được hỗ trợ.
- Giữ nguyên file mẫu, xem trước tối đa 10 dòng và kiểm tra lỗi dữ liệu theo từng dòng.
- **Trạng thái:** đã commit giao diện; CI #563 PASS 5/5.


## 3.60. Bổ sung Browser E2E cho nhập Rules CSV

- Thêm luồng trình duyệt Admin mở Quản lý Rules, vào trang Tạo luật mới và chọn file CSV UTF-8 có BOM theo mẫu tiếng Việt.
- Kiểm tra Frontend đọc file, hiển thị xem trước, gửi POST `/api/rules/bulk` bằng JWT Admin thật và nhận summary 1 dòng hợp lệ/0 lỗi.
- Đọc lại catalog Rules từ Backend/PostgreSQL để xác nhận luật được lưu; sau đó xóa mềm luật tạm bằng API để database CI không bị tích lũy dữ liệu kiểm thử.
- Bổ sung checklist RULE-CSV-E2E-01 đến 03 trong `docs/TESTING.md`.
- **Trạng thái:** CI #565 và #566 PASS 5/5; luồng Rules CSV đã được xác nhận trên Chromium/PostgreSQL.


## 3.61. Mở rộng Browser E2E cho ba luồng bulk import chính

- Bổ sung kiểm thử trình duyệt Admin nhập CSV UTF-8 có BOM tại ba trang Sinh viên, Cuộc bầu cử và Ứng viên.
- Sinh viên: đọc header tiếng Việt, xem trước một dòng, gọi API bulk thật, kiểm tra summary 1/1 và xác minh bản ghi trong PostgreSQL; xóa tài khoản tạm sau khi kiểm tra.
- Cuộc bầu cử: nhập một cuộc bầu cử DRAFT với thời gian ISO 8601 có múi giờ; xác nhận API trả ID bản ghi đã tạo.
- Ứng viên: chọn cuộc bầu cử DRAFT vừa nhập, đọc CSV, gửi đúng endpoint gắn ứng viên vào election; đọc lại danh sách để xác minh ứng viên đã lưu.
- Dọn cuộc bầu cử DRAFT tạm qua API sau khi xác minh; việc xóa election sẽ dọn luôn candidate liên quan. Không tác động cuộc bầu cử E2E bỏ phiếu chính.
- **Trạng thái:** CI #567 PASS 5/5; ba luồng nhập CSV trên Chromium/PostgreSQL đã được xác nhận.


## 3.62. Giới hạn độ sâu và kích thước cây Rules Engine

- Đặt giới hạn cấu trúc Rules Engine: tối đa 8 cấp lồng nhau, 50 mục trực tiếp trong một nhóm và 200 nhóm trong một cây tải từ PostgreSQL.
- Bộ đánh giá evaluateRuleTree từ chối theo cơ chế fail-closed khi cây vượt giới hạn, có node không hợp lệ, toán tử không hỗ trợ hoặc nhóm rỗng; tránh đệ quy không giới hạn từ snapshot/cấu trúc cũ.
- loadRuleGroupTree kiểm tra vòng lặp, độ sâu, tổng số nhóm và số mục trực tiếp trước khi tiếp tục tải cây.
- Thêm 6 unit tests cho quá độ sâu, quá số mục, quá 200 nhóm và snapshot sai cấu trúc; CI #570 đã PASS 5/5 trên commit `d169042`.
- Bổ sung kiểm tra ngay tại API cập nhật liên kết nhóm: từ chối trước khi ghi DB nếu cây kết quả vượt 8 cấp, vượt 200 nhóm hoặc tạo vòng lặp; vẫn giữ giới hạn 50 mục trực tiếp.
- Thêm 3 unit tests cho validator cấu trúc trước khi lưu và cập nhật checklist RULE-LIMIT-07 đến 09 trong `docs/TESTING.md`.
- CI #571, #572, #573, #574 và #575 đều PASS 5/5; run #575 xác nhận toàn bộ nhánh sau khi bổ sung validator trước khi lưu.
- **Trạng thái:** hoàn tất giới hạn khi tải, đánh giá và cập nhật cấu trúc nhóm luật; đã có unit tests và CI xanh cho cả 9 ca RULE-LIMIT-01 đến 09.


### 3.63. Ngăn NOT đảo kết quả lỗi thành đạt
- Phát hiện trường hợp nhóm NOT có thể trả về đạt khi toán hạng con thiếu context hoặc cấu trúc nhóm con không hợp lệ.
- Bổ sung bước xác thực toàn bộ cây con trước khi áp dụng phép phủ định; chỉ phủ định kết quả điều kiện hợp lệ, có đủ dữ liệu.
- Bổ sung 3 unit test RULE-NOT-01..03 và hướng dẫn kiểm thử trong `docs/TESTING.md`.
- CI #579 PASS 5/5; ba ca RULE-NOT-01..03 đã được xác nhận trên Backend, Frontend, Blockchain, Audit Integration và Browser E2E.
- **Trạng thái:** hoàn tất gia cố NOT fail-closed.


## 3.64. Kiểm tra tính toàn vẹn cây nhóm luật đã lưu

- Rà soát bộ tải `loadRuleGroupTree` và bổ sung kiểm tra cấu trúc lấy trực tiếp từ PostgreSQL trước khi trả cây cho bộ đánh giá.
- Từ chối mục không liên kết đúng một đối tượng (luật hoặc nhóm con), mục đồng thời chứa cả hai liên kết, luật khác giai đoạn với nhóm cha và toán tử NOT có số toán hạng sai; luật GLOBAL tiếp tục được loại khỏi cây nhóm để chỉ chạy ở phạm vi toàn cục.
- Giữ nguyên khả năng tạo nhóm nháp rỗng; nhóm rỗng vẫn bị bộ đánh giá từ chối theo fail-closed khi được đem ra đánh giá.
- Bổ sung ba ca RULE-TREE-01..03 trong `docs/TESTING.md`.
- CI #584 PASS 5/5; Backend build và toàn bộ test thành công, Browser E2E hoàn tất luồng Admin/Student, Audit Integration và Blockchain đều đạt.
- **Trạng thái:** hoàn tất kiểm tra tính toàn vẹn cây nhóm luật đã lưu.


## 3.65. Từ chối toán hạng mơ hồ trong bộ đánh giá Rules Engine

- Gia cố `evaluateRuleTree` và bước preflight của NOT: mỗi toán hạng phải là chính xác một luật hoặc một nhóm con.
- Từ chối dữ liệu snapshot/cây đánh giá có đồng thời `rule` và `childGroup`, hoặc không có cả hai; không âm thầm ưu tiên một nhánh.
- Bổ sung hai unit test cho nhóm AND và NOT với toán hạng mơ hồ; thêm RULE-TREE-04..05 vào checklist.
- **Trạng thái:** đã commit mã, kiểm thử và tài liệu; chờ CI xác nhận.


## 3.66. Cập nhật tiến độ theo bằng chứng CI mới nhất

- Giai đoạn 5 (Rules Engine) tăng từ 95% lên 97%: đã bổ sung và xác nhận giới hạn cây luật khi tải/đánh giá/lưu, NOT fail-closed, kiểm tra dữ liệu nhóm đã lưu và từ chối toán hạng mơ hồ. Còn kiểm thử tải và review bảo mật cấu hình luật.
- Giai đoạn 8 (Kiểm thử/triển khai/tài liệu) tăng từ 86% lên 90%: Browser E2E đã bao phủ luồng Admin tạo/mở/đóng election, Student bỏ phiếu/biên nhận/lịch sử/reload/chống bỏ phiếu trùng, Admin xem kết quả và publish/verify Blockchain; CI kiểm tra backend, frontend, PostgreSQL, backup/restore và report. Còn checklist UI thủ công, kiểm thử testnet/production, hướng dẫn triển khai, báo cáo và video demo.
- CI #584 và #586 xác nhận 5/5 job; CI #587 trên commit tài liệu mới nhất cũng PASS 5/5.
- Công thức giữ nguyên: trung bình cộng 8 giai đoạn; (85 + 96 + 75 + 95 + 97 + 80 + 70 + 90) / 8 = **86,0%**.


## 3.67. Gia cố toán hạng số và giới hạn duyệt liên kết nhóm

- Bộ so sánh Rules Engine chỉ chấp nhận toán hạng số hữu hạn cho EQUALS/NOT_EQUALS/IN/NOT_IN; snapshot sai kiểu hoặc chứa Infinity/NaN không thể làm điều kiện đạt.
- API tạo luật từ chối giá trị không hữu hạn, bao gồm phần tử trong danh sách IN/NOT_IN.
- Duyệt cây nhóm để phát hiện liên kết vòng lặp có giới hạn độ sâu 8 và tối đa 200 nhóm; dữ liệu cũ vượt ngưỡng sẽ bị từ chối trước khi lưu liên kết mới.
- Bổ sung hai unit test RULE-OPERAND-01..02 cho snapshot sai kiểu và số không hữu hạn.
- **Trạng thái:** đã commit mã, test và checklist; chờ CI xác nhận.


## 3.68. Hoàn thiện các hạng mục bảo mật, automation và Blockchain – cập nhật 22/12/2026

- **Middleware/JWT – 85%:** chỉ chấp nhận HS256; xác thực payload là object, subject/studentCode không rỗng, role đúng enum và exp còn hiệu lực. Có unit test và HTTP integration test cho token ký đúng nhưng claim sai. CI #594 và #595 PASS 5/5. Còn token revocation/session và review chính sách log.
- **File System/Automation – 88%:** backup ghi file .partial rồi chỉ promote thành .dump sau khi file hoàn tất/khác rỗng; unit test kiểm tra cả thành công và file rỗng. Thêm `npm run maintenance:daily` chạy backup trước rồi mới xuất request report; CI #603 xác nhận orchestration, backup/restore PostgreSQL và report đều thành công. Còn cài lịch trên môi trường triển khai và restore drill production.
- **Blockchain – 78%:** mở rộng audit integration test: publish commitment lên Hardhat, xác nhận trong PostgreSQL, revert chain snapshot để receipt biến mất, chạy worker và xác nhận anchor hạ CONFIRMED → PENDING, xóa block metadata cũ. CI #601 PASS 5/5. Còn Sepolia/testnet, multi-replica coordination, KMS/HSM và security review.
- **Rules Engine – 98%:** thêm chặn toán hạng sai kiểu/số không hữu hạn và giới hạn duyệt cây; unit test cùng CI #592 PASS 5/5.
- **Kiểm thử tổng thể – 93%:** CI #601 và #603 PASS 5/5; Browser E2E kiểm tra luồng Admin/Student, bỏ phiếu, chống trùng, lịch sử/reload, kết quả, audit Blockchain và CSV; backend CI kiểm tra migration, test, backup/restore, request report và tác vụ bảo trì hằng ngày. Còn UI checklist thủ công, testnet/production, báo cáo và video demo.
- **Công thức cập nhật:** (90 + 99 + 94 + 98 + 99 + 93 + 83 + 98) / 8 = **94,25% ≈ 94,3%**. Đây là ước lượng theo khối lượng từng giai đoạn; không có nghĩa đã kiểm thử 94,3% hay hệ thống đủ điều kiện dùng cho bầu cử thật.


## 3.69. Hoàn thiện giao diện responsive và cập nhật tiến độ 93% – 22/12/2026

- **Giao diện:** sửa Sidebar cố định cao 100vh trên điện thoại; chuyển thành thanh điều hướng phía trên ở viewport <= 900px. Navbar tự xuống dòng ở <= 600px; giữ nút giao diện sáng/tối hiển thị trên màn hình nhỏ; bảng dữ liệu cuộn ngang trong vùng chứa.
- **Browser smoke test:** mở ứng dụng bằng Chromium với mock API cho cả ADMIN và STUDENT ở 390px, 768px và 1280px; đi qua từng mục điều hướng, kiểm tra document/body không tràn ngang, bật dark mode; xác nhận giao diện không còn nút chuyển ngôn ngữ.
- **CI #611 PASS 5/5:** Backend, Frontend, Blockchain, Audit Integration và Browser E2E. Job Browser E2E đã chạy cả responsive smoke matrix và real voting flow với PostgreSQL; luồng bỏ phiếu chính tiếp tục PASS.
- **Tài liệu:** cập nhật ma trận API với profile/password và lịch sử tham gia; cập nhật hướng dẫn giao diện và checklist kiểm thử responsive.
- **Tiến độ tại thời điểm ghi nhận:** 8 giai đoạn lần lượt 88%, 98%, 88%, 98%, 99%, 93%, 83%, 97%; trung bình 93,0%. Được cập nhật tiếp tại mục 3.70.


## 3.70. Gia cố cấu hình production, HTTP security và cập nhật tiến độ – 22/12/2026

- **Cấu hình môi trường:** export `envSchema` và kiểm tra PORT trong khoảng 1–65535; CORS chỉ nhận origin HTTP(S) hợp lệ, không wildcard/path; production bắt buộc HTTPS; Audit Reader phải khai báo đủ RPC/chain/address/code hash; Publisher yêu cầu Reader và AES key đầy đủ.
- **HTTP security:** middleware đặt nosniff, frame deny, Referrer-Policy, Permissions-Policy và CSP trước CORS/routes.
- **Request parser:** JSON sai cú pháp -> 400; payload quá 1 MB -> 413; encoding/charset không hỗ trợ -> 415. Không log nội dung body bị từ chối hoặc validation payload.
- **Kiểm thử mới:** env schema tests, security headers tests, parser error tests và log-sanitization test.
- **CI #623 PASS 5/5:** Backend, Frontend, Blockchain, Audit Integration, Browser E2E. Backend build/test và các job tích hợp đều thành công.
- **Tài liệu:** README phân biệt prototype `EVoting.sol` với `ElectionAuditRegistry` đã tích hợp Backend; mô tả rõ các giới hạn testnet/production.
- **Tiến độ điều chỉnh:** 90%, 99%, 94%, 98%, 99%, 93%, 83%, 98%; trung bình **94,3%**.
- **Phần chưa thể xác nhận để nâng lên 96%:** triển khai và đối soát Sepolia/testnet, multi-replica coordination, KMS/HSM/secret manager thật, rate limiting/revocation, nghiệm thu trực quan trên thiết bị, restore drill môi trường đích, báo cáo và video demo. Không coi CI local-chain là bằng chứng production.


## 3.70. Ngăn cache lưu response API và cập nhật tiến độ – 22/12/2026

- Bổ sung `Cache-Control: no-store, max-age=0`, `Pragma: no-cache` và `Expires: 0` vào middleware bảo mật dùng chung; áp dụng cho response thành công và response lỗi của API.
- Bổ sung unit test xác nhận đủ ba header cache cùng các security headers hiện có.
- Bổ sung HTTP integration test xác nhận response health và response 403 từ API quản trị đều có no-store; endpoint kiểm thử không phụ thuộc dữ liệu PostgreSQL.
- Bổ sung checklist `HTTP-CACHE-01..03` trong `docs/TESTING.md` và mô tả phạm vi/giới hạn trong tài liệu Middleware.
- Giai đoạn 3 tăng từ 94% lên 96%; giai đoạn 8 tăng từ 98% lên 99% theo khối lượng kiểm soát cache và bằng chứng kiểm thử mới.
- **Tiến độ trung bình mới:** (90 + 99 + 96 + 98 + 99 + 93 + 83 + 99) / 8 = **94,625%**, làm tròn đến phần trăm nguyên là **95%**.
- Không cộng điểm cho việc chỉ thêm tài liệu; tỷ lệ phản ánh thay đổi middleware và test mới. Còn rate limiting/revocation, testnet, triển khai production, nghiệm thu UI trực quan và bảo mật độc lập.


## 3.71. Giới hạn request đăng nhập – 22/12/2026

- Gắn `loginRateLimiter` vào `POST /api/auth/login`: tối đa 10 request/IP trong 15 phút.
- Request vượt ngưỡng trả HTTP 429 và `Retry-After`; không chạy logic xác thực.
- Bộ đếm tách biệt theo IP, tự reset khi hết cửa sổ và giới hạn số client được theo dõi để tránh Map tăng không kiểm soát.
- Thêm unit tests cho giới hạn, Retry-After, IP độc lập, reset thời gian và cấu hình sai.
- Bổ sung checklist `AUTH-RATE-01..05` và tài liệu nêu rõ giới hạn process-local.
- Giai đoạn Middleware tăng từ 96% lên 97%. Tổng trung bình: (90 + 99 + 97 + 98 + 99 + 93 + 83 + 99) / 8 = **94,75%**, làm tròn là **95%**.
- **Chưa coi là bảo vệ production đa replicas:** cần Redis/API gateway limiter, cấu hình proxy tin cậy đúng dải IP và kiểm thử tải/false positive. CI của commit mới đang chờ xác nhận.


## 3.72. Giới hạn đăng nhập theo IP và tài khoản – 22/12/2026

- Bổ sung hai lớp throttling cho `POST /api/auth/login`: tối đa 10 request/IP/15 phút và 30 request/mã sinh viên/15 phút.
- Mã sinh viên được chuẩn hóa trim/lowercase và băm SHA-256 trước khi làm khóa bộ đếm; Map không lưu mã sinh viên thô.
- Bộ đếm theo tài khoản giúp giới hạn thử đăng nhập từ nhiều IP khác nhau; mỗi tài khoản có cửa sổ riêng.
- Giữ nguyên giới hạn số client được theo dõi và trả 503 + Retry-After khi hết dung lượng, không xóa bộ đếm còn hiệu lực để nhường chỗ.
- Bổ sung unit tests cho key normalization, IP độc lập, account độc lập, giới hạn xuyên nhiều IP, capacity exhaustion và HTTP test xác nhận response 429 có Retry-After và Cache-Control no-store.
- **Trạng thái nghiệm thu:** CI #51092391202 trên commit `944a285` xác nhận 5/5 job pass (Backend, Frontend, Blockchain, Audit Integration, Browser E2E). Đã tăng giai đoạn Middleware từ 97% lên 98%; chưa coi limiter là production multi-replica vì vẫn cần Redis/API gateway.


- 22/12/2026: CI #51092391202 xác nhận kiểm thử rate limit theo IP/tài khoản, build Backend và Browser E2E đều pass; Middleware đạt 98%. Tổng trung bình cập nhật thành 94,875%, làm tròn 95%.


## 3.73. Bảo vệ tính toàn vẹn backup PostgreSQL – 22/12/2026

- Tạo sidecar SHA-256 cho mỗi file backup sau khi dump hoàn tất; checksum được tính theo stream để tránh nạp toàn bộ file lớn vào RAM.
- Restore kiểm tra sidecar tồn tại, đúng định dạng và khớp nội dung trước khi chạy `pg_restore`; thiếu hoặc sai checksum sẽ từ chối restore.
- Retention xóa cả file dump và sidecar; thêm unit tests cho checksum đúng, file bị sửa, sidecar thiếu/sai định dạng và dọn sidecar.
- CI Backend run #51093115712: `npm run build`, `npm test`, backup PostgreSQL 16, restore vào database tạm và daily maintenance đều PASS.
- Giai đoạn File System/Automation tăng từ 93% lên 95% sau khi CI xác nhận restore từ chối bản dump bị sửa. Trung bình 8 giai đoạn hiện tại: (91 + 99 + 98 + 98 + 99 + 95 + 84 + 99) / 8 = **95,375%**.
- Còn quy trình chuyển đổi backup cũ, lưu checksum/manifest tách quyền ghi hoặc ký số để chống sửa đồng thời dump + sidecar, kiểm thử lịch backup/restore trên staging và restore drill production.


## 3.74. Kiểm chứng block thay thế sau reorg – 22/12/2026

- Audit integration test thực hiện publish commitment trên Hardhat, lưu block hash vào PostgreSQL, revert chain về snapshot trước giao dịch.
- Sau reorg, test mine block thay thế ở cùng chiều cao, truy vấn block canonical và xác nhận hash khác block orphan.
- Worker chạy thật với PostgreSQL, phát hiện receipt cũ biến mất và đưa anchor CONFIRMED về PENDING, xóa blockNumber/blockHash/confirmedAt để chờ đối soát lại.
- CI audit integration run #51093529611 xác nhận bước Backend → Hardhat → PostgreSQL và reorg test PASS.
- Giai đoạn Blockchain tăng từ 83% lên 84%; tổng trung bình 8 giai đoạn là **95,125%** (làm tròn 95%).
- Chưa tăng thêm cho đến khi có kiểm thử Sepolia/testnet, xác minh nhiều RPC/replicas và đánh giá quản lý khóa.


- 22/12/2026: Bổ sung CI matrix Backend Node.js 22/24. Cả hai phiên bản đã qua `npm run build` và `npm test`; Node.js 24 cũng đã qua backup/restore và daily maintenance. Giai đoạn nền tảng tăng 90% → 91%; trung bình tạm tính 95,25%.


- 22/12/2026: CI run #51093928976 xác nhận Backend Node.js 22 và 24 đều build/test pass; backup SHA-256, restore đúng, từ chối bản dump bị sửa, request report và daily maintenance đều pass trên cả hai runtime. Giai đoạn Automation tăng 94% → 95%; tổng trung bình đạt 95,375%.


- 22/12/2026: Mở rộng CI matrix Node.js 22/24 cho Frontend và Backend. Frontend lint/build và Backend build/test đều pass trên cả hai phiên bản ở run #51094374804; giai đoạn nền tảng tăng 91% → 92%. Tổng trung bình 8 giai đoạn đạt 95,5% (làm tròn 96%). Browser E2E và Audit Integration của run này vẫn đang chạy tại thời điểm cập nhật.


- 22/12/2026: CI run #51094374804 trên commit `a4b2965` hoàn tất **7/7 job PASS**: Frontend Node.js 22/24, Backend Node.js 22/24, Blockchain, Audit Integration và Browser E2E. PR #73 vẫn chưa merge; cần nghiệm thu UI trực quan và môi trường testnet/staging trước khi chốt triển khai.


## 3.77. Chuẩn bị deploy Audit Registry lên Sepolia có xác nhận thủ công – 22/12/2026

- Thêm workflow `.github/workflows/deploy-audit-registry-sepolia.yml`, chỉ chạy khi người vận hành gọi thủ công và nhập đúng chuỗi xác nhận.
- Workflow yêu cầu GitHub Environment `sepolia`, environment secrets `SEPOLIA_RPC_URL` và `SEPOLIA_PRIVATE_KEY`; tài liệu yêu cầu bật Required reviewers trước khi sử dụng.
- Script deploy kiểm tra `EXPECTED_CHAIN_ID` trước khi gửi transaction; workflow đặt chain ID mong đợi là 11155111, chỉ deploy `ElectionAuditRegistry`, xác minh address/runtime code hash và lưu metadata artifact.
- CI bổ sung kịch bản Hardhat local xác nhận deploy bị từ chối trước transaction khi chain ID không khớp.
- **Không tính Sepolia đã hoàn thành:** workflow chưa được chạy vì cần chủ repository cấu hình Environment secrets và phê duyệt. Chỉ tăng tỷ lệ Blockchain sau khi có transaction hash/block number thật và Backend xác minh được contract trên Sepolia.


- 22/12/2026: Bổ sung chain ID preflight cho deploy Audit Registry và kiểm thử từ chối chain sai trước transaction trên Hardhat. Blockchain job run #51095082479 PASS. Chuẩn bị workflow deploy Sepolia có Environment approval; chưa triển khai testnet thật. Giai đoạn Blockchain tăng 84% → 85%; tổng trung bình 95,625%.

## 3.78. Kiểm tra chain ID dương và xác nhận CI mới nhất – 23/12/2026

- Script triển khai và script xác minh Audit Registry từ chối `EXPECTED_CHAIN_ID` rỗng, sai định dạng hoặc bằng 0; tiếp tục đối chiếu chain ID thực tế từ RPC trước khi xác nhận kết quả.
- Cập nhật tài liệu triển khai để nêu rõ điều kiện đầu vào và phạm vi bảo vệ; không ghi nhận đây là triển khai Sepolia thật.
- CI Build and test verification run #51216454071 trên commit `e380386e73557434641141aa6dd0f48b50260e37` hoàn tất **7/7 job PASS**: Backend Node.js 22/24, Frontend Node.js 22/24, Blockchain, Audit Integration và Browser E2E.
- Workflow kiểm tra khởi động GitHub Actions run #51216454062 cũng PASS.
- PR #73 ở trạng thái `clean`, có thể merge về mặt kỹ thuật nhưng vẫn chưa merge. Không tăng phần trăm hoàn thành chỉ vì CI chạy lại thành công; chưa có bằng chứng deploy Sepolia, nghiệm thu staging/production hoặc kiểm thử thiết bị thực tế.


## 3.79. Cấu hình IP client an toàn sau reverse proxy – 23/12/2026

- Bổ sung `TRUST_PROXY_HOPS`, mặc định `0`, chỉ nhận số nguyên từ `0` đến `10`.
- Express chỉ sử dụng số lớp reverse proxy do người vận hành khai báo; không tự động tin `X-Forwarded-For`.
- Cập nhật `backend/.env.example` và `docs/TESTING.md`, nêu rõ chỉ đặt `1` khi Backend chỉ nhận lưu lượng qua đúng một proxy tin cậy và không thể bị truy cập vòng ngoài.
- Bổ sung kiểm thử cấu hình mặc định, giá trị hợp lệ và các giá trị âm/vượt giới hạn/không phải số.
- Mục tiêu: tránh giới hạn đăng nhập theo IP bị áp dụng nhầm cho tất cả người dùng sau Nginx, đồng thời không mở mặc định khả năng giả mạo IP.
- Chưa ghi nhận CI cho thay đổi này cho đến khi các workflow trên commit mới nhất hoàn tất.


## 3.80. Kiểm thử hồ sơ sinh viên trên trình duyệt và hoàn thiện cấu hình proxy – 23/12/2026

- Bổ sung Browser E2E trên Chromium/PostgreSQL: Student cập nhật họ tên và email qua giao diện, kiểm tra trường bắt buộc, xác nhận HTTP 200 và dữ liệu phản hồi, reload trang để xác nhận dữ liệu được lưu bền vững, sau đó khôi phục hồ sơ seed để không làm bẩn dữ liệu kiểm thử.
- Bổ sung `TRUST_PROXY_HOPS` trong env schema (mặc định 0, giới hạn 0–10) và cấu hình Express `trust proxy` rõ ràng; cập nhật `.env.example`, tài liệu triển khai và kiểm thử giá trị hợp lệ/không hợp lệ.
- Gia cố deploy/verifier Audit Registry: từ chối chain ID không dương và đối chiếu chain ID thực tế trước khi xác nhận metadata.
- CI Build and test verification run #51219555489 trên commit `94c6b0972ac38ac9d60fb33ba49ee0c39bcb4763` PASS **7/7 job**: Backend Node.js 22/24, Frontend Node.js 22/24, Blockchain, Audit Integration và Browser E2E.
- Workflow kiểm tra GitHub Actions run #51219555466 PASS.
- Cập nhật ước lượng các giai đoạn 1/2/3/4/7 theo phần việc và bằng chứng mới: 93%, 100%, 99%, 99%, 88%. Trung bình 8 giai đoạn là **96,5%**, làm tròn **97%**.
- **Không đồng nghĩa sẵn sàng production:** chưa deploy Sepolia, chưa có KMS/HSM/Redis thật, chưa nghiệm thu thiết bị vật lý/staging/production, kiểm thử tải và security review độc lập. PR #73 vẫn mở, chưa merge.


## 3.81. Rà soát cấu hình phát hành và sửa tài liệu triển khai – 23/12/2026

- Phát hiện backend/.env.example chứa chuỗi `\\n` hiển thị nguyên văn thay vì xuống dòng thật; đã chuẩn hóa để file có thể sao chép làm cấu hình môi trường.
- Sửa README: cổng PostgreSQL khớp Docker Compose (5434, không còn 5435), hướng dẫn sao chép .env.example, cấu hình TRUST_PROXY_HOPS và VITE_API_URL.
- Tạo docs/DEPLOYMENT.md: kiến trúc tối thiểu, secrets, TLS/reverse proxy, giới hạn một Backend replica do rate limiter process-local, phát hành, backup/restore và danh sách nghiệm thu còn thiếu.
- Đây là hoàn thiện tài liệu và sửa cấu hình mẫu, không chứng minh có hạ tầng production hoặc đã triển khai Sepolia. Không tăng phần trăm tổng thể chỉ từ tài liệu.


## 3.82. Hoàn thiện đóng Backend an toàn – 23/12/2026

- Thay xử lý SIGINT/SIGTERM trực tiếp bằng quy trình đóng có thời hạn: dừng Audit Reconciliation Worker, ngừng nhận kết nối mới, đóng kết nối nhàn rỗi, chờ request đang xử lý và ngắt PostgreSQL.
- Sau tối đa 10 giây, đóng cưỡng bức các kết nối HTTP còn lại; lỗi đóng server hoặc ngắt database được phản ánh bằng exit code khác 0.
- Bảo đảm nhiều tín hiệu dừng liên tiếp không chạy lặp quy trình đóng/ngắt database.
- Thêm 4 kiểm thử cho đóng bình thường, tín hiệu trùng, lỗi đóng/ngắt database, timeout và cấu hình timeout không hợp lệ.
- Chưa tăng phần trăm tổng thể trước khi CI xác nhận mã nguồn mới.

## 3.83. Kiểm thử mở cuộc bầu cử trực tiếp trên giao diện Admin – 23/12/2026

- Phát hiện Browser E2E trước đó tạo cuộc bầu cử qua giao diện nhưng chuyển trạng thái DRAFT → OPEN bằng HTTP request trực tiếp từ test, chưa mô phỏng thao tác người quản trị.
- Chỉnh `frontend/tests/e2e-voting-real.mjs`: Admin chọn trạng thái OPEN trên dropdown **Trạng thái** của đúng cuộc bầu cử vừa tạo; test chờ PATCH thật, xác nhận HTTP 200, trạng thái OPEN hiển thị trên giao diện và snapshot cử tri đã khóa.
- Cập nhật `docs/TESTING.md` để phân biệt thao tác UI với kiểm tra API trực tiếp.
- Đây là tăng độ trung thực của kiểm thử E2E, không thay đổi nghiệp vụ Backend và không tự tăng tỷ lệ hoàn thành.
- Commit kiểm thử: `452acb94079eed2b53b843cf5b8a0e029e9bdc9a`; CI trên commit này cần hoàn tất trước khi xác nhận PASS.

## 3.84. Kiểm tra khóa trạng thái cuộc bầu cử đã đóng – 23/12/2026

- Mở rộng Browser E2E sau khi Admin đóng cuộc bầu cử: xác nhận dropdown **Trạng thái** hiển thị CLOSED và bị disabled, không thể mở lại từ giao diện.
- Cập nhật checklist `docs/TESTING.md` để ghi rõ điều kiện khóa thao tác trên UI.
- Không thay đổi nghiệp vụ Backend; không tăng tỷ lệ tiến độ trước khi CI xác nhận.
- Commit kiểm thử: `c269325e4f4db9583d27ff24020e7b25f3f0e35c`; chờ CI trên commit mới nhất.


## 3.85. Hợp nhất kiểm thử E2E và chuẩn bị nghiệm thu demo – 23/12/2026

- PR #73 đã được squash-merge vào `main`, commit `02dd5837cb9bd05433098c6d1beb561918e37eb7`. CI trước merge xác nhận 7/7 job PASS và workflow kiểm tra cú pháp GitHub Actions PASS.
- Browser E2E mô phỏng thao tác Admin mở cuộc bầu cử bằng dropdown trạng thái, xác nhận PATCH thành công và snapshot cử tri; sau khi đóng, dropdown bị vô hiệu hóa, không thể mở lại.
- Bổ sung `docs/KICH_BAN_DEMO.md`: hướng dẫn chuẩn bị PostgreSQL, Backend, Frontend; trình diễn Admin/Student; kiểm tra phiếu trùng, biên nhận, kết quả và giới hạn Blockchain.
- Bổ sung checklist nghiệm thu thủ công Chrome/Edge/Firefox và điện thoại thật trong `docs/tien-do/08_KIEM_THU_TRIEN_KHAI_TAI_LIEU.md`. Đây là danh sách chờ thực hiện, không đánh dấu PASS khi chưa có thiết bị và bằng chứng.
- Sau merge, CI trên `main` chạy tại workflow #51222681456 và workflow kiểm tra Actions #51222681467. Chỉ cập nhật kết quả cuối sau khi workflow #51222681456 hoàn tất.
- Các hạng mục không thể tự hoàn tất trong repository: cấu hình secrets và phê duyệt deploy Sepolia, KMS/HSM, Redis/shared limiter, thiết bị thật, staging/production và security review độc lập.


## 3.87. Mở rộng smoke test giao diện trên ba trình duyệt – 23/12/2026

- Tách cấu hình smoke test để chạy Chromium, Firefox và WebKit bằng biến `PLAYWRIGHT_BROWSER`.
- Cập nhật workflow CI trên nền `main` mới nhất; mỗi engine chạy các kịch bản Admin/Sinh viên ở ba kích thước màn hình, đổi theme và ngôn ngữ, kiểm tra tràn ngang.
- Giữ nguyên Browser E2E bỏ phiếu thật với PostgreSQL/Hardhat trên Chromium.
- Chỉ đánh dấu hoàn thành sau khi toàn bộ CI trên nhánh cập nhật đạt PASS.

## 3.88. Gia cố request Frontend, lịch Rules và trạng thái bầu cử – 26/12/2026

- **Frontend Student:** thêm khóa request dùng chung cho polling, quay lại tab và nút làm mới; không gửi request danh sách thứ hai khi request trước chưa hoàn tất. Hủy request đang chạy khi đổi tài khoản/đăng xuất để response cũ không ghi đè phiên mới.
- **Rules Engine:** trước khi ghi lịch sử, đối chiếu `electionId`, `phase`, `context`, `ruleId`, kết quả và thông báo. Retry cùng dữ liệu không tạo thêm bản ghi; context mới vẫn được lưu. Bổ sung unit test cho hai trường hợp.
- **Trạng thái:** chỉ cho phép mở thủ công trong khoảng thời gian bầu cử; worker ghi nguồn riêng `SCHEDULE_OPEN`, `SCHEDULE_CLOSE` hoặc `SCHEDULE_EXPIRED` và thời điểm chuyển trạng thái.
- **Thông báo Admin:** bỏ suy luận sự kiện tự động dựa trên `updatedAt`; chỉ gắn nhãn tự động khi metadata trạng thái xác nhận nguồn từ worker. Thông báo tự động có thời hạn hiển thị 24 giờ.
- **Chỉnh sửa cuộc bầu cử:** chức năng đã được sửa trong đợt trước và người dùng xác nhận hoạt động bình thường. Đợt này không thay đổi logic chỉnh sửa và không ghi nhận đây là lỗi tồn đọng.
- **Lint:** sửa nhóm cảnh báo `prefer-const` có thể tự động khắc phục trong tiện ích XLSX; không tắt các quy tắc Lint và không thay đổi nghiệp vụ. Các cảnh báo `any`/React Hooks còn lại được giữ để xử lý có kiểm soát.
- **Migration:** thêm `20261226100000_add_election_status_change_metadata` cho nguồn và thời điểm chuyển trạng thái. Cần CI xác nhận migration trên PostgreSQL sạch; chưa chạy migration hoặc thao tác database máy cá nhân.
- **Tài liệu:** cập nhật README, checklist kiểm thử và tiến độ. Chưa điều chỉnh tỷ lệ hoàn thành trước khi CI xác nhận; chưa yêu cầu cập nhật mã nguồn trên máy cá nhân.


## 3.89. Đồng bộ tiến độ sau khi hoàn thiện Rules và thông báo – 26/12/2026

- PR #131 đã được hợp nhất vào `main` tại commit `0dfe90e5055ce294b11a483422849320c80b53dc`.
- Cảnh báo Rules được hiển thị riêng cho từng cuộc bầu cử chưa đạt điều kiện; cảnh báo trên trang quản lý xuất hiện trước giờ mở. Chỉ khi đến giờ tự động mở mà Rules vẫn không đạt, hệ thống mới tạo thông báo chuông tương ứng.
- Không tạo thông báo chuông nhắc chung "Sắp diễn ra" cho cuộc bầu cử DRAFT/SCHEDULED.
- CI trên commit `0dfe90e5055ce294b11a483422849320c80b53dc` hoàn tất **7/7 job PASS**: Frontend Node.js 22/24, Backend Node.js 22/24, Blockchain, Audit Integration và Browser E2E.
- Đã đồng bộ checklist kiểm thử để phản ánh đúng hành vi thông báo và phân biệt Browser E2E tự động với nghiệm thu thủ công. Các mục kiểm thử thủ công, kiểm tra migration trên máy cá nhân, triển khai Sepolia, KMS/HSM, Redis/shared limiter, staging/production, tải và security review độc lập vẫn chưa được xác nhận.
- Không tăng tỷ lệ tổng thể chỉ vì tài liệu được đồng bộ hoặc CI tự động thành công.
