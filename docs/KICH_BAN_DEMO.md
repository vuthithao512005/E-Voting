# Kịch bản chạy thử và trình diễn E-Voting

> Mục đích: hướng dẫn chạy bản demo phục vụ kiểm tra đồ án. Dùng dữ liệu giả lập, không dùng thông tin sinh viên thật hoặc ví có tài sản.

## 1. Chuẩn bị

- Git, Node.js tương thích với lockfile, npm và Docker Desktop.
- Mã nguồn đã được cập nhật từ nhánh `main`.
- Hai cửa sổ PowerShell: một chạy Backend, một chạy Frontend; Docker chạy PostgreSQL.
- Tạo mật khẩu và JWT secret riêng cho môi trường demo. Không dùng lại thông tin đăng nhập production.

## 2. Khởi động PostgreSQL

Tại thư mục gốc repository, tạo file `.env` dành cho Docker Compose (không commit):

```env
POSTGRES_USER=evoting_user
POSTGRES_PASSWORD=<MAT_KHAU_DATABASE_DEMO>
POSTGRES_DB=evoting_db
```

Chạy:

```powershell
docker compose up -d
docker compose ps
```

Chỉ tiếp tục khi container PostgreSQL ở trạng thái healthy.

## 3. Cấu hình và chạy Backend

Sao chép `backend/.env.example` thành `backend/.env`. Điền tối thiểu các giá trị phù hợp với cấu hình PostgreSQL ở bước 2:

```env
PORT=3000
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://evoting_user:<MAT_KHAU_DATABASE_DEMO>@localhost:5434/evoting_db?schema=public
TRUST_PROXY_HOPS=0
JWT_SECRET=<CHUOI_NGAU_NHIEN_TU_32_KY_TU>
JWT_EXPIRES_IN=8h
ADMIN_STUDENT_CODE=ADMIN_DEMO
ADMIN_FULL_NAME=Quan tri vien demo
ADMIN_EMAIL=admin-demo@example.test
ADMIN_PASSWORD=<MAT_KHAU_ADMIN_DEMO_TU_12_KY_TU>
```

Không đưa file `.env` vào Git. Trong PowerShell:

```powershell
cd backend
npm ci
npm run prisma:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Mở cửa sổ PowerShell khác để kiểm tra:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

Kết quả mong đợi: API health phản hồi thành công và trạng thái kết nối cơ sở dữ liệu bình thường.

## 4. Chạy Frontend

Trong cửa sổ PowerShell thứ hai:

```powershell
cd frontend
npm ci
npm run dev
```

Mở `http://localhost:5173`. Nếu Backend không chạy ở `http://localhost:3000`, cấu hình `VITE_API_URL` trong `frontend/.env` trước khi khởi động Vite.

## 5. Kịch bản trình diễn nghiệp vụ

Dùng hai phiên trình duyệt riêng (ví dụ cửa sổ thường và cửa sổ ẩn danh) để tránh dùng chung phiên đăng nhập.

### Phần A — Quản trị viên

1. Đăng nhập bằng `ADMIN_STUDENT_CODE` và `ADMIN_PASSWORD` đã cấu hình.
2. Tạo một cuộc bầu cử demo với thời gian bắt đầu/kết thúc hợp lệ.
3. Tạo ít nhất hai sinh viên demo và hai ứng viên demo.
4. Cấp quyền tham gia cho một sinh viên demo.
5. Kiểm tra danh sách ứng viên và danh sách cử tri đủ điều kiện.
6. Trên danh sách cuộc bầu cử, đổi dropdown **Trạng thái** sang **Đang mở**.
7. Xác nhận trạng thái hiển thị đã cập nhật; danh sách cử tri đủ điều kiện được khóa sau khi mở.

### Phần B — Sinh viên

1. Đăng nhập bằng tài khoản sinh viên đã được cấp quyền.
2. Mở cuộc bầu cử đang diễn ra và kiểm tra danh sách ứng viên.
3. Chọn một ứng viên và xác nhận gửi phiếu.
4. Kiểm tra thông báo thành công/biên nhận và lịch sử tham gia.
5. Thử gửi phiếu lần thứ hai; hệ thống phải từ chối và không tạo phiếu thứ hai.
6. Tải lại trang; kiểm tra trạng thái tham gia vẫn được giữ.

### Phần C — Đóng và kiểm tra kết quả

1. Quay lại phiên Admin.
2. Đóng cuộc bầu cử.
3. Xác nhận dropdown trạng thái bị khóa, không thể mở lại cuộc bầu cử đã đóng.
4. Mở trang Báo cáo, chọn cuộc bầu cử vừa kết thúc.
5. Kiểm tra tổng số phiếu, số người tham gia, số cử tri đủ điều kiện và kết quả theo ứng viên.
6. Nếu demo Audit Registry local đã được cấu hình, thực hiện tạo commitment và xác minh trạng thái on-chain trên Hardhat local.

## 6. Kết quả cần ghi nhận

- Ảnh/video Admin tạo cuộc bầu cử, ứng viên, cấp quyền và mở cuộc bầu cử.
- Ảnh/video Student bỏ phiếu, nhận biên nhận, xem lịch sử và bị chặn khi bỏ phiếu lần hai.
- Ảnh/video Admin đóng cuộc bầu cử và xem kết quả tổng hợp.
- Ghi lại commit đang demo, kết quả CI tương ứng và các lỗi phát sinh (nếu có).
- Chỉ dùng dữ liệu giả; che mã sinh viên, email, token và thông tin bí mật trước khi chia sẻ bản ghi.

## 7. Giới hạn phải nói rõ khi thuyết trình

- Luồng bỏ phiếu nghiệp vụ được kiểm thử tự động với Backend và PostgreSQL; không đồng nghĩa hệ thống đã được nghiệm thu trên hạ tầng production.
- Browser E2E trong CI chạy trên Chromium, Firefox và WebKit; vẫn cần kiểm thử trực quan trên thiết bị vật lý trước nghiệm thu.
- Blockchain CI dùng Hardhat local. Chỉ được nói đã triển khai Sepolia khi có transaction hash, block number, contract address và kết quả xác minh trên Sepolia.
- Prototype `EVoting.sol` không bảo đảm bỏ phiếu ẩn danh trên public blockchain; không dùng cho bầu cử thật.
- Không trình diễn bằng ví chứa tài sản thật, private key thật hoặc dữ liệu cá nhân thật.

## 8. Dọn môi trường demo

Sau khi ghi hình, dừng các tiến trình Backend/Frontend bằng `Ctrl+C`. Dừng PostgreSQL khi không còn cần:

```powershell
docker compose down
```

Không dùng `docker compose down -v` nếu muốn giữ dữ liệu demo trong volume.
