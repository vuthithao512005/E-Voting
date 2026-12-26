# Kiểm thử E-Voting

## Checklist — Hướng dẫn nhập CSV (2026-12-17)

**Trạng thái hiện tại:** Chưa thực hiện kiểm thử sau thay đổi giao diện.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-UI-01 | Mở phần nhập danh sách cuộc bầu cử | Hiển thị giải thích tiếng Việt cho `title`, `description`, `startAt`, `endAt` | Chưa chạy |
| CSV-UI-02 | Mở phần nhập sinh viên | Hiển thị giải thích tiếng Việt cho mã sinh viên, họ tên, email và mật khẩu | Chưa chạy |
| CSV-UI-03 | Mở phần nhập ứng viên | Hiển thị giải thích tiếng Việt cho mã ứng viên, họ tên và chương trình hành động | Chưa chạy |
| CSV-UI-04 | Kiểm tra ví dụ CSV | Tên cột và thứ tự trong ví dụ khớp định dạng hệ thống yêu cầu | Chưa chạy |
| CSV-UI-05 | Chọn file CSV UTF-8 có dòng tiêu đề hợp lệ | Hệ thống đọc file và hiển thị dữ liệu xem trước | Chưa chạy |
| CSV-UI-06 | Chọn file sai tiêu đề hoặc sai thứ tự cột | Hiển thị thông báo lỗi tiêu đề | Chưa chạy |
| CSV-UI-07 | Nhập cuộc bầu cử có ngày giờ ISO 8601 kèm múi giờ | Chấp nhận ngày giờ hợp lệ; từ chối ngày giờ không có múi giờ hoặc kết thúc trước bắt đầu | Chưa chạy |

## Cách xác minh
1. Chạy frontend theo hướng dẫn trong README.
2. Đăng nhập bằng tài khoản quản trị.
3. Mở lần lượt các mục quản lý có chức năng nhập CSV.
4. Đối chiếu nội dung hướng dẫn, bảng giải thích và ví dụ.
5. Chọn file CSV mẫu, kiểm tra xem trước và chỉ xác nhận nhập khi dữ liệu hợp lệ.

Không đánh dấu kịch bản là đạt nếu chưa thực sự thực hiện và quan sát kết quả.


## Checklist — Nhập CSV từng dòng (2026-12-18)

**Trạng thái:** GitHub Actions run #52 đã build thành công frontend và backend; chưa thực hiện kiểm thử runtime trên trình duyệt và cơ sở dữ liệu.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-ROW-01 | Nhập file sinh viên có cả dòng hợp lệ và email/mã đã tồn tại | Dòng hợp lệ được tạo; dòng trùng được báo đúng số dòng; mật khẩu được băm | Chưa chạy |
| CSV-ROW-02 | Nhập file cuộc bầu cử có một dòng ngày giờ sai | Các dòng hợp lệ được tạo; dòng sai được báo lỗi; không tạo cuộc bầu cử từ dòng sai | Chưa chạy |
| CSV-ROW-03 | Nhập ứng viên vào cuộc bầu cử chưa đóng, chưa có phiếu | Dòng hợp lệ được thêm; mã trùng được báo theo dòng | Chưa chạy |
| CSV-ROW-04 | Nhập ứng viên vào cuộc bầu cử đã đóng hoặc đã có phiếu/lượt tham gia | API từ chối thao tác và không thêm ứng viên | Chưa chạy |
| CSV-ROW-05 | Kiểm tra giao diện sau khi API trả về kết quả một phần | Hiển thị tổng số dòng, số thành công, số lỗi và nội dung lỗi theo số dòng | Chưa chạy |

Không đánh dấu các kịch bản runtime là đạt chỉ dựa trên kết quả build CI.


## Checklist — Hồ sơ cá nhân và thông báo Student (2026-12-21)

**Trạng thái:** API hồ sơ/đổi mật khẩu đã có PostgreSQL integration tests; CI PR #51 pass. Thông báo được tổng hợp từ trạng thái election; CI PR #52 pass. Các bước UI dưới đây chưa được xác nhận bằng thao tác trình duyệt thủ công.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| STUDENT-ACCOUNT-01 | Sinh viên cập nhật họ tên và email hợp lệ | Lưu thành công, thông tin hiển thị được cập nhật | Chưa chạy UI |
| STUDENT-ACCOUNT-02 | Cập nhật email đã thuộc tài khoản khác | API trả lỗi xung đột; dữ liệu cũ được giữ nguyên | Có API test |
| STUDENT-ACCOUNT-03 | Thử sửa mã sinh viên hoặc vai trò | Không có trường chỉnh sửa; API chỉ cập nhật họ tên/email | Có kiểm thử API |
| STUDENT-ACCOUNT-04 | Đổi mật khẩu với mật khẩu hiện tại sai | Từ chối, không thay đổi mật khẩu | Có API test |
| STUDENT-ACCOUNT-05 | Đổi mật khẩu thành công rồi đăng nhập bằng mật khẩu mới | Đăng nhập bằng mật khẩu mới thành công; mật khẩu cũ không còn hợp lệ | Có kiểm thử hash/API; cần xác nhận UI |
| STUDENT-NOTI-01 | Có election SCHEDULED/DRAFT trong tương lai | Không tạo thông báo chuông nhắc chung “Sắp diễn ra”; trạng thái cuộc bầu cử vẫn hiển thị trong danh sách | Đã rà soát logic trên main; cần xác nhận UI thủ công |
| STUDENT-NOTI-02 | Election OPEN trong thời gian nhận phiếu, chưa bỏ phiếu | Hiển thị thông báo đang mở và lời nhắc tham gia | Chưa chạy UI |
| STUDENT-NOTI-03 | Election OPEN và sinh viên đã bỏ phiếu | Hiển thị trạng thái đã bỏ phiếu | Chưa chạy UI |
| STUDENT-NOTI-04 | Election CLOSED hoặc đã qua endAt | Hiển thị trạng thái đã kết thúc | Chưa chạy UI |
| STUDENT-NOTI-05 | Nhấn một thông báo | Đóng popover và mở đúng election tương ứng | Chưa chạy UI |
| STUDENT-NOTI-06 | Không có election phù hợp | Hiển thị trạng thái rỗng, không báo có thông báo giả | Chưa chạy UI |
| STUDENT-NOTI-07 | Mở thông báo ở màn hình nhỏ và dark mode | Popover không tràn màn hình; nội dung đọc được | Chưa chạy UI |

Không đánh dấu các trường hợp “Chưa chạy UI” là đạt chỉ dựa trên CI build/test.


## Checklist — Kiểm tra lựa chọn ứng viên khi tạo cuộc bầu cử

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| ADMIN-CANDIDATE-CREATE-01 | Chọn sinh viên hợp lệ làm ứng viên và tạo cuộc bầu cử | Gửi đúng mã sinh viên, họ tên; tạo thành công | Chưa chạy thủ công |
| ADMIN-CANDIDATE-CREATE-02 | Một ID ứng viên đã chọn không còn trong danh sách sinh viên hiện tại | Dừng gửi API và yêu cầu tải lại danh sách/chọn lại | Chưa chạy thủ công |
| ADMIN-CANDIDATE-CREATE-03 | Danh sách ứng viên có mã sinh viên trùng nhau (không phân biệt chữ hoa/thường) | Dừng gửi API và hiển thị lỗi trùng mã | Chưa chạy thủ công |
| ADMIN-CANDIDATE-CREATE-04 | Tải lỗi kết quả bầu cử và API không trả message | Hiển thị thông báo tiếng Việt có dấu | Chưa chạy thủ công |


## Checklist — Mã ứng viên không phân biệt chữ hoa/chữ thường

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| ADMIN-CANDIDATE-CODE-01 | Tạo cuộc bầu cử có hai mã ứng viên chỉ khác kiểu chữ | API từ chối dữ liệu trùng | Chờ CI |
| ADMIN-CANDIDATE-CODE-02 | Thêm ứng viên có mã chỉ khác kiểu chữ với mã đã tồn tại | HTTP 409, không tạo bản ghi | Chờ CI |
| ADMIN-CANDIDATE-CODE-03 | Sửa mã ứng viên thành mã của ứng viên khác nhưng khác kiểu chữ | HTTP 409, dữ liệu cũ được giữ nguyên | Chờ CI |
| ADMIN-CANDIDATE-CODE-04 | Sửa thông tin ứng viên mà không đổi mã | Cập nhật thành công nếu cuộc bầu cử còn cho phép chỉnh sửa | Chờ CI |


## Checklist — Khóa thao tác quản trị khi cuộc bầu cử đã mở

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| ADMIN-LOCK-UI-01 | Chọn cuộc bầu cử trạng thái OPEN nhưng chưa có phiếu | Form thêm/sửa ứng viên và nút sửa/xóa từng ứng viên bị khóa; hiển thị lý do | Chưa chạy UI |
| ADMIN-LOCK-UI-02 | Chọn cuộc bầu cử trạng thái CLOSED | Không cho thêm/sửa/xóa ứng viên hoặc xóa cuộc bầu cử | Chưa chạy UI |
| ADMIN-LOCK-UI-03 | Cuộc bầu cử chưa mở nhưng đã có lượt tham gia/lá phiếu | Các thao tác làm thay đổi ứng viên và xóa cuộc bầu cử bị khóa | Chưa chạy UI |
| ADMIN-LOCK-UI-04 | Cuộc bầu cử ở trạng thái DRAFT/SCHEDULED, chưa có phiếu | Có thể thao tác quản lý ứng viên và xóa cuộc bầu cử theo quyền Admin | Chưa chạy UI |

Không đánh dấu các kịch bản UI là đạt chỉ dựa trên build CI.


## Checklist — Đối chiếu trạng thái khi gửi phiếu bị gián đoạn

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| STUDENT-VOTE-RECOVERY-01 | Máy chủ ghi nhận phiếu nhưng phản hồi POST bị mất | Frontend gọi lịch sử tham gia; tìm thấy biên nhận thì hiển thị đã bỏ phiếu và biên nhận, không gửi POST lần hai | Chưa chạy UI/runtime |
| STUDENT-VOTE-RECOVERY-02 | POST thất bại và lịch sử tham gia không có cuộc bầu cử tương ứng | Hiển thị lỗi cùng hướng dẫn tải lại trạng thái; không tự động gửi lại phiếu | Chưa chạy UI/runtime |
| STUDENT-VOTE-RECOVERY-03 | POST thất bại và API lịch sử cũng không truy cập được | Hiển thị trạng thái chưa xác minh; hướng dẫn kiểm tra kết nối/tải lại; không tự động gửi lại | Chưa chạy UI/runtime |
| STUDENT-VOTE-RECOVERY-04 | Đối chiếu lịch sử sau lỗi | Chỉ sử dụng receiptId, createdAt và election; không hiển thị hoặc truy vấn lựa chọn ứng viên | Chưa chạy UI/runtime |
| STUDENT-VOTE-RECOVERY-05 | Người dùng thử gửi lại sau lỗi mạng | Backend vẫn chỉ ghi nhận tối đa một lượt tham gia/phiếu cho mỗi sinh viên và cuộc bầu cử | Có kiểm thử backend chống gửi trùng; cần xác nhận UI |

Không coi việc build frontend thành công là bằng chứng đã kiểm thử tình huống mất kết nối thực tế.


## Checklist — Quyền truy cập và dữ liệu API kết quả bầu cử

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| RESULTS-ACCESS-01 | Admin gọi API kết quả khi cuộc bầu cử CLOSED và Rules Engine đạt | API trả HTTP 200 và số liệu tổng hợp | Chờ CI |
| RESULTS-ACCESS-02 | Student gọi cùng API kết quả | HTTP 403, không trả dữ liệu kết quả | Chờ CI |
| RESULTS-ACCESS-03 | Request không có JWT gọi API kết quả | HTTP 401 | Chờ CI |
| RESULTS-ACCESS-04 | Kiểm tra payload kết quả Admin nhận được | Chỉ có số liệu tổng hợp/ứng viên; không có danh sách người tham gia hoặc mã sinh viên người bỏ phiếu | Chờ CI |
| RESULTS-ACCESS-05 | Cuộc bầu cử CLOSED nhưng Rules Engine không đạt | HTTP 403, kết quả không được trả về | Đã có kiểm thử tích hợp hiện hữu; tiếp tục xác nhận CI |

Không coi API integration test là kiểm thử giao diện hoặc kiểm toán bảo mật độc lập.


## Checklist — HTTP access control cho bản ghi kiểm toán Blockchain

**Trạng thái:** Bổ sung vào audit integration test. Chờ CI chạy trên PostgreSQL và Hardhat; chưa thay thế kiểm thử UI hoặc đánh giá bảo mật độc lập.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| AUDIT-HTTP-01 | Request không JWT gọi API xem audit anchor | HTTP 401 | Chờ CI |
| AUDIT-HTTP-02 | Student gọi API xem audit anchor | HTTP 403 | Chờ CI |
| AUDIT-HTTP-03 | Admin gọi API xem audit anchor đã CONFIRMED | HTTP 200, trạng thái và transaction hash khớp dữ liệu đã đối soát | Chờ CI |
| AUDIT-HTTP-04 | Kiểm tra payload HTTP trả về | Không lộ encryptedVerificationData hoặc salt xác minh | Chờ CI |



## Checklist — HTTP publish commitment qua Blockchain

**Trạng thái:** Đã bổ sung vào audit integration test; chờ CI chạy trên PostgreSQL và Hardhat.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| AUDIT-PUBLISH-HTTP-01 | Request không JWT gọi POST neo kết quả | HTTP 401, không tạo giao dịch | Chờ CI |
| AUDIT-PUBLISH-HTTP-02 | Student gọi POST neo kết quả | HTTP 403, không tạo giao dịch | Chờ CI |
| AUDIT-PUBLISH-HTTP-03 | Admin gọi POST với cuộc bầu cử CLOSED và số liệu nhất quán | HTTP 200; commitment được gửi lên Hardhat và lưu trạng thái CONFIRMED trong PostgreSQL | Chờ CI |
| AUDIT-PUBLISH-HTTP-04 | Gọi POST lần hai sau khi anchor đã CONFIRMED | Trả lại anchor hiện có; không gửi giao dịch hoặc tạo bản ghi trùng | Chờ CI |
| AUDIT-PUBLISH-HTTP-05 | Kiểm tra response POST | Không trả encryptedVerificationData hoặc salt xác minh | Chờ CI |

Kiểm thử này đi qua Express HTTP route và middleware; chưa thay thế kiểm thử UI trên trình duyệt hoặc đánh giá bảo mật độc lập.

## Checklist — Làm mới trạng thái bỏ phiếu và chỉnh sửa hồ sơ

**Trạng thái:** Đã cập nhật giao diện; cần xác nhận trên trình duyệt sau khi triển khai bản mới.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| STUDENT-VOTE-REFRESH-01 | Mở trang Lá phiếu và nhấn “Làm mới trạng thái” | Danh sách cuộc bầu cử và trạng thái đủ điều kiện/đã bỏ phiếu được tải lại từ Backend | Chưa chạy UI |
| STUDENT-VOTE-REFRESH-02 | Nhấn làm mới liên tiếp khi yêu cầu trước chưa hoàn tất | Nút bị khóa trong lúc tải; không tạo nhiều thao tác làm mới đồng thời từ nút | Chưa chạy UI |
| STUDENT-VOTE-REFRESH-03 | Sau khi gửi phiếu hoặc gặp lỗi mạng, làm mới trang Lá phiếu | Trạng thái bỏ phiếu phản ánh dữ liệu Backend; lịch sử tham gia được tải lại | Chưa chạy UI |
| STUDENT-PROFILE-INPUT-01 | Xóa nội dung trường họ tên/email rồi nhập giá trị mới | Trường giữ đúng nội dung đang nhập, không tự khôi phục giá trị cũ giữa chừng | Chưa chạy UI |
| STUDENT-PROFILE-INPUT-02 | Để trống trường bắt buộc rồi lưu | Trình duyệt chặn gửi form; không ghi đè thông tin trên Backend | Chưa chạy UI |

Không đánh dấu các kịch bản UI là đạt chỉ dựa trên build CI.


## Checklist — Xuất báo cáo kết quả bầu cử CSV

**Trạng thái:** Đã triển khai giao diện; chờ CI và kiểm tra thao tác thực tế.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| ADMIN-RESULT-EXPORT-01 | Admin chọn cuộc bầu cử CLOSED và kết quả được tải thành công | Hiển thị nút Xuất kết quả CSV | Chưa chạy UI |
| ADMIN-RESULT-EXPORT-02 | Nhấn Xuất kết quả CSV | Tải file ket-qua-bau-cu.csv, mở được bằng Excel/LibreOffice và hiển thị đúng tiếng Việt; file bắt đầu bằng BOM UTF-8 và dùng CRLF | Chưa chạy UI |
| ADMIN-RESULT-EXPORT-03 | Kiểm tra nội dung file | Có số liệu tổng hợp và số phiếu/tỷ lệ từng ứng viên; không có mã sinh viên hoặc danh sách người bỏ phiếu | Chưa chạy UI |
| ADMIN-RESULT-EXPORT-04 | Cuộc bầu cử không có ứng viên | File vẫn xuất được phần thông tin cuộc bầu cử và số liệu tổng hợp | Chưa chạy UI |



## Checklist — Cấu hình API màn hình quản lý lớp

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CLASS-API-CONFIG-01 | Chạy frontend với VITE_API_URL trỏ tới API khác localhost | Quản lý lớp, Rules và Audit Blockchain đều gọi đúng host cấu hình cho các thao tác API | Chưa chạy UI |
| CLASS-API-CONFIG-02 | Mở form thêm lớp và form sửa lớp | Nút lần lượt hiển thị Thêm lớp và Lưu thay đổi | Chưa chạy UI |

| CLASS-API-CONFIG-03 | Tìm kiếm toàn bộ frontend/src/components về URL localhost | Không còn component nào tự hardcode API host; các module dùng cấu hình chung | Đã rà soát mã nguồn |


## Checklist — Tránh hiển thị nhầm dữ liệu kiểm toán

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| AUDIT-UI-RACE-01 | Chuyển nhanh từ cuộc bầu cử A sang B khi yêu cầu tải A chưa hoàn tất | Không hiển thị commitment/trạng thái của A trong màn hình B | Chưa chạy UI |
| AUDIT-UI-RACE-02 | Chuyển sang cuộc bầu cử chưa có bản ghi kiểm toán | Xóa dữ liệu cũ và hiển thị trạng thái chưa có commitment | Chưa chạy UI |
| AUDIT-UI-RACE-03 | Làm mới liên tiếp trạng thái kiểm toán | Chỉ phản hồi mới nhất cập nhật dữ liệu và trạng thái loading | Chưa chạy UI |


## Checklist — Snapshot số cử tri đủ điều kiện

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| VOTE-DENOMINATOR-01 | Mở cuộc bầu cử có 2 cử tri đủ điều kiện | Lưu snapshot bằng 2 tại thời điểm mở | Chờ CI |
| VOTE-DENOMINATOR-02 | Có 1 lượt bỏ phiếu, đóng cuộc bầu cử rồi xóa tài khoản cử tri còn lại | Eligibility hiện tại còn 1 nhưng mẫu số kết quả vẫn là 2 | Chờ CI |
| VOTE-DENOMINATOR-03 | Kiểm tra kết quả sau khi xóa tài khoản | Tổng phiếu 1, cử tri đủ điều kiện 2, tỷ lệ tham gia 50% | Chờ CI |
| VOTE-DENOMINATOR-04 | Neo kết quả Blockchain sau thay đổi tài khoản | Snapshot commitment sử dụng cùng mẫu số đã chốt như API kết quả | Chờ CI |
| VOTE-DENOMINATOR-05 | Đọc cuộc bầu cử cũ chưa có snapshot | Dùng số Eligibility hiện tại theo cơ chế tương thích, không tự tạo dữ liệu lịch sử | Chờ CI |



## Checklist — Khóa gửi phiếu và giữ đúng cuộc bầu cử đang xử lý

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| STUDENT-VOTE-LOCK-01 | Nhấn nút gửi phiếu liên tiếp rất nhanh | Frontend chỉ phát một yêu cầu POST trong cùng một lần thao tác | Chờ CI / UI |
| STUDENT-VOTE-LOCK-02 | Đổi cuộc bầu cử đang chọn trong lúc POST đang chờ | Request và bước đối chiếu vẫn gắn với electionId đã xác nhận ban đầu | Chờ CI / UI |
| STUDENT-VOTE-LOCK-03 | POST lỗi và API lịch sử cũng lỗi, sau đó thử lại khi đã tải lại trạng thái | Khóa gửi được giải phóng; không tự gửi lại phiếu khi chưa xác minh | Chờ CI / UI |



## Checklist — Không xóa nhầm lựa chọn ở cuộc bầu cử khác khi request đang chạy

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| STUDENT-VOTE-CONTEXT-01 | Gửi phiếu cho A, trong lúc request chờ chuyển sang B và chọn ứng viên B; sau đó A trả thành công | Biên nhận ghi nhận A; lựa chọn ứng viên B vẫn được giữ nguyên | Chưa chạy UI |
| STUDENT-VOTE-CONTEXT-02 | Gửi phiếu cho A, chuyển sang B; POST A lỗi nhưng API lịch sử xác nhận A đã ghi nhận | Biên nhận hiển thị cho A; lựa chọn ứng viên B không bị xóa | Chưa chạy UI |


## Checklist — Nghiệm thu thủ công trên trình duyệt Admin và Student

**Phạm vi checklist:** Đây là các ca nghiệm thu thủ công, không phải danh sách toàn bộ kiểm thử tự động. Repository đã có Playwright smoke tests và Browser E2E thật; kết quả tự động được ghi riêng ở các mục bên dưới. Các ca thủ công vẫn giữ trạng thái chưa chạy cho đến khi có người thao tác trên trình duyệt và lưu bằng chứng.

### Admin

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| E2E-ADMIN-01 | Đăng nhập bằng tài khoản Admin hợp lệ | Vào giao diện quản trị; menu Admin hiển thị đúng | Chưa chạy UI |
| E2E-ADMIN-02 | Tải lại trang sau đăng nhập | Phiên hợp lệ được khôi phục; không tự chuyển về trang đăng nhập | Chưa chạy UI |
| E2E-ADMIN-03 | Chuyển lần lượt Tổng quan, Cuộc bầu cử, Ứng viên, Sinh viên, Lớp học, Báo cáo, Quản lý Rules | Đúng nội dung từng mục; không trắng trang hoặc lỗi console | Chưa chạy UI |
| E2E-ADMIN-04 | Tạo cuộc bầu cử với dữ liệu hợp lệ và dữ liệu thiếu/sai | Dữ liệu hợp lệ được tạo; dữ liệu sai có thông báo và không tạo bản ghi | Chưa chạy UI |
| E2E-ADMIN-05 | Quản lý ứng viên và danh sách cử tri đủ điều kiện khi cuộc bầu cử còn DRAFT/SCHEDULED | Thêm/sửa/xóa theo quyền; dữ liệu được tải lại chính xác | Chưa chạy UI |
| E2E-ADMIN-06 | Mở/đóng cuộc bầu cử và thử sửa/xóa sau khi khóa | Trạng thái hiển thị đúng; thao tác không hợp lệ bị khóa hoặc báo lỗi rõ ràng | Chưa chạy UI |
| E2E-ADMIN-07 | Chọn cuộc bầu cử CLOSED trong Báo cáo | Số liệu tổng hợp và Audit panel khớp API; không hiển thị dữ liệu của cuộc bầu cử trước khi đổi lựa chọn | Chưa chạy UI |
| E2E-ADMIN-08 | Xuất kết quả CSV | File tải được, tiếng Việt không lỗi, có số liệu ứng viên và không chứa danh tính cử tri | Chưa chạy UI |
| E2E-ADMIN-09 | Backend trả lỗi hoặc mất kết nối khi tải danh sách | Hiển thị lỗi phù hợp; không giữ dữ liệu cũ gây hiểu nhầm | Chưa chạy UI |
| E2E-ADMIN-10 | Đăng xuất rồi nhấn Back/reload | Token bị xóa; trang quản trị không còn truy cập được | Chưa chạy UI |

### Student

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| E2E-STUDENT-01 | Đăng nhập bằng tài khoản Student hợp lệ | Chỉ hiển thị menu dành cho Student; không có menu quản trị | Chưa chạy UI |
| E2E-STUDENT-02 | Tải lại trang sau đăng nhập | Khôi phục đúng phiên và mục đang mở nếu token còn hợp lệ | Đạt CI #555 |
| E2E-STUDENT-03 | Mở Cuộc bầu cử và Lá phiếu | Hiển thị đúng cuộc bầu cử, quyền tham gia và trạng thái đã bỏ phiếu | Chưa chạy UI |
| E2E-STUDENT-04 | Chọn ứng viên và xác nhận bỏ phiếu | Chỉ gửi một yêu cầu; hiển thị biên nhận sau khi Backend xác nhận | Chưa chạy UI |
| E2E-STUDENT-05 | Làm mới trang sau khi bỏ phiếu | Trạng thái đã bỏ phiếu và lịch sử được khôi phục từ Backend | Chưa chạy UI |
| E2E-STUDENT-06 | Giả lập lỗi mạng trong lúc gửi phiếu | Đối chiếu lịch sử; không tự gửi lại phiếu và không báo thành công nếu chưa có biên nhận | Chưa chạy UI |
| E2E-STUDENT-07 | Chuyển A sang B trong lúc request bỏ phiếu A đang chờ | Request A không làm mất lựa chọn đang thao tác ở B | Chưa chạy UI |
| E2E-STUDENT-08 | Mở Lịch sử bỏ phiếu và Hồ sơ cá nhân | Lịch sử chỉ thể hiện thông tin biên nhận; hồ sơ hiển thị đúng dữ liệu tài khoản | Chưa chạy UI |
| E2E-STUDENT-09 | Cập nhật hồ sơ và đổi mật khẩu với dữ liệu hợp lệ/không hợp lệ | Thông báo đúng; dữ liệu hợp lệ được lưu, dữ liệu sai bị từ chối | Chưa chạy UI |
| E2E-STUDENT-10 | Đăng xuất rồi nhấn Back/reload | Token bị xóa; không truy cập lại nội dung cần xác thực | Chưa chạy UI |

### Điều kiện xác nhận hoàn thành

- Chạy trên trình duyệt thật hoặc browser automation với Backend và PostgreSQL kiểm thử riêng; không dùng dữ liệu bầu cử thật.
- Lưu bằng chứng cho mỗi ca: kết quả, ảnh chụp hoặc trace, lỗi console/network nếu có.
- Với luồng bỏ phiếu, xác minh số bản ghi trong DB và biên nhận; không chỉ dựa vào thông báo trên UI.
- Với CSV, mở file bằng Excel hoặc LibreOffice và kiểm tra nội dung tiếng Việt.
- Chỉ cập nhật trạng thái từng ca sau khi thực thi; các ca chưa chạy phải giữ nguyên trạng thái.


## Browser smoke tests — Playwright Chromium, Firefox và WebKit

Workflow: `.github/workflows/build.yml`, job `browser-e2e`. Test file: `frontend/tests/e2e-smoke.mjs`. CI chọn engine qua `PLAYWRIGHT_BROWSER` và chạy smoke test trên Chromium, Firefox, WebKit; luồng bỏ phiếu thật với PostgreSQL vẫn chạy trên Chromium.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| BROWSER-ADMIN-01 | Đăng nhập giả lập vai trò Admin và mở lần lượt các menu quản trị | Không lỗi điều hướng; menu Admin hiển thị | Đạt CI commit `0dfe90e` (7/7 job) |
| BROWSER-STUDENT-01 | Đăng nhập giả lập vai trò Student và mở các menu Student | Không lỗi điều hướng; menu Student hiển thị | Đạt CI commit `0dfe90e` (7/7 job) |

**Giới hạn:** API được mock để kiểm tra giao diện và điều hướng. Các test này không xác minh JWT thật, quyền Backend, dữ liệu PostgreSQL, tạo cuộc bầu cử hoặc giao dịch bỏ phiếu. Các kịch bản nghiệp vụ đó vẫn cần integration/E2E riêng.


## Browser E2E — luồng Admin tạo bầu cử và Student bỏ phiếu thật trên PostgreSQL

- Workflow: `.github/workflows/build.yml`, job `browser-e2e`; test: `frontend/tests/e2e-voting-real.mjs`.
- Fixture có ba tài khoản riêng: Admin, Student cử tri và Student ứng viên.
- Test đăng nhập Admin, tạo cuộc bầu cử qua UI, chọn ứng viên/cử tri, mở cuộc bầu cử và kiểm tra snapshot; sau đó đăng nhập Student và bỏ phiếu đúng cuộc bầu cử vừa được Admin tạo (đối chiếu election ID).
- Lần chạy đầu: đăng nhập Student, gửi phiếu, đọc biên nhận và kiểm tra API lịch sử/đồng gửi lần hai đã đi qua; bước mở menu Lịch sử bị modal biên nhận chặn thao tác.
- Đã sửa test để nhấn **Hoàn tất**, xác nhận dialog đóng rồi mới mở Lịch sử; không bỏ qua modal và không dùng force-click.
- Đã xác minh trên CI #546: PASS toàn bộ luồng Admin tạo/mở cuộc bầu cử và Student bỏ phiếu trong chính cuộc bầu cử đó bằng JWT thật và PostgreSQL; nhận biên nhận, tải lịch sử và kiểm tra API không tiết lộ candidateId.
- Gửi phiếu lần hai cho cùng cuộc bầu cử bị Backend từ chối với HTTP 409; test xác nhận không tạo lượt tham gia thứ hai.
- Sau khi đóng hộp thoại biên nhận bằng nút **Hoàn tất**, trang Lịch sử mở được và hiển thị đúng mã biên nhận.
- **Trạng thái:** Đạt Browser E2E trên CI commit `0dfe90e` (job `browser-e2e` thành công; toàn workflow 7/7 job).


## Browser E2E — Admin tạo cuộc bầu cử qua giao diện

- Mở rộng `frontend/tests/e2e-voting-real.mjs` để đăng nhập Admin bằng JWT thật, chờ danh sách sinh viên tải từ Backend, mở biểu mẫu tạo cuộc bầu cử.
- Điền tên, mô tả, thời gian; chọn một sinh viên làm ứng viên và đồng thời thêm sinh viên vào danh sách cử tri đủ điều kiện.
- Xác minh Backend trả HTTP 201; dữ liệu trả về có trạng thái DRAFT, đúng ứng viên và đúng số cử tri. Tiếp đó Admin đổi trạng thái sang OPEN trực tiếp trên danh sách cuộc bầu cử bằng giao diện; Browser E2E chờ PATCH thật, kiểm tra HTTP 200, trạng thái hiển thị OPEN và snapshot số cử tri đủ điều kiện đã được khóa.
- Fixture xóa cuộc bầu cử kiểm thử cũ trước khi tạo lại để test có thể chạy lặp.
- Đã xác minh trên CI #539: đăng nhập Admin bằng JWT thật; tạo cuộc bầu cử qua UI (HTTP 201); lưu đúng ứng viên và cử tri; mở cuộc bầu cử; API trả trạng thái OPEN cùng snapshot cử tri đã khóa.
- Bổ sung kiểm thử thao tác mở cuộc bầu cử qua chính dropdown **Trạng thái** trên giao diện Admin, không gọi request trực tiếp từ test để thay thao tác người dùng; xác nhận phản hồi PATCH và giá trị OPEN hiển thị sau cập nhật. Chờ CI commit mới.
- **Trạng thái:** Đạt CI #539.


## Browser E2E — Admin đóng cuộc bầu cử và xem kết quả

- Sau khi Student hoàn tất bỏ phiếu, Admin dùng giao diện mục **Cuộc bầu cử** để chuyển trạng thái từ OPEN sang CLOSED.
- Kiểm tra trạng thái đã cập nhật trên danh sách; dropdown trạng thái bị vô hiệu hóa khi cuộc bầu cử CLOSED, không thể mở lại từ giao diện.
- Admin mở mục **Báo cáo**, chọn cuộc bầu cử vừa đóng và kiểm tra kết quả theo ứng viên.
- Xác minh API kết quả trả HTTP 200 và số liệu khớp PostgreSQL: 1 cử tri đủ điều kiện, 1 lượt tham gia, 1 lá phiếu, ứng viên có 1 phiếu (100%).
- CI #549: PASS. Bài test cũng kiểm tra đầy đủ luồng Admin tạo/mở cuộc bầu cử và Student bỏ phiếu trước khi đóng.
- Bổ sung assertion Browser E2E xác nhận dropdown trạng thái bị disabled sau khi CLOSED; chờ CI commit mới.
- **Giới hạn:** test chưa thực hiện publish commitment, xác minh on-chain hoặc reconcile qua chính giao diện Browser E2E; các phần này hiện được kiểm thử trong Audit Integration riêng.


## Browser E2E — publish và xác minh commitment Blockchain

- Job Browser E2E khởi chạy Hardhat JSON-RPC node riêng, deploy `ElectionAuditRegistry`, cấp khóa publisher/encryption tạm thời cho Backend CI.
- Sau khi Admin đóng cuộc bầu cử và xem kết quả, mở panel **Kiểm toán Blockchain**, xác nhận hộp thoại và tạo commitment.
- Kiểm tra API audit anchor trả HTTP 200, trạng thái `CONFIRMED`, có transaction hash và không chứa `encryptedVerificationData`.
- Nhấn **Xác minh commitment** trên giao diện; API trả `verified=true`, `offChainValid=true`, `onChainMatches=true`; giao diện hiển thị thông báo xác minh thành công.
- CI #552: PASS cả 5 job, gồm Browser E2E chạy trên PostgreSQL và Hardhat tạm thời.
- **Giới hạn:** Hardhat local-chain chỉ chứng minh luồng tích hợp trong môi trường CI; chưa chứng minh khả năng vận hành trên testnet/mainnet, chống reorg thực tế, bảo mật khóa production hoặc tính chính xác/ẩn danh tuyệt đối của toàn bộ quy trình bầu cử.


## Browser E2E — Student reload giữ nguyên trang đang mở

- Sau khi Student gửi phiếu và mở **Lịch sử bỏ phiếu**, test xác nhận mã biên nhận hiển thị.
- Reload tab trình duyệt; kiểm tra ứng dụng vẫn ở mục **Lịch sử bỏ phiếu**, không chuyển về **Tổng quan**.
- Kiểm tra mã biên nhận được tải lại từ API lịch sử sau khi khôi phục phiên đăng nhập.
- CI #555: PASS trên Chromium với JWT thật và PostgreSQL.



## Kiểm thử tích hợp — Bulk import trên PostgreSQL thật

**Trạng thái:** Đã bổ sung vào `backend/tests/postgres.integration.test.ts`; chờ CI chạy trên PostgreSQL 16.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-BULK-API-01 | Nhập sinh viên gồm một dòng hợp lệ, mã trùng không phân biệt hoa/thường và mã lớp không tồn tại | Chỉ tạo dòng hợp lệ; báo lỗi đúng dòng; mật khẩu được băm bằng bcrypt | Chờ CI |
| CSV-BULK-API-02 | Nhập cuộc bầu cử gồm một dòng hợp lệ và một dòng có thời gian kết thúc trước bắt đầu | Chỉ tạo cuộc bầu cử hợp lệ; trả summary và số dòng lỗi chính xác | Chờ CI |
| CSV-BULK-API-03 | Nhập ứng viên với mã trùng khác kiểu chữ | Chỉ tạo mã duy nhất; báo lỗi đúng dòng bị trùng | Chờ CI |

Các test gọi Express HTTP API với JWT Admin và xác minh dữ liệu trực tiếp trong PostgreSQL. Đây là kiểm thử endpoint nhận dữ liệu sau khi frontend phân tích CSV/XLSX; chưa thay thế kiểm thử trình duyệt cho bộ phân tích file, encoding và tải file mẫu.


### Bổ sung bảo mật bulk import

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-BULK-SEC-01 | Gọi API nhập sinh viên không có JWT | HTTP 401; không tạo dữ liệu | Chờ CI |
| CSV-BULK-SEC-02 | Tài khoản STUDENT gọi API nhập sinh viên | HTTP 403; không tạo dữ liệu | Chờ CI |
| CSV-BULK-SEC-03 | Admin gửi danh sách rỗng | HTTP 400; không tạo dữ liệu | Chờ CI |



### Giao diện hướng dẫn nhập file

- Hướng dẫn nhập Excel/CSV hiển thị một dòng: thứ tự cột, giới hạn số dòng và định dạng tệp hỗ trợ.
- Giữ chức năng tải file mẫu, xem trước dữ liệu và thông báo lỗi theo từng dòng.


## Checklist — Nhập Rules CSV qua trình duyệt (2026-12-22)

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| RULE-CSV-E2E-01 | Admin mở Quản lý Rules, chọn Tạo luật mới và tải CSV UTF-8 có BOM | Frontend đọc đúng tiêu đề tiếng Việt và xem trước 1 quy tắc | Đã thêm Browser E2E, chờ CI |
| RULE-CSV-E2E-02 | Admin xác nhận nhập quy tắc từ CSV | API thật trả tổng 1, nhập 1, lỗi 0; quy tắc xuất hiện trong catalog PostgreSQL | Đã thêm Browser E2E, chờ CI |
| RULE-CSV-E2E-03 | Dọn dữ liệu kiểm thử sau khi xác minh | Quy tắc E2E được xóa mềm qua API Admin; không để lại luật hoạt động trong database CI | Đã thêm Browser E2E, chờ CI |



## Checklist — Nhập CSV sinh viên, cuộc bầu cử và ứng viên qua trình duyệt (2026-12-22)

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| CSV-BULK-UI-01 | Admin nhập CSV UTF-8 có BOM trong trang Sinh viên | Frontend đọc tiêu đề tiếng Việt, xem trước, gọi API thật; sinh viên được lưu và dọn sau kiểm thử | Đã thêm Browser E2E, chờ CI |
| CSV-BULK-UI-02 | Admin nhập CSV trong trang Cuộc bầu cử | Cuộc bầu cử DRAFT được tạo qua API thật và xác minh trong PostgreSQL | Đã thêm Browser E2E, chờ CI |
| CSV-BULK-UI-03 | Admin chọn cuộc bầu cử DRAFT và nhập CSV ứng viên | Ứng viên được gắn đúng cuộc bầu cử, xác minh trong PostgreSQL; cuộc bầu cử tạm được dọn sau kiểm thử | Đã thêm Browser E2E, chờ CI |

Các ca này kiểm tra luồng giao diện đọc CSV, xem trước, xác nhận nhập, phản hồi thành công và dữ liệu lưu thực tế; không chỉ gọi API trực tiếp.


## Kiểm thử giới hạn an toàn cho Rules Engine

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| RULE-LIMIT-01 | Đánh giá cây nhóm lồng sâu hơn 8 cấp | Từ chối theo cơ chế fail-closed, không tiếp tục đệ quy vô hạn | CI PASS 5/5 (run #575) |
| RULE-LIMIT-02 | Đánh giá nhóm có hơn 50 mục trực tiếp | Từ chối theo cơ chế fail-closed | CI PASS 5/5 (run #575) |
| RULE-LIMIT-03 | Tải cây nhóm đã lưu có độ sâu vượt 8 cấp | Backend từ chối tải cấu trúc vượt giới hạn | CI PASS 5/5 (run #575) |
| RULE-LIMIT-04 | Tải nhóm đã lưu có hơn 50 mục trực tiếp | Backend từ chối tải cấu trúc vượt giới hạn | CI PASS 5/5 (run #575) |

Giới hạn triển khai: tối đa 8 cấp lồng nhau, 50 mục trực tiếp trong một nhóm và 200 nhóm trong một cây được tải. Unit tests cũng kiểm tra snapshot sai cấu trúc và cây tải vượt 200 nhóm. Khi vượt giới hạn, thao tác đánh giá phải fail-closed; loader từ chối cấu trúc lưu vượt giới hạn để tránh đệ quy/truy vấn không kiểm soát.


| RULE-LIMIT-05 | Đánh giá snapshot có trường items sai kiểu | Fail-closed, không phát sinh lỗi runtime | CI PASS 5/5 (run #575) |
| RULE-LIMIT-06 | Tải cây có hơn 200 nhóm | Backend từ chối trước khi tải toàn bộ cấu trúc | CI PASS 5/5 (run #575) |

| RULE-LIMIT-07 | Admin lưu nhóm tạo cây lồng sâu hơn 8 cấp | API trả 400, không ghi cấu trúc vượt giới hạn | CI PASS 5/5 (run #575) |
| RULE-LIMIT-08 | Admin lưu nhóm tạo cây có hơn 200 nhóm | API trả 400, không ghi cấu trúc vượt giới hạn | CI PASS 5/5 (run #575) |
| RULE-LIMIT-09 | Admin lưu nhóm tạo vòng lặp qua liên kết nhóm con có sẵn | API trả 400, không ghi cấu trúc vòng lặp | CI PASS 5/5 (run #575) |


### RULE-NOT-01 — NOT với context bị thiếu
- Tạo nhóm NOT chứa luật con tham chiếu trường context không có.
- Kỳ vọng: nhóm NOT không đạt; không được đảo lỗi thiếu dữ liệu thành kết quả đạt. **CI PASS 5/5 (run #584).**

### RULE-NOT-02 — NOT với nhóm con không hợp lệ
- Tạo nhóm NOT chứa nhóm AND rỗng hoặc cấu trúc con sai.
- Kỳ vọng: nhóm NOT không đạt. **CI PASS 5/5 (run #584).**

### RULE-NOT-03 — NOT với điều kiện hợp lệ nhưng không thỏa mãn
- Tạo nhóm NOT chứa luật có điều kiện số hợp lệ; cung cấp context đầy đủ nhưng điều kiện sai.
- Kỳ vọng: nhóm NOT đạt theo đúng phép phủ định logic. **CI PASS 5/5 (run #584).**


### RULE-TREE-01 — Dữ liệu nhóm luật đã lưu không liên kết đúng một đối tượng
- Tạo fixture có một mục đồng thời có `ruleId` và `childGroupId`.
- Kỳ vọng: bộ tải cây luật từ chối cấu trúc, không âm thầm ưu tiên một trong hai liên kết. **CI PASS 5/5 (run #584).**

### RULE-TREE-02 — Luật con khác giai đoạn với nhóm cha
- Tạo nhóm ở giai đoạn `BEFORE_ELECTION_OPEN` nhưng gắn luật `BEFORE_RESULT_PUBLICATION`.
- Kỳ vọng: bộ tải cây luật từ chối cấu trúc không đồng nhất giai đoạn. **CI PASS 5/5 (run #584).**

### RULE-TREE-03 — Nhóm NOT có nhiều hơn một toán hạng
- Tạo nhóm NOT đã lưu với hai mục con.
- Kỳ vọng: bộ tải từ chối cấu trúc; NOT chỉ được có đúng một toán hạng. **CI PASS 5/5 (run #584).**



### RULE-TREE-04 — Bộ đánh giá gặp toán hạng có cả luật và nhóm con
- Truyền cây nhóm AND có một mục đồng thời chứa `rule` và `childGroup`.
- Kỳ vọng: bộ đánh giá từ chối toán hạng mơ hồ, không tự chọn một nhánh.

### RULE-TREE-05 — NOT gặp toán hạng có cả luật và nhóm con
- Truyền cây nhóm NOT có một mục đồng thời chứa `rule` và `childGroup`.
- Kỳ vọng: NOT fail-closed, không phủ định kết quả của một toán hạng mơ hồ.



### RULE-OPERAND-01 — IN/NOT_IN có phần tử không hữu hạn
- Tạo snapshot kiểm thử có toán hạng `Infinity` trong danh sách IN.
- Kỳ vọng: evaluator từ chối điều kiện số không hữu hạn, không cho phép dữ liệu snapshot lỗi làm luật đạt.

### RULE-OPERAND-02 — EQUALS có kiểu dữ liệu sai
- Tạo snapshot kiểm thử có giá trị chuỗi cho trường số.
- Kỳ vọng: evaluator từ chối so sánh sai kiểu dữ liệu.

- API tạo luật cũng chỉ chấp nhận số hữu hạn; thao tác duyệt liên kết nhóm để phát hiện vòng lặp bị giới hạn độ sâu 8 và tối đa 200 nhóm.
- **Trạng thái:** CI #592 PASS 5/5 xác nhận test operand số và giới hạn duyệt cây.


### AUTH-JWT-01 — Token ký hợp lệ nhưng thiếu exp
- Kỳ vọng: HTTP 401; không gọi next.

### AUTH-JWT-02 — Token có role không thuộc ADMIN/STUDENT
- Kỳ vọng: HTTP 401; không gán danh tính không hợp lệ vào request.

### AUTH-JWT-03 — Token thiếu subject
- Kỳ vọng: HTTP 401.

### AUTH-JWT-04 — Token có studentCode rỗng
- Kỳ vọng: HTTP 401.

- Middleware chỉ cho phép JWT HS256 và kiểm tra đầy đủ subject, studentCode, role, expiration trước khi gắn req.user.
- **Trạng thái:** CI #594 PASS 5/5 cho unit test JWT và #595 PASS 5/5 cho HTTP integration.


### AUTH-JWT-01..04 — Claim JWT sai dù chữ ký hợp lệ
- Token thiếu `exp`, role không hỗ trợ, thiếu subject hoặc studentCode rỗng.
- Kỳ vọng: middleware trả HTTP 401, không gắn danh tính vào request. **CI #594 PASS 5/5.**

### AUTH-HTTP-01..02 — Xác thực claim ở cấp HTTP
- Gửi token được ký đúng secret nhưng thiếu `exp`, role sai hoặc thiếu subject đến API bảo vệ.
- Kỳ vọng: HTTP 401. **CI #595 PASS 5/5.**

### BACKUP-ATOMIC-01 — Promote file backup hoàn chỉnh
- Tạo file tạm khác rỗng, gọi `finalizeBackupFile`.
- Kỳ vọng: file được đổi tên sang .dump và giữ nguyên kích thước/nội dung.

### BACKUP-ATOMIC-02 — Không promote file backup rỗng
- Tạo file .partial rỗng.
- Kỳ vọng: hàm từ chối, không tạo file .dump.

### AUDIT-REORG-INTEGRATION-01 — Reorg local chain xuyên Backend/RPC/PostgreSQL
- Snapshot Hardhat, publish commitment, xác nhận anchor CONFIRMED trong PostgreSQL, revert chain về snapshot trước transaction.
- Chạy worker đối soát.
- Kỳ vọng: receipt biến mất, anchor chuyển về PENDING và xóa block metadata cũ. **CI #601 audit-integration PASS.**

### AUTOMATION-DAILY-01 — Chạy tác vụ bảo trì theo thứ tự
- Chạy `npm run maintenance:daily` trong CI có PostgreSQL, pg_dump/pg_restore và request log mẫu.
- Kỳ vọng: backup thành công trước, request report được tạo sau; kiểm tra cả hai file đầu ra. **CI #603 PASS 5/5.**


### UI-RESPONSIVE-01 — Admin/Student trên điện thoại 390px
- Đăng nhập bằng mock API; mở từng mục menu theo vai trò.
- Kỳ vọng: không có horizontal overflow ở document/body; chuyển chế độ tối và English không làm tràn layout.

### UI-RESPONSIVE-02 — Admin/Student trên tablet 768px
- Lặp lại điều hướng và kiểm tra chiều rộng document/body.
- Kỳ vọng: Sidebar chuyển thành thanh điều hướng phía trên nội dung, không còn chiếm cột cố định.

### UI-RESPONSIVE-03 — Admin/Student trên desktop 1280px
- Xác nhận layout desktop và các menu hiện đủ.
- Kỳ vọng: điều hướng và dark mode hoạt động; không còn nút chuyển ngôn ngữ, không tràn ngang.

**Trạng thái:** CI #611 PASS 5/5; Browser E2E xác nhận responsive matrix 390/768/1280px cho ADMIN/STUDENT, dark mode và giao diện tiếng Việt, không tràn ngang.


### SECURITY-HEADERS-01 — API response headers
- Gửi request qua Express app và kiểm tra các header: nosniff, frame deny, referrer policy, permissions policy, cross-domain policy và CSP.
- Kỳ vọng: tất cả header có giá trị đúng; middleware gọi next và không làm thay đổi payload/luồng API.
- **Trạng thái:** unit test mới được thêm; chờ CI.


### API-BODY-01 — JSON request vượt giới hạn
- Gửi JSON body lớn hơn giới hạn 1 MB.
- Kỳ vọng: HTTP 413 với thông báo chung; không trả stack trace hoặc nội dung request.

### API-BODY-02 — JSON sai cú pháp
- Gửi body có Content-Type application/json nhưng cú pháp JSON không hợp lệ.
- Kỳ vọng: HTTP 400, không trả parser internals.

### API-BODY-03 — Encoding/charset không hỗ trợ
- Mô phỏng body-parser error loại encoding/charset unsupported.
- Kỳ vọng: HTTP 415 với thông báo an toàn.
- **Trạng thái:** unit tests đã thêm; chờ CI.


### CONFIG-ENV-01 — PORT và CORS origin
- Từ chối port ngoài 1–65535, CORS wildcard, URL có path và protocol không phải HTTP(S).
- Production từ chối origin HTTP, chấp nhận HTTPS origin chính xác.

### CONFIG-ENV-02 — Nhóm cấu hình Audit Reader/Publisher
- Từ chối cấu hình Reader thiếu RPC/chain/address/code hash.
- Từ chối AES key khi Reader chưa đủ cấu hình.
- Từ chối Publisher private key khi thiếu Reader hoặc AES key.
- Chấp nhận cấu hình đầy đủ; **CI #623 PASS 5/5**.

### SECURITY-LOG-01 — Không ghi body lỗi vào log
- Gửi lỗi JSON parser có body chứa chuỗi bí mật giả lập.
- Kỳ vọng: response 400, nội dung body không xuất hiện trong log.
- **CI #623 PASS 5/5**.


## Checklist — HTTP cache protection for API responses

**Trạng thái:** Đã bổ sung middleware và kiểm thử tự động; chờ CI xác nhận trên commit mới nhất.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| HTTP-CACHE-01 | Gọi API health | Response có `Cache-Control: no-store, max-age=0`, `Pragma: no-cache` và `Expires: 0` | Có HTTP test |
| HTTP-CACHE-02 | Student gọi API quản trị và bị từ chối | Response 403 vẫn có `Cache-Control: no-store`; response lỗi không bị cache | Có HTTP test |
| HTTP-CACHE-03 | Kiểm tra middleware security headers | Cả ba header cache được thiết lập cùng các HTTP security headers hiện có | Có unit test |

**Lý do:** API trả dữ liệu hồ sơ, lịch sử tham gia và thông tin quản trị. Chỉ dẫn no-store giảm nguy cơ browser hoặc shared cache lưu lại response chứa dữ liệu riêng tư. Cấu hình này không thay thế TLS, phân quyền hoặc chính sách lưu trữ ở tầng proxy/CDN.


## Checklist — Login rate limiting

**Trạng thái:** Đã bổ sung middleware giới hạn request theo IP và unit tests; chờ CI xác nhận trên commit mới nhất.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| AUTH-RATE-01 | Gửi không quá 10 request đăng nhập từ một IP trong cửa sổ 15 phút | Request được chuyển tiếp đến route đăng nhập | Có unit test |
| AUTH-RATE-02 | Gửi request thứ 11 từ cùng IP trong cửa sổ | HTTP 429, có `Retry-After`, không chạy handler đăng nhập | Có unit test |
| AUTH-RATE-03 | Hai IP khác nhau gửi request | Bộ đếm được tách riêng theo IP | Có unit test |
| AUTH-RATE-04 | Hết cửa sổ giới hạn | Bộ đếm IP được đặt lại | Có unit test |
| AUTH-RATE-05 | Cấu hình cửa sổ hoặc số request không hợp lệ | Khởi tạo limiter bị từ chối | Có unit test |

| AUTH-RATE-06 | Làm đầy số client đang được theo dõi rồi gửi request từ IP mới | HTTP 503 + Retry-After; không xóa bộ đếm đang hoạt động của IP cũ | Có unit test |
| AUTH-RATE-07 | Cùng một mã sinh viên gửi đăng nhập từ nhiều IP | Sau 30 request/15 phút, trả HTTP 429; mã sinh viên khác có bộ đếm độc lập | Có unit test |

**Giới hạn triển khai:** Bộ đếm hiện lưu trong bộ nhớ của từng tiến trình. Khi đầy giới hạn số client đang theo dõi, IP mới nhận HTTP 503 + Retry-After thay vì xóa bộ đếm đang hoạt động của IP khác. Khi chạy nhiều Backend replicas hoặc sau khi restart, bộ đếm không được chia sẻ. Production nhiều replicas cần Redis/API gateway limiter dùng chung; không bật `trust proxy` tùy tiện vì có thể cho phép giả mạo IP.


## Checklist — Backup integrity

| BACKUP-CHECKSUM-01 | Tạo backup mới | Sinh file `.dump` và sidecar `.dump.sha256` có SHA-256 64 ký tự | Có unit test |
| BACKUP-CHECKSUM-02 | Thay đổi nội dung file dump sau khi tạo checksum | Restore bị từ chối trước khi gọi `pg_restore` | Có unit test |
| BACKUP-CHECKSUM-03 | Thiếu hoặc sai định dạng sidecar checksum | Restore bị từ chối | Có unit test |
| BACKUP-CHECKSUM-04 | Xóa backup quá hạn | Xóa cả `.dump` và sidecar tương ứng | Có unit test |
| BACKUP-CHECKSUM-05 | CI thử restore một bản dump đã bị sửa rồi restore bản gốc | Bản bị sửa bị từ chối trước `pg_restore`; bản gốc restore được vào DB tạm | CI Backend |


## Cấu hình reverse proxy và giới hạn đăng nhập

- Backend mặc định đặt `TRUST_PROXY_HOPS=0`, tức không tin các header chuyển tiếp IP do proxy gửi.
- Nếu Backend chỉ nhận lưu lượng từ đúng một reverse proxy do bạn kiểm soát (ví dụ Nginx), có thể đặt `TRUST_PROXY_HOPS=1` để Express xác định IP client cho giới hạn đăng nhập theo IP.
- Nếu có nhiều lớp proxy, chỉ khai báo đúng số lớp thực tế và bảo đảm Backend không thể bị truy cập trực tiếp từ Internet hoặc từ mạng không tin cậy. Không đặt `1` theo thói quen: cấu hình sai có thể cho phép giả mạo IP qua `X-Forwarded-For` hoặc làm giới hạn đăng nhập áp dụng nhầm cho toàn bộ người dùng.
- `TRUST_PROXY_HOPS` chấp nhận số nguyên từ 0 đến 10; mặc định là 0. Kiểm thử cấu hình từ chối giá trị âm, vượt 10 hoặc không phải số.


## Browser E2E — cập nhật hồ sơ sinh viên

**Bằng chứng tự động:** CI run #51219555489 chạy Chromium với Backend và PostgreSQL thật, bao gồm các bước:

1. Student mở mục Hồ sơ cá nhân và thay đổi họ tên/email.
2. Trường họ tên bắt buộc được kiểm tra bằng native form validation.
3. Gửi cập nhật qua `PATCH /api/auth/me/profile`; xác nhận HTTP 200 và nội dung phản hồi.
4. Reload trình duyệt, xác nhận họ tên/email mới vẫn hiển thị từ dữ liệu đã lưu.
5. Khôi phục hồ sơ seed sau kiểm thử để không để lại dữ liệu tạm.

Kết quả: Browser E2E PASS trên CI commit `0dfe90e5055ce294b11a483422849320c80b53dc`. Bằng chứng này không thay thế nghiệm thu thủ công trên thiết bị vật lý, cũng không chứng minh đã kiểm thử trên mọi trình duyệt ngoài các engine được cấu hình trong workflow.


## Kiểm thử đóng Backend an toàn

Bộ kiểm thử `backend/tests/graceful-shutdown.test.ts` xác minh: worker nền được dừng đúng một lần; nhiều tín hiệu dừng không tạo nhiều quy trình đóng; HTTP server ngừng nhận kết nối mới và đóng kết nối nhàn rỗi; PostgreSQL được ngắt đúng một lần; lỗi đóng server/ngắt database được báo thất bại; kết nối còn treo bị đóng cưỡng bức khi hết thời hạn. Backend chờ tối đa 10 giây trước khi đóng các kết nối HTTP còn lại.

## Checklist — Ổn định polling, Rules và trạng thái cuộc bầu cử (26/12/2026)

**Trạng thái CI:** Commit `0dfe90e5055ce294b11a483422849320c80b53dc` đã chạy thành công 7/7 job, gồm Backend Node.js 22/24, Frontend Node.js 22/24, Blockchain, Audit Integration và Browser E2E. Điều này xác nhận các kiểm thử tự động được cấu hình trong pipeline; không đồng nghĩa các tình huống UI thủ công hoặc migration trên database máy cá nhân đã được thực hiện.

| ID | Kịch bản | Kết quả mong đợi | Trạng thái |
|---|---|---|---|
| STUDENT-POLL-01 | Làm chậm API danh sách quá một chu kỳ polling 15 giây | Không có hai request danh sách cùng chạy đồng thời | Chờ CI |
| STUDENT-POLL-02 | Đổi tab khi request danh sách đang chạy | Không tạo request chồng lấn; dữ liệu chỉ cập nhật từ request hợp lệ | Chờ CI |
| STUDENT-POLL-03 | Đăng xuất/đổi tài khoản khi request cũ đang chạy | Request cũ bị hủy và không ghi đè trạng thái phiên mới | Chờ CI |
| RULE-EXEC-01 | Worker đánh giá lại cùng Rules, cùng giai đoạn và cùng context | Mỗi luật chỉ có một bản ghi lịch sử cho cùng kết quả/context | Có unit test mới; chờ CI |
| RULE-EXEC-02 | Context thay đổi giữa hai lần đánh giá | Tạo bản ghi mới để giữ lại bằng chứng của dữ liệu khác | Có unit test mới; chờ CI |
| ELECTION-STATUS-01 | Admin mở cuộc bầu cử trước `startAt` | API trả HTTP 409; trạng thái không đổi | Có Browser E2E mới; chờ CI |
| ELECTION-STATUS-02 | Admin mở trong khoảng `startAt <= now < endAt`, Rules đạt | Chuyển sang OPEN và khóa snapshot cử tri | Có Browser E2E hiện hữu; chờ CI |
| ELECTION-STATUS-03 | Worker xử lý SCHEDULED sau `endAt` | Chuyển thẳng sang CLOSED, không mở nhận phiếu muộn | Chờ kiểm thử worker |
| ELECTION-STATUS-04 | Worker xử lý OPEN sau `endAt` | Tự động đóng; ghi nguồn SCHEDULE và thời điểm chuyển trạng thái | Chờ CI |
| ADMIN-NOTI-01 | Worker tự mở/tự đóng cuộc bầu cử | Admin nhận thông báo tự động có nguồn SCHEDULE và thời điểm chính xác | Chờ CI |
| ADMIN-NOTI-02 | Admin tự chuyển trạng thái hoặc chỉ sửa thông tin | Không bị gắn nhãn thông báo “tự động” | Chờ CI |
| ADMIN-NOTI-03 | Cuộc bầu cử DRAFT | Không xuất hiện trong thông báo Admin | Có Browser E2E hiện hữu 
| ADMIN-NOTI-04 | SCHEDULED chưa đến giờ mở nhưng Rules chưa đạt | Hiển thị cảnh báo màu đỏ riêng cho cuộc bầu cử trên đầu trang Cuộc bầu cử; chưa tạo thông báo chuông | Đã có trên main; cần xác nhận UI thủ công |
| ADMIN-NOTI-05 | SCHEDULED đã qua cả startAt và endAt trước khi worker xử lý | Hiển thị thông báo quá hạn, không gọi nhầm là đã tự đóng sau khi mở | Chờ kiểm thử worker |
| ADMIN-NOTI-06 | Đến giờ tự động mở nhưng Rules vẫn chưa đạt | Giữ cảnh báo trên trang Cuộc bầu cử và tạo thông báo chuông cho Admin; không tự mở cuộc bầu cử | Đã có trên main; cần xác nhận UI thủ công |

### Kiểm tra Lint

- CI gần nhất trước thay đổi ghi nhận 135 cảnh báo, 0 lỗi; trong đó 14 cảnh báo `prefer-const` có thể tự động sửa.
- Đã sửa các khai báo không bị gán lại trong `frontend/src/utils/spreadsheet.ts`; không thay đổi thuật toán đọc/ghi XLSX.
- Các cảnh báo TypeScript `any` và React Hooks chưa được tắt bằng cấu hình hoặc `eslint-disable`. Chỉ xử lý tiếp từng nhóm khi có thể giữ nguyên hành vi và có kiểm thử tương ứng.
- Cần chạy lại `npm run lint` để ghi nhận số cảnh báo thực tế sau thay đổi.

Không đánh dấu các mục “Chờ CI” là đạt trước khi workflow tương ứng hoàn tất.
