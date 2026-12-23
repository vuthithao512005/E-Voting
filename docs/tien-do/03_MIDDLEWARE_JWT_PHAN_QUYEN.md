# 03 – Middleware, JWT và phân quyền

> Tài liệu nhiệm vụ độc lập – E-Voting

### 3.3. Middleware, JWT và phân quyền

**Mục tiêu:** chỉ cho phép người dùng đã xác thực và đúng vai trò thực hiện thao tác tương ứng.

**Các middleware hiện có:**
- authenticate: đọc Bearer token, xác minh chữ ký/thời hạn JWT và gắn id, studentCode, role vào request.
- requireAdmin: chặn tài khoản không phải ADMIN.
- requestLogger: tạo X-Request-Id, đo thời gian xử lý và ghi JSON Lines sau sự kiện response finish; lỗi ghi log được bắt riêng để không làm hỏng response.
- notFound/errorHandler: chuẩn hóa lỗi 404, validation Zod, một số lỗi Prisma và lỗi máy chủ.

**Kiểm thử tự động đã có:**
- JWT thiếu token, token sai định dạng, token hết hạn và token hợp lệ.
- requireAdmin từ chối STUDENT và cho phép ADMIN.
- Error middleware: 404, 400 validation, Prisma P2002/P2025/P2003, 500 production/development và trường hợp headers đã gửi.
- Request logger: sinh request ID, ghi log sau response finish, lưu method/path/status/duration và xử lý lỗi ghi file.
- Request log writer: ghi nối nhiều dòng JSONL và bổ sung timestamp/runtime metadata.

**Cách kiểm tra thủ công:**
1. Gọi endpoint bảo vệ không có Authorization; kỳ vọng 401.
2. Gọi bằng token sai/hết hạn; kỳ vọng 401.
3. Đăng nhập bằng tài khoản STUDENT rồi gọi endpoint ADMIN; kỳ vọng 403.
4. Đăng nhập ADMIN và gọi endpoint quản trị; xác nhận request có header X-Request-Id.
5. Kiểm tra file backend/logs có bản ghi JSONL tương ứng sau khi response kết thúc.

**Còn làm:** kiểm thử token thu hồi/đăng xuất nếu bổ sung cơ chế blacklist hoặc session; rà soát chính sách che dữ liệu nhạy cảm trong log; kiểm thử tích hợp auth và phân quyền ở cấp API trên PostgreSQL thật.

**Trạng thái:** các middleware chính và unit test đã có trong mã nguồn; chưa thay thế kiểm thử end-to-end trên server đang chạy.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
- 21/12/2026: Bổ sung kiểm thử vòng đời request logger và ghi rõ các trường hợp middleware đã được kiểm thử.

## Gia cố kiểm tra claim JWT

- Middleware chỉ chấp nhận chữ ký HS256; không nhận thuật toán ký khác.
- Sau khi xác minh chữ ký, middleware kiểm tra payload phải là object, có `sub` và `studentCode` không rỗng, role chỉ thuộc `ADMIN` hoặc `STUDENT`, và `exp` là Unix timestamp hợp lệ còn hiệu lực.
- Không còn ép kiểu payload JWT một cách mù quáng; token ký hợp lệ nhưng thiếu claim/role sai cũng bị từ chối HTTP 401.
- Bổ sung 4 unit test: token không có exp, role không hỗ trợ, thiếu subject và studentCode rỗng.
- CI #594 PASS 5/5 xác nhận 4 ca unit test JWT mới; CI #595 PASS 5/5 xác nhận kiểm tra claim JWT ở cấp HTTP API.
- **Trạng thái:** hoàn tất kiểm tra chữ ký HS256 và claim bắt buộc; còn chính sách thu hồi token/session và review vận hành log.


## HTTP security headers
Backend đăng ký middleware security headers trước CORS và các route API:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `X-Permitted-Cross-Domain-Policies: none`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`

Có unit test xác minh đầy đủ header và việc middleware tiếp tục request. Đây là baseline cho JSON API, không thay thế HTTPS/TLS, rate limiting, secret management, WAF hoặc security review. HSTS chưa được bật tự động vì TLS termination/proxy chưa được xác định cho môi trường triển khai.


## Chuẩn hóa lỗi JSON/body parser
- Request JSON vượt giới hạn 1 MB được trả HTTP 413 thay vì lỗi máy chủ 500.
- JSON sai cú pháp được trả HTTP 400.
- Encoding/charset không hỗ trợ được trả HTTP 415.
- Thông báo client không chứa parser detail hoặc nội dung request.
- Unit tests bao phủ ba loại lỗi; chờ CI xác nhận.


## Cập nhật 22/12/2026 – Cấu hình production và log an toàn
- Env schema kiểm tra port hợp lệ; CORS origin không wildcard/path, production bắt buộc HTTPS.
- Audit Reader yêu cầu đủ RPC URL, chain ID, contract address và runtime code hash; Publisher yêu cầu thêm private key và AES key.
- Chuẩn hóa body-parser errors: 400/413/415; không log payload bị từ chối hoặc validation payload.
- Bổ sung unit tests cho env schema và log sanitization; CI #623 PASS 5/5.
- Còn rate limiting, token revocation/session và security review độc lập.


## Bổ sung chống lưu cache cho API

Middleware `securityHeaders` thiết lập thêm:

- `Cache-Control: no-store, max-age=0`: yêu cầu browser và intermediary cache không lưu response.
- `Pragma: no-cache`: tương thích với cache HTTP cũ.
- `Expires: 0`: đánh dấu response hết hạn ngay lập tức.

Các header được áp dụng toàn bộ response qua Express middleware, bao gồm response thành công và lỗi. Đã bổ sung unit test kiểm tra header và HTTP integration test kiểm tra cả endpoint health lẫn endpoint bị từ chối quyền. Đây là biện pháp giảm lưu vết dữ liệu nhạy cảm ở cache, không phải cơ chế xóa dữ liệu đã lưu trước đó.


## Giới hạn request đăng nhập

Route `POST /api/auth/login` được bảo vệ bởi `loginRateLimiter`:

- Tối đa 10 request từ cùng IP trong 15 phút.
- Khi vượt ngưỡng, trả HTTP 429 và header `Retry-After`; handler xác thực không được gọi.
- Bộ đếm tách theo IP và tự hết hiệu lực sau cửa sổ thời gian.
- Unit tests kiểm tra ngưỡng, IP độc lập, reset cửa sổ và cấu hình không hợp lệ.

**Giới hạn:** Đây là limiter process-local, không đồng bộ giữa nhiều Backend replicas và bị reset khi tiến trình khởi động lại. Khi triển khai nhiều replicas, cần chuyển sang Redis hoặc API gateway limiter dùng chung. Hiện không bật `trust proxy`; nếu đặt Backend sau reverse proxy, cần cấu hình proxy tin cậy theo đúng dải IP triển khai trước khi dựa vào `req.ip`. Cần theo dõi false positive để tránh khóa nhầm người dùng chung mạng.


### Chống cạn bộ nhớ và né giới hạn bằng cách xoay IP

- Bộ đếm có giới hạn số client đang theo dõi (mặc định 10.000).
- Khi đầy và xuất hiện IP mới, middleware dọn các record hết hạn; nếu vẫn đầy, trả HTTP 503 kèm `Retry-After`.
- Không xóa record còn hiệu lực của client cũ để nhường chỗ cho IP mới, tránh cách né giới hạn bằng cách tạo nhiều địa chỉ nguồn.
- Unit tests xác minh capacity response, Retry-After và bộ đếm của client cũ vẫn được giữ.

### Giới hạn đăng nhập theo tài khoản

- Ngoài giới hạn 10 request/IP/15 phút, route đăng nhập còn giới hạn 30 request/mã sinh viên/15 phút.
- Mã sinh viên được trim, chuẩn hóa chữ thường và băm SHA-256 trước khi dùng làm khóa trong bộ nhớ; không lưu mã sinh viên thô trong Map.
- Bộ đếm theo tài khoản độc lập với IP, giúp giảm khả năng né giới hạn bằng cách luân phiên địa chỉ nguồn.
- Unit test xác minh cùng mã sinh viên bị giới hạn xuyên nhiều IP và mã sinh viên khác không bị ảnh hưởng.
- Giới hạn vẫn là process-local; cần Redis/API gateway hoặc kho dữ liệu dùng chung khi chạy nhiều replicas. Ngưỡng theo tài khoản cần giám sát để tránh khóa nhầm do nhiều người cùng thử đăng nhập sai.


## Giới hạn đăng nhập và reverse proxy

- `POST /api/auth/login` có giới hạn theo IP và mã sinh viên; mã sinh viên được chuẩn hóa và băm SHA-256 trước khi dùng làm khóa bộ đếm.
- `TRUST_PROXY_HOPS` mặc định 0; chỉ cấu hình số lớp proxy thực tế do đơn vị vận hành kiểm soát. Cấu hình sai có thể khiến IP bị giả mạo hoặc toàn bộ người dùng dùng chung IP proxy.
- Limiter hiện vẫn process-local; triển khai nhiều replicas cần Redis/API gateway limiter dùng chung. Chưa có token revocation/session và security review độc lập.
