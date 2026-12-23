# 05 – Dynamic Rules Engine

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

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

**Trạng thái:** Global/Group scope, soft delete/restore, transaction mở bầu cử Serializable, giới hạn cấu trúc cây luật khi tải/đánh giá/lưu, kiểm tra NOT fail-closed và dữ liệu nhóm đã lưu đã được triển khai. CI #584 và #586 xác nhận 5/5 job; CI #587 trên nhánh hiện tại cũng PASS 5/5. Còn kiểm thử tải chuyên biệt và review bảo mật cấu hình luật.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Gia cố toán hạng số và giới hạn duyệt liên kết
- EQUALS/NOT_EQUALS/IN/NOT_IN chỉ chấp nhận số hữu hạn; API từ chối NaN/Infinity và dữ liệu sai kiểu.
- Phát hiện vòng lặp liên kết nhóm bị giới hạn độ sâu 8 và tối đa 200 nhóm.
- CI #592 PASS 5/5 xác nhận Backend, Frontend, Blockchain, Audit Integration và Browser E2E.
