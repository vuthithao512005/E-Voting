# Hướng dẫn triển khai E-Voting

Tài liệu này mô tả điều kiện triển khai an toàn. Có hướng dẫn không đồng nghĩa hệ thống đã được triển khai hoặc nghiệm thu trên hạ tầng thật.

## 1. Kiến trúc tối thiểu

- Frontend React/Vite được build thành static assets và phục vụ qua HTTPS.
- Backend Node.js/Express chỉ nhận lưu lượng qua reverse proxy tin cậy.
- PostgreSQL 16 đặt trong mạng riêng; không công khai cổng database.
- Chỉ chạy **một Backend replica** khi đang dùng rate limiter process-local. Không scale ngang Backend trước khi chuyển limiter sang Redis/API gateway dùng chung.
- Blockchain Audit Registry là thành phần tùy chọn; chỉ bật publisher sau khi triển khai contract và thiết lập quản lý khóa phù hợp.

## 2. Bí mật và cấu hình

### Backend

Tạo file backend/.env từ backend/.env.example, lưu bí mật bằng secret manager của nền tảng triển khai, không commit file này.

| Biến | Yêu cầu |
|---|---|
| NODE_ENV | production |
| PORT | Cổng nội bộ của Backend |
| DATABASE_URL | PostgreSQL private endpoint, tài khoản ứng dụng quyền tối thiểu |
| JWT_SECRET | Chuỗi ngẫu nhiên mạnh, tối thiểu 32 ký tự; không dùng giá trị ví dụ |
| CORS_ORIGIN | Origin HTTPS chính xác của Frontend, không wildcard |
| TRUST_PROXY_HOPS | Mặc định 0; chỉ khai báo số lớp proxy tin cậy thực tế |
| AUDIT_* | Chỉ cấu hình đồng bộ đầy đủ khi đã xác minh contract và RPC |

Không đưa private key của publisher vào image, source code, log hoặc file cấu hình được commit. Ưu tiên KMS/HSM hoặc dịch vụ ký giao dịch có kiểm soát; cơ chế hiện tại dùng biến môi trường chưa chứng minh được bảo vệ bằng HSM.

### Frontend

Đặt VITE_API_URL tại thời điểm build, trỏ đến API HTTPS. Giá trị này được nhúng vào bundle công khai, vì vậy tuyệt đối không đặt secret trong biến VITE_*.

## 3. Reverse proxy và mạng

- Bật TLS 1.2 trở lên tại ingress/reverse proxy; chuyển HTTP sang HTTPS.
- Backend chỉ được phép nhận kết nối từ proxy và mạng quản trị cần thiết.
- PostgreSQL không được mở ra Internet; giới hạn firewall/security group theo Backend và tác vụ backup.
- Chỉ đặt TRUST_PROXY_HOPS=1 nếu có đúng một proxy tin cậy phía trước và Backend không thể bị truy cập vòng ngoài. Nếu có nhiều proxy, khai báo đúng topology thực tế.
- CORS chỉ cho phép origin Frontend chính thức.
- Không bật nhiều Backend replicas khi chưa có shared rate limiter; counter hiện tại nằm trong bộ nhớ từng tiến trình.

## 4. Quy trình phát hành

1. Sao lưu PostgreSQL và xác minh checksum của bản sao lưu.
2. Kiểm tra commit/tag sẽ phát hành; yêu cầu CI xanh trên đúng commit.
3. Cấp secrets qua secret manager; không copy secret vào terminal history hoặc ticket.
4. Build Frontend với VITE_API_URL production; build Backend từ lockfile bằng npm ci.
5. Chạy Prisma migration bằng tài khoản migration riêng có quyền DDL; Backend runtime dùng tài khoản quyền tối thiểu.
6. Khởi động Backend sau khi migration thành công.
7. Kiểm tra GET /api/health qua HTTPS; xác nhận database status OK.
8. Thử đăng nhập Admin/Student, luồng bỏ phiếu trong election thử nghiệm, biên nhận, lịch sử và audit.
9. Theo dõi log, lỗi 4xx/5xx, latency, DB connections và trạng thái backup.
10. Nếu health check hoặc smoke test thất bại, dừng phát hành và thực hiện rollback theo bản backup/phiên bản ứng dụng đã kiểm tra.

## 5. Sao lưu và khôi phục

- Lập lịch backup mã hóa, lưu ngoài máy chủ ứng dụng và áp dụng retention phù hợp.
- Hạn chế quyền đọc backup; checksum chỉ xác minh tính toàn vẹn, không mã hóa dữ liệu.
- Thực hiện restore drill định kỳ vào database cô lập; xác minh số bảng, dữ liệu mẫu và khả năng đăng nhập/đọc election.
- Không thử restore trực tiếp lên database production đang hoạt động.

## 6. Điều kiện chưa được xác nhận

Những mục sau cần tài nguyên và phê duyệt từ đơn vị vận hành; không thể xác nhận chỉ bằng CI của repository:

- Hạ tầng staging/production, domain, TLS certificate, firewall và giám sát.
- Secrets thật cho PostgreSQL, JWT, RPC và GitHub Environment.
- Triển khai Sepolia có xác nhận thủ công; kiểm tra gas, confirmations và quyền owner/publisher.
- KMS/HSM hoặc dịch vụ ký giao dịch chuyên dụng.
- Redis/API gateway shared rate limiting trước khi scale nhiều Backend replicas.
- Kiểm thử tải, security assessment độc lập, kiểm thử thiết bị vật lý và nhiều trình duyệt.
- Kế hoạch phản ứng sự cố, rotation/thu hồi khóa và diễn tập khôi phục.

**Không coi dự án là production-ready trước khi các điều kiện này được thực hiện và có biên bản nghiệm thu.**