# Chi tiết nhiệm vụ, chức năng và cách vận hành – E-Voting

> Cập nhật: 18/12/2026  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Mục đích: giải thích phạm vi từng nhiệm vụ, chức năng đã triển khai, cách hoạt động và cách kiểm tra/thực thi. Đây là tài liệu theo dõi dự án; trạng thái “đã triển khai” không tự động đồng nghĩa đã nghiệm thu trên môi trường triển khai.

## 1. Tổng quan và quy ước thực hiện

E-Voting là hệ thống bỏ phiếu điện tử phục vụ các hoạt động bầu chọn trong lớp, Đoàn, Hội và tổ chức sinh viên. Các vai trò chính hiện được theo dõi trong phạm vi dự án là quản trị viên và người tham gia bỏ phiếu.

Nguyên tắc đã thống nhất:
- Ưu tiên giao diện tiếng Việt rõ nghĩa; thuật ngữ kỹ thuật chỉ xuất hiện khi cần thiết và có giải thích.
- Mỗi thay đổi mã nguồn phải cập nhật đồng thời `CHANGELOG.md` và `TIEN_DO_NGON_NGU_KICH_BAN.md`.
- Không ghi thông tin bí mật (mật khẩu, JWT secret, private key, chuỗi kết nối thật) vào repository.
- Không xem build thành công là bằng chứng toàn bộ luồng nghiệp vụ đã được nghiệm thu; cần kiểm thử API, dữ liệu và giao diện thực tế.
- PR #30 hiện nhắm tới `integration/latest-github`; không tự ý đổi base hoặc merge vào `main` khi chưa có chỉ đạo rõ ràng.

## 2. Bảng nhiệm vụ và trạng thái

| STT | Nhiệm vụ | Trạng thái hiện tại | Tiến độ tham khảo |
|---:|---|---|---:|
| 1 | Node.js, NPM, TypeScript, Express | Nền tảng backend đã triển khai; cần tiếp tục rà soát cấu hình triển khai | 85% |
| 2 | RESTful API | Nghiệp vụ chính đã có; cần hoàn thiện ma trận endpoint và dữ liệu biên | 80% |
| 3 | Middleware, JWT, phân quyền | Đã có xác thực/phân quyền cơ bản; cần rà soát xử lý lỗi và logging | 55% |
| 4 | PostgreSQL, Prisma, transaction | Đã tích hợp; có transaction cho luồng mở bầu cử; cần kiểm thử vận hành/khôi phục | 85% |
| 5 | Dynamic Rules Engine | Đã triển khai các thay đổi trên nhánh tính năng; CI và kiểm thử gần nhất đạt; còn kiểm thử API thực tế | 85% |
| 6 | File System và Automation | Mới triển khai một phần theo phạm vi học phần | 40% |
| 7 | Blockchain, Smart Contract | Mới có định hướng/bộ khung, chưa nghiệm thu nghiệp vụ hợp đồng | 10% |
| 8 | Kiểm thử, triển khai, tài liệu | Đã có unit test/build và tài liệu tiến độ; còn E2E, triển khai và demo | 35% |
| 9 | Hoàn thiện giao diện quản trị | Đã có các đợt tinh chỉnh giao diện; cần kiểm tra trực quan tổng thể | 75% |

*Tỷ lệ là ước lượng quản lý tiến độ, không phải tỷ lệ test coverage hay kết quả nghiệm thu.*

## 3. Chi tiết theo nhiệm vụ

### 3.1. Node.js, NPM, TypeScript, Express

**Mục tiêu:** xây dựng backend JavaScript/TypeScript có cấu trúc module, quản lý phụ thuộc bằng NPM và cung cấp HTTP API bằng Express.

**Đã triển khai/đang sử dụng:**
- Node.js và NPM làm môi trường chạy, cài đặt và quản lý package.
- TypeScript để kiểm tra kiểu dữ liệu và biên dịch backend.
- Express để khai báo route, middleware và xử lý request/response.
- Tổ chức mã nguồn theo các phần chức năng thay vì gom toàn bộ xử lý vào một tệp.

**Cách hoạt động:** request từ frontend đi vào Express app; middleware xử lý các bước dùng chung; router chuyển request tới controller/service; tầng nghiệp vụ thao tác dữ liệu qua Prisma; response trả về theo HTTP status và JSON.

**Cách thực thi/kiểm tra:**
1. Cài Node.js phiên bản tương thích dự án.
2. Mở terminal tại thư mục backend và chạy `npm install`.
3. Dùng script trong `package.json` để chạy development/build.
4. Xác nhận TypeScript build không có lỗi và server khởi động đúng cổng cấu hình.

**Còn làm:** rà soát hướng dẫn cài đặt, biến môi trường, log và cách khởi động trên máy triển khai.

### 3.2. RESTful API

**Mục tiêu:** cung cấp API cho frontend quản lý dữ liệu và thực hiện quy trình bầu cử.

**Phạm vi chức năng:** các nhóm API quản lý cuộc bầu cử, sinh viên/cử tri, ứng viên, lớp học, nhóm luật và Dynamic Rules.

**Cách hoạt động:** frontend gửi HTTP request tới endpoint; backend xác thực đầu vào và quyền truy cập; xử lý nghiệp vụ; đọc/ghi PostgreSQL qua Prisma; trả JSON và mã trạng thái phù hợp. Các lỗi nghiệp vụ cần được trả về theo cấu trúc có thể hiển thị trên giao diện.

**Cách thực thi/kiểm tra:**
- Kiểm tra từng endpoint theo ma trận: method, URL, vai trò được phép, body/query, status thành công và lỗi.
- Kiểm tra trường bắt buộc, dữ liệu trùng, ID không tồn tại, trạng thái không hợp lệ và dữ liệu biên.
- Có thể dùng PowerShell `Invoke-RestMethod` để kiểm tra API; không bắt buộc dùng Postman.

**Còn làm:** lập ma trận endpoint đầy đủ và kiểm thử dữ liệu biên/E2E.

### 3.3. Middleware, JWT và phân quyền

**Mục tiêu:** chỉ cho phép người dùng đã xác thực và đúng vai trò thực hiện thao tác tương ứng.

**Cách hoạt động tổng quát:**
1. Người dùng đăng nhập; backend xác minh thông tin đăng nhập.
2. Mật khẩu được kiểm tra bằng cơ chế hash phù hợp; không lưu mật khẩu dạng rõ.
3. Backend cấp JWT sau khi đăng nhập hợp lệ.
4. Frontend gửi token trong header Authorization cho endpoint cần bảo vệ.
5. Middleware xác minh token và đưa thông tin người dùng vào request.
6. Middleware/logic phân quyền kiểm tra vai trò trước khi cho phép thao tác.

**Cách kiểm tra:** thử request không token, token sai/hết hạn và token của vai trò không đủ quyền; xác nhận API trả lỗi phù hợp và không thay đổi dữ liệu.

**Còn làm:** rà soát xử lý lỗi tập trung, logging an toàn, hết hạn/thu hồi token và kiểm thử ma trận quyền.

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

### 3.5. Dynamic Rules Engine

**Mục tiêu:** cho quản trị viên cấu hình điều kiện nghiệp vụ để hệ thống tự kiểm tra cuộc bầu cử trước khi mở và trước khi công bố kết quả.

#### 3.5.1. Phạm vi luật

- `GLOBAL`: luật toàn cục, tự động áp dụng cho mọi cuộc bầu cử tại đúng giai đoạn.
- `GROUP_ONLY`: luật chỉ được đánh giá khi nằm trong Rule Group được gắn với cuộc bầu cử.
- Luật hiện có được chuyển mặc định sang `GROUP_ONLY` để bảo toàn hành vi cũ.
- Luật tạo mới mặc định `GLOBAL`; luật nhập hàng loạt mặc định `GROUP_ONLY`.
- Luật GLOBAL và kết quả nhóm luật được kết hợp theo AND; luật toàn cục không đạt thì cuộc bầu cử vẫn bị chặn.
- Không cho thêm luật GLOBAL hoặc luật đã xóa vào Rule Group.

#### 3.5.2. Điều kiện và dữ liệu đánh giá

Các chỉ tiêu hiện có trong giao diện kiểm thử gồm:
- Số ứng viên (`candidateCount`).
- Số cử tri đủ điều kiện (`eligibleVoterCount`).
- Thời lượng cuộc bầu cử theo giờ (`durationHours`).
- Số người tham gia (`participationCount`).
- Số lá phiếu (`ballotCount`).
- Tỷ lệ tham gia (`turnoutPercentage`, miền giá trị 0–100).

Số lượng phải là số nguyên không âm; thời lượng có thể là số thập phân; tỷ lệ là phần trăm từ 0 đến 100. Cần phân biệt 50 (50%) với 0.5 (0.5%).

#### 3.5.3. Xóa mềm và khôi phục

- Xóa luật bằng cách ghi `deletedAt`, không xóa vật lý bản ghi.
- Luật đã xóa không được áp dụng và không được thêm vào nhóm luật mới.
- Khôi phục chỉ đưa luật trở lại danh sách ở trạng thái tắt; quản trị viên chủ động bật lại nếu cần.
- Lịch sử RuleExecution và snapshot đã tạo được giữ lại để phục vụ kiểm toán.

#### 3.5.4. Snapshot và quy trình mở cuộc bầu cử

1. Admin yêu cầu chuyển cuộc bầu cử sang trạng thái OPEN.
2. Backend bắt đầu transaction Serializable.
3. Hệ thống khóa bộ luật áp dụng và tạo snapshot gồm luật GLOBAL cùng cây Rule Group.
4. Đánh giá giai đoạn `BEFORE_ELECTION_OPEN` bằng dữ liệu cuộc bầu cử.
5. Nếu tất cả luật bắt buộc đạt, quy trình tiếp tục mở cuộc bầu cử và transaction commit.
6. Nếu có luật không đạt, API trả HTTP 409 cùng kết quả từng luật; cuộc bầu cử không mở.
7. Nếu snapshot vừa tạo trong lần thử đó, hệ thống gỡ khóa để Admin có thể chỉnh sửa và thử lại; lịch sử thực thi được giữ.
8. Giai đoạn `BEFORE_RESULT_PUBLICATION` sử dụng snapshot đã khóa, tránh thay đổi luật giữa quá trình bầu cử.

#### 3.5.5. Kiểm thử luật trên giao diện

Tab “Kiểm thử luật” là mô phỏng/dry-run: quản trị viên chọn Rule Group, cung cấp context dữ liệu giả lập và chạy đánh giá để xem từng luật đạt/không đạt cùng kết quả tổng thể. Kết quả phụ thuộc toán tử kết hợp của nhóm (AND/OR). Kiểm thử này không tự gắn nhóm vào cuộc bầu cử, không mở cuộc bầu cử và không thay thế kiểm thử API trên database thật.

**Cách thực thi/kiểm tra:**
- Chọn nhóm luật và nhập context hợp lệ.
- Chạy kiểm thử, đối chiếu kết quả tổng thể và từng điều kiện.
- Kiểm tra trường hợp thiếu dữ liệu, nhóm rỗng, luật tắt/đã xóa, luật GLOBAL, AND/OR/NOT/SEQUENCE, snapshot và rollback.
- Kiểm tra API mở bầu cử: trường hợp đạt phải mở; trường hợp không đạt phải trả 409 và không đổi trạng thái.

**Trạng thái:** các thay đổi Rules Engine đã được đẩy lên nhánh tính năng; PR #30 có CI thành công cho generate/test/build. Kiểm thử gần nhất trên máy phát triển ghi nhận 12/12 test và build backend/frontend thành công. Vẫn cần kiểm thử API với PostgreSQL thực tế và kiểm tra giao diện sau khi đồng bộ mã nguồn.

### 3.6. File System và Automation

**Mục tiêu học phần:** thực hành thao tác tệp, tạo báo cáo/backup và tự động hóa tác vụ định kỳ.

**Phạm vi cần hoàn thiện:** đọc/ghi tệp có kiểm tra đầu vào; lưu file mẫu hoặc file xuất; backup dữ liệu; tạo báo cáo; lịch chạy tự động và ghi log.

**Cách thực thi/kiểm tra:** chạy từng tác vụ với dữ liệu mẫu; xác nhận file được tạo đúng nội dung/đường dẫn; kiểm tra lỗi khi thiếu quyền, thiếu thư mục hoặc dữ liệu đầu vào sai; thử khôi phục từ backup.

**Trạng thái:** mới triển khai một phần; chưa coi backup/restore và lịch tự động là hoàn tất nếu chưa có kiểm thử thực tế.

### 3.7. Blockchain và Smart Contract

**Mục tiêu:** nghiên cứu khả năng ghi nhận bằng chứng kiểm toán của cuộc bầu cử trên blockchain; không thay thế cơ sở dữ liệu nghiệp vụ nếu chưa có thiết kế rõ ràng.

**Các việc cần làm:** xác định dữ liệu nào được ghi on-chain (ưu tiên hash/bằng chứng, không đưa dữ liệu cá nhân hoặc lá phiếu định danh lên public chain); thiết kế contract; kiểm thử trạng thái và quyền gọi; tích hợp backend; mô tả giới hạn chi phí, quyền riêng tư và khả năng khôi phục.

**Trạng thái:** mới ở mức định hướng/bộ khung, chưa có chức năng hợp đồng được nghiệm thu. Không trình bày blockchain như đã bảo đảm tuyệt đối tính ẩn danh hoặc chống gian lận.

### 3.8. Kiểm thử, triển khai và tài liệu

**Đã có:** unit tests cho các nhánh Rules Engine; GitHub Actions kiểm tra Prisma Client generate, backend tests/build và frontend TypeScript/Vite build; tài liệu CHANGELOG và tiến độ.

**Còn làm:**
- E2E cho toàn luồng tạo cuộc bầu cử → chọn ứng viên/cử tri → cấu hình nhóm luật → mở bầu cử → bỏ phiếu → đóng bầu cử → công bố kết quả.
- Kiểm thử phân quyền, dữ liệu biên, transaction rollback và lỗi mạng.
- Chạy migration trên database mục tiêu sau khi backup.
- Kiểm tra giao diện sáng/tối, responsive và tiếng Việt/Anh trên trình duyệt.
- Hoàn thiện hướng dẫn cài đặt, API docs, báo cáo và video demo.

### 3.9. Hoàn thiện giao diện quản trị

**Các cập nhật gần nhất (18/12/2026):**
- Lời chào Admin hiển thị “Quản trị viên E-Voting”; các nhãn Dashboard liên quan được chuẩn hóa theo ngôn ngữ giao diện.
- Tinh chỉnh Sidebar: chiều rộng, logo, menu, trạng thái chọn, responsive và chế độ tối.
- Giảm độ đậm chữ trong danh sách sinh viên để phân cấp thông tin nhẹ và dễ đọc hơn.
- Thu gọn nút chuyển ngôn ngữ VI/EN xuống 24×24px.
- Tinh chỉnh một số phần giao diện Dynamic Rules: bảng danh sách, biểu mẫu, phân trang, nhập file mẫu và hiển thị trạng thái.

**Cách kiểm tra:** đồng bộ đúng nhánh; chạy frontend; đăng nhập bằng tài khoản có quyền Admin; kiểm tra Dashboard, Sidebar, danh sách sinh viên, Dynamic Rules; thử cả sáng/tối và kích thước màn hình nhỏ. Các điều chỉnh CSS chưa được xác nhận trực quan chỉ được coi là đã cập nhật mã nguồn, chưa phải nghiệm thu UI.

## 4. Nhập dữ liệu hàng loạt

### 4.1. Nhập cuộc bầu cử

CSV UTF-8, có dòng tiêu đề, đúng thứ tự cột:
`title,description,startAt,endAt`

Ngày giờ dùng ISO 8601 có múi giờ, ví dụ `2026-12-15T08:00:00.000Z`. Cần kiểm tra thời điểm bắt đầu nhỏ hơn thời điểm kết thúc và dữ liệu phù hợp quy tắc nghiệp vụ. Tệp CSV mẫu là dữ liệu đầu vào; không tự động tạo ứng viên/cử tri nếu quy trình nhập không yêu cầu.

### 4.2. Nhập sinh viên, ứng viên và Dynamic Rules

Mỗi loại dữ liệu có mẫu cột riêng được mô tả tại giao diện và file mẫu tương ứng. Không dùng nhầm mẫu cuộc bầu cử cho Dynamic Rules. Kiểm tra tiêu đề, thứ tự cột, định dạng và lỗi theo dòng trước khi xác nhận kết quả nhập.

## 5. Lệnh đồng bộ và kiểm tra trên máy phát triển

Trên Windows PowerShell:

```powershell
cd G:\E-Voting-New
git pull origin integration/rules-engine-enforcement
```

Sau khi pull:
1. Cài dependencies nếu package lock thay đổi.
2. Kiểm tra file môi trường local; không đưa secrets lên GitHub.
3. Chạy migration chỉ trên đúng database đã chọn và sau khi có backup phù hợp.
4. Chạy backend/frontend theo script dự án.
5. Chạy test/build.
6. Kiểm tra trực quan các luồng đã thay đổi bằng trình duyệt.

Không chạy lệnh migration hoặc seed trên dữ liệu thật nếu chưa xác nhận database đích.

## 6. Trạng thái GitHub và nguyên tắc merge

- Repository: `vuthithao512005/E-Voting`.
- Nhánh tính năng: `integration/rules-engine-enforcement`.
- PR #30: đang mở, base `integration/latest-github`, head `integration/rules-engine-enforcement`.
- PR #30 chưa được merge; chưa có thay đổi nào được phép tự động đưa vào `main`.
- Chỉ merge khi chủ dự án xác nhận rõ nhánh đích và thời điểm.

## 7. Việc ưu tiên tiếp theo

1. Đồng bộ nhánh tính năng về máy và xác nhận trạng thái database/migration.
2. Chạy kiểm thử API thực tế cho Rules Engine: mở bầu cử đạt/không đạt, snapshot, rollback, công bố kết quả.
3. Cải tiến tab Kiểm thử luật thành biểu mẫu nhập liệu dễ dùng thay vì yêu cầu người dùng tự viết JSON; giữ rõ đây là mô phỏng.
4. Kiểm tra trực quan toàn bộ giao diện Admin và luồng nhập file.
5. Hoàn thiện E2E và tài liệu demo.
6. Chỉ sau khi các kiểm tra đạt mới xem xét merge PR theo đúng nhánh đích đã thống nhất.
