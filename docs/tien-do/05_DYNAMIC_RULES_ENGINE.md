# 05 – Dynamic Rules Engine

> Tài liệu nhiệm vụ độc lập – E-Voting  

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

**Trạng thái:** Rules Engine đã có 10 kiểm thử đơn vị cho logic cây luật. Bổ sung thêm 3 kiểm thử vòng đời snapshot bằng mock Prisma: tạo snapshot tách biệt với dữ liệu gốc, khóa idempotent và đánh giá bằng snapshot đã khóa kèm ghi lịch sử thực thi. Các kiểm thử mock xác nhận hợp đồng gọi tầng dữ liệu, không chứng minh transaction/constraint hoạt động trên PostgreSQL thật. Đã bổ sung kiểm thử tích hợp PostgreSQL 16 cho snapshot, RuleExecution/context, khóa idempotent và API mở bầu cử: luật đạt thì election chuyển OPEN và khóa snapshot; luật không đạt thì trả 409, giữ election ở DRAFT, bỏ snapshot vừa tạo/mở khóa lại nhưng vẫn lưu RuleExecution thất bại. Đã kiểm thử rollback transaction khi phát sinh lỗi PostgreSQL sau bước đánh giá Rules: trạng thái election vẫn DRAFT, RuleSet không bị khóa, không còn RuleVersion hoặc RuleExecution dở dang. Đã kiểm thử cả giai đoạn công bố kết quả: API trả kết quả khi tỷ lệ tham gia đạt luật và trả 403 khi không đạt, sử dụng snapshot đã khóa. Còn rà soát giới hạn độ sâu/kích thước nhóm luật.

## Nhật ký cập nhật
- 21/12/2026: Bổ sung 3 test mock Prisma cho snapshot/khóa bộ luật và đọc snapshot khi đánh giá; không thay thế kiểm thử PostgreSQL thực tế.
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Kiểm thử tích hợp PostgreSQL 16 – 21/12/2026
- Tạo dữ liệu Rule/Condition/Group/RuleSet trong database CI tạm.
- Khóa bộ luật, xác minh RuleVersion lưu snapshot; thay đổi giá trị RuleCondition gốc sau đó.
- Đánh giá bằng context phù hợp vẫn đạt theo snapshot đã khóa, không theo điều kiện gốc đã sửa.
- Kiểm tra RuleExecution lưu đúng ruleId, kết quả và context; gọi khóa lần hai không tạo version trùng.
- Đây là kiểm thử database tích hợp, chưa thay thế test transaction của API chuyển trạng thái election.


## API mở cuộc bầu cử – kiểm thử PostgreSQL 16 (21/12/2026)
- `PATCH /api/elections/:id/status` khi chuyển sang `OPEN` nay khóa bộ luật trong transaction và đánh giá `BEFORE_ELECTION_OPEN` bằng số ứng viên, số cử tri đủ điều kiện và thời lượng.
- Trường hợp luật đạt: cập nhật trạng thái `OPEN`, lưu RuleVersion snapshot và giữ bộ luật ở trạng thái khóa.
- Trường hợp luật không đạt: API trả HTTP 409, election vẫn `DRAFT`; snapshot mới tạo trong lần thử bị gỡ và bộ luật được mở khóa để Admin chỉnh sửa/thử lại; RuleExecution thất bại vẫn được lưu.
- CI PostgreSQL 16 đã chạy hai nhánh pass/fail qua Express API và kiểm tra lại trạng thái, snapshot, khóa và lịch sử thực thi trong database.


### Kiểm thử rollback transaction mở election (21/12/2026)
CI tạo trigger PostgreSQL chỉ dành cho bản ghi kiểm thử để cố ý phát sinh lỗi ở thao tác cập nhật trạng thái sau khi snapshot và RuleExecution đã được tạo bên trong transaction. API trả lỗi 500; kiểm tra sau request xác nhận election vẫn `DRAFT`, RuleSet vẫn mở khóa, không có RuleVersion và không có RuleExecution được commit. Trigger/function kiểm thử được xóa trong `finally`. Đây là bằng chứng rollback toàn transaction trên PostgreSQL 16.


### Kiểm thử luật trước khi công bố kết quả (21/12/2026)
- Tạo snapshot có cả `BEFORE_ELECTION_OPEN` và `BEFORE_RESULT_PUBLICATION` khi mở election.
- Trường hợp có một cử tri đủ điều kiện, một lượt tham gia và một lá phiếu: đóng election, API kết quả trả 200; RuleExecution của giai đoạn công bố kết quả đạt.
- Trường hợp không có lượt tham gia: đóng election, API kết quả trả 403; RuleExecution ghi nhận luật không đạt.
- Cả hai trường hợp được chạy trên PostgreSQL 16 CI qua Express API; kiểm tra snapshot lưu trong RuleVersion được dùng khi đánh giá.
