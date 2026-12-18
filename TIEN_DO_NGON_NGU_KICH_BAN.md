# BẢNG TIẾN ĐỘ TRIỂN KHAI NGÔN NGỮ KỊCH BẢN – E-VOTING

> Cập nhật: 18/12/2026  
> Repository: `vuthithao512005/E-Voting`  
> Phạm vi: Đối chiếu mã nguồn và tài liệu hiện có trên nhánh mặc định. Trạng thái "đã có" phản ánh chức năng/mã nguồn đã được ghi nhận, không đồng nghĩa mọi trường hợp đã được kiểm thử trên môi trường thực tế.

## 1. Tổng quan tiến độ

**Tiến độ tổng thể ước tính: khoảng 58%** (trung bình tỷ lệ ước tính của 8 giai đoạn). Đây là con số đánh giá theo phạm vi công việc đã có và còn thiếu, không phải kết quả đo tự động hoặc tỷ lệ test pass.

| STT | Giai đoạn | Trạng thái | 📊 **TIẾN ĐỘ HOÀN THÀNH** | Nội dung đã có | Việc còn cần làm |
|---|---|---|---:|---|---|
| 1 | Nền tảng Node.js | Đã triển khai | 🟩 **85%** | Node.js, NPM, ES Modules, TypeScript, Express 5, cấu hình `.env`, kết nối PostgreSQL qua Prisma Adapter. | Rà soát tài liệu phiên bản môi trường và xác minh quy trình khởi động trên máy triển khai. |
| 2 | RESTful API | Đã triển khai phần nghiệp vụ chính | 🟩 **80%** | API cho đăng nhập, sinh viên, lớp học, cuộc bầu cử, ứng viên, quyền tham gia, bỏ phiếu và Rules; có Routing, kiểm tra dữ liệu bằng Zod, JSON request/response và HTTP status phù hợp ở nhiều luồng. | Rà soát ma trận endpoint, phương thức HTTP, validation, lỗi biên và tính nhất quán response. |
| 3 | Middleware và xác thực | Đã triển khai một phần | 🟨 **55%** | JWT Authentication, middleware `authenticate`, `requireAdmin`, phân quyền ADMIN/STUDENT, bcryptjs. | Kiểm tra/hoàn thiện Error Middleware, Not Found Middleware, Logging Middleware; kiểm thử token hết hạn, sai quyền và lỗi không xử lý. |
| 4 | Tích hợp cơ sở dữ liệu | Đã triển khai | 🟩 **85%** | PostgreSQL, Prisma ORM, schema/migrations, CRUD, quan hệ dữ liệu, transaction, unique constraint và xử lý một số lỗi DB. | Kiểm thử transaction đồng thời, rollback, dữ liệu biên, phục hồi và backup/restore. Tiếp tục sử dụng database hiện tại, không tạo DB mới nếu không cần. |
| 5 | Rules Engine bằng JavaScript/TypeScript | Đã triển khai, đã bổ sung thực thi trước khi mở bầu cử | 🟩 **90%** | Fixed Rules F01–F07; Dynamic Rules; nhóm AND/OR/NOT/SEQUENCE; Rule Evaluator; whitelist trường/toán tử; kiểm tra trước khi mở và trước khi công bố kết quả; snapshot phiên bản; Rule Execution Logger; test tự động cho logic và snapshot. | Kiểm thử tích hợp trên PostgreSQL; bổ sung test API mở bầu cử, kiểm tra rollback snapshot khi luật không đạt và kiểm tra các tình huống đồng thời. |
| 6 | File System và Automation | Đã triển khai một phần | 🟨 **40%** | Có chức năng nhập Excel/CSV; Backend có middleware ghi request log JSON Lines, chia file theo ngày/giới hạn kích thước, dùng `fs`, `path`, `os`, `events`; có lệnh chủ động sao lưu PostgreSQL bằng `pg_dump`. | Kiểm thử chạy backup/restore trên database thử nghiệm; bổ sung xuất báo cáo tự động, lịch chạy backup và chính sách lưu trữ/xóa backup cũ. |
| 7 | Tích hợp Blockchain | Mới có bộ khung | 🟥 **10%** | Có cấu hình Hardhat, mạng mô phỏng và cấu hình Sepolia; có file Solidity `contracts/EVoting.sol`. | Hợp đồng hiện chưa có logic bỏ phiếu thực tế. Cần thiết kế/viết/test/deploy Smart Contract; tích hợp Backend bằng ethers.js; gửi giao dịch, lưu transaction hash, theo dõi trạng thái, xử lý RPC lỗi và đồng bộ trạng thái. |
| 8 | Kiểm thử, triển khai và tài liệu | Đã triển khai một phần | 🟨 **35%** | Có README hướng dẫn cài đặt, cấu hình, chạy Backend/Frontend, API chính và Rules. Một số lần CI trước đây đã build thành công. | Hoàn thiện test API, middleware, Rules Engine, bỏ phiếu đồng thời/trùng và Blockchain; kiểm thử UI end-to-end; hướng dẫn triển khai; tài liệu API/báo cáo và video demo. |

> **Chú giải màu:** 🟩 Từ 70% trở lên · 🟨 Từ 20% đến dưới 70% · 🟥 Dưới 20%.  
> **Cách hiểu phần trăm:** Đây là ước lượng tiến độ theo khối lượng chức năng đã được ghi nhận so với phạm vi cần hoàn thiện của từng giai đoạn. Không nên hiểu 85% là đã kiểm thử đạt 85% hay 85% số API đã pass. Tỷ lệ sẽ được điều chỉnh khi có thêm mã nguồn, test và bằng chứng triển khai.

## 2. Chi tiết các chức năng nghiệp vụ đã có

### Backend và API
- Đăng nhập, lấy thông tin tài khoản và xác thực JWT.
- Quản lý sinh viên và lớp học.
- Quản lý cuộc bầu cử, ứng viên và danh sách người đủ điều kiện.
- Sinh viên xem cuộc bầu cử đủ điều kiện và gửi phiếu.
- Admin xem kết quả tổng hợp sau khi cuộc bầu cử đóng.
- Kiểm tra quyền tham gia và trạng thái cuộc bầu cử trước khi nhận phiếu.

### Toàn vẹn dữ liệu bỏ phiếu
- Tách bảng `VoteParticipation` và `Ballot`; bảng lá phiếu không lưu trực tiếp `studentId`.
- Dùng transaction để ghi nhận lượt tham gia và lá phiếu.
- Unique constraint trên cặp `(electionId, studentId)` trong `VoteParticipation` nhằm ngăn bỏ phiếu nhiều lần.
- Không cung cấp API sửa lá phiếu đã ghi nhận.
- Kiểm tra số lượt tham gia và số lá phiếu trước khi công bố kết quả.

> Thiết kế tách bảng giúp giảm liên kết trực tiếp giữa danh tính và lựa chọn trong mô hình dữ liệu ứng dụng; không nên tuyên bố ẩn danh tuyệt đối nếu chưa có đánh giá bảo mật độc lập đối với database, log, quyền truy cập và vận hành.

### Rules Engine
- Fixed Rules F01–F07 được định nghĩa trong backend.
- Dynamic Rules cấu hình theo hai giai đoạn: trước khi mở bầu cử và trước khi công bố kết quả.
- Có các toán tử so sánh và danh sách trường dữ liệu được whitelist.
- Hỗ trợ nhóm luật AND, OR, NOT và SEQUENCE.
- Có kiểm tra liên kết nhóm luật, phát hiện vòng lặp và lưu snapshot khi khóa bộ luật.
- Lưu lịch sử đánh giá luật và ngữ cảnh thực thi.

## 3. Các đầu việc tiếp theo theo thứ tự ưu tiên

| Ưu tiên | Đầu việc | Kết quả cần đạt |
|---|---|---|
| P0 | Rà soát Error Middleware, Not Found và Logging Middleware | Luồng request có xử lý lỗi tập trung, log nhất quán và phản hồi lỗi rõ ràng. |
| P0 | Viết bộ kiểm thử cho API, xác thực và bỏ phiếu | Có test cho quyền truy cập, token, bỏ phiếu trùng, gửi đồng thời, trạng thái bầu cử và rollback. |
| P1 | Hoàn thiện Automation bằng Node.js | Đã có request log và lệnh backup; tiếp tục kiểm thử restore, xuất báo cáo và lập lịch chạy. |
| P1 | Hoàn thiện test Rules Engine | Bao phủ AND/OR/NOT/SEQUENCE, nhóm lồng nhau, dữ liệu thiếu, snapshot và lỗi. |
| P2 | Phát triển Smart Contract | Có nghiệp vụ bỏ phiếu tối thiểu, kiểm tra quyền/điều kiện, chống giao dịch trùng và test trên mạng mô phỏng. |
| P2 | Tích hợp ethers.js | Backend gửi giao dịch, nhận transaction hash, theo dõi receipt/trạng thái và xử lý lỗi RPC. |
| P2 | Kiểm thử và tài liệu cuối kỳ | API docs, báo cáo học phần, hướng dẫn demo và video demo. |

## 4. Tiêu chí xác nhận hoàn thành

Không chuyển một giai đoạn sang "Hoàn thành" chỉ vì đã có file hoặc giao diện. Cần có bằng chứng phù hợp:

- **Nền tảng/API:** build thành công và kiểm thử endpoint bằng request thực tế.
- **Middleware:** test được luồng hợp lệ, thiếu token, token sai/hết hạn, sai vai trò và lỗi server.
- **Database:** kiểm tra quan hệ, transaction, rollback, constraint và dữ liệu đồng thời.
- **Rules:** test từng toán tử, nhóm lồng nhau, điều kiện không hợp lệ và lịch sử thực thi.
- **Automation:** chạy được backup, restore thử trên môi trường kiểm thử và xuất được báo cáo.
- **Blockchain:** compile, test contract, deploy lên mạng thử nghiệm, gọi được từ backend và xác nhận transaction receipt.
- **Kiểm thử/tài liệu:** có kết quả test, hướng dẫn tái lập, báo cáo và video demo.

## 5. Quy ước cập nhật bảng tiến độ

Mỗi khi hoàn thành một đầu việc:
1. Cập nhật trạng thái và tỷ lệ ước tính tại bảng tương ứng.
2. Ghi rõ bằng chứng: đường dẫn file, API, test hoặc PR/commit.
3. Chỉ tăng tỷ lệ khi có thay đổi thực tế và bằng chứng phù hợp.
4. Không ghi thông tin bí mật như mật khẩu, JWT secret, private key hoặc chuỗi kết nối thật vào tài liệu.

---
*Tài liệu tiến độ được lập từ tình trạng mã nguồn và tài liệu đã rà soát; các mục chưa được kiểm thử trực tiếp được ghi rõ là cần xác minh, không mặc định là đã hoàn thành.*


## 9. Cập nhật thực hiện Rules Engine – 18/12/2026
- Khi Admin chuyển cuộc bầu cử sang OPEN, Backend khóa bản ghi cuộc bầu cử, tạo snapshot bộ luật và đánh giá giai đoạn BEFORE_ELECTION_OPEN trong cùng transaction Serializable.
- Ngữ cảnh kiểm tra trước khi mở gồm số ứng viên, số cử tri đủ điều kiện và thời lượng cuộc bầu cử tính theo giờ.
- Nếu luật không đạt, trạng thái không chuyển sang OPEN; snapshot mới tạo được gỡ khóa để Admin có thể chỉnh sửa cấu hình và thử lại. Lịch sử RuleExecution vẫn được giữ lại.
- Khi công bố kết quả, giai đoạn BEFORE_RESULT_PUBLICATION tiếp tục sử dụng snapshot đã khóa khi mở bầu cử.
- Đã bổ sung unit test cho logic cây luật và snapshot; GitHub Actions chạy test trước bước build Backend.
- Trạng thái: đã cập nhật mã nguồn trên nhánh sửa lỗi; chỉ đánh dấu hoàn tất sau khi CI chạy thành công.
