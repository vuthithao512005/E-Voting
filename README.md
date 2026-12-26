# E-Voting – Hệ thống bầu cử điện tử

Hệ thống hỗ trợ tổ chức bầu cử điện tử trong môi trường trường học, gồm hai vai trò **Quản trị viên (Admin)** và **Sinh viên (Student)**. Quản trị viên quản lý cuộc bầu cử, ứng viên, sinh viên và quyền tham gia; sinh viên xem các cuộc bầu cử đủ điều kiện và thực hiện bỏ phiếu.

## 1. Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Vite.
- **Backend:** Node.js, Express 5, TypeScript.
- **ORM:** Prisma 7.
- **Cơ sở dữ liệu:** PostgreSQL.
- **Xác thực:** JSON Web Token (JWT), mật khẩu được băm bằng bcryptjs.
- **Triển khai môi trường phát triển:** Docker (PostgreSQL).

## 2. Chức năng chính

### Quản trị viên
- Đăng nhập bằng mã sinh viên và mật khẩu quản trị.
- Tạo, theo dõi, cập nhật trạng thái và quản lý cuộc bầu cử.
- Quản lý danh sách ứng viên của từng cuộc bầu cử.
- Tạo và quản lý tài khoản sinh viên.
- Cấp quyền tham gia bầu cử cho sinh viên.
- Xem kết quả tổng hợp sau khi cuộc bầu cử đóng.

### Sinh viên
- Đăng nhập bằng mã sinh viên và mật khẩu.
- Xem các cuộc bầu cử được cấp quyền tham gia.
- Xem danh sách ứng viên và thông tin giới thiệu.
- Bỏ phiếu trong thời gian cuộc bầu cử mở.
- Xem trạng thái đã bỏ phiếu/chưa bỏ phiếu.

## 3. Nguyên tắc dữ liệu bỏ phiếu

Hệ thống tách thông tin tham gia và nội dung lá phiếu thành hai bảng:

- `VoteParticipation`: lưu sinh viên đã tham gia cuộc bầu cử nào, dùng để ngăn bỏ phiếu nhiều lần.
- `Ballot`: lưu cuộc bầu cử và ứng viên được chọn, không lưu `studentId`.

Cơ sở dữ liệu có ràng buộc duy nhất trên cặp `(electionId, studentId)` của `VoteParticipation`. Việc tạo bản ghi tham gia và lá phiếu được thực hiện trong transaction để tránh ghi nhận dở dang khi một thao tác thất bại.

> Lưu ý: thiết kế tách bảng giúp giảm liên kết trực tiếp giữa danh tính và lựa chọn trong mô hình dữ liệu ứng dụng; không tự động đồng nghĩa với bảo đảm ẩn danh tuyệt đối trước mọi hình thức truy cập cơ sở dữ liệu hoặc hệ thống vận hành.

## 4. Cấu trúc thư mục

```text
E-Voting/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── routes/
│       └── server.ts
├── frontend/
│   └── src/
│       ├── App.tsx
│       └── App.css
└── README.md
```

## 5. Yêu cầu môi trường

- Node.js và npm tương thích với phiên bản dependencies trong từng package.
- Docker Desktop đang chạy (nếu dùng PostgreSQL bằng Docker).
- PostgreSQL 16 hoặc phiên bản tương thích.
- Git để lấy mã nguồn.

## 6. Khởi động cơ sở dữ liệu PostgreSQL

Nếu sử dụng Docker Desktop (khuyến nghị cho môi trường phát triển), mở PowerShell tại thư mục gốc dự án và tạo file cấu hình:

```powershell
Copy-Item .env.example .env
```

Mở file `.env`, thay `POSTGRES_PASSWORD` bằng mật khẩu riêng của máy. Sau đó khởi động PostgreSQL:

```powershell
docker compose up -d postgres
docker compose ps
```

Chờ trạng thái container là `healthy`. Cấu hình `DATABASE_URL` trong `backend/.env` phải dùng cùng `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` và cổng `5434` đã khai báo ở file gốc `.env`. Nếu dùng PostgreSQL cài trực tiếp trên máy, có thể bỏ qua bước Docker và cập nhật `DATABASE_URL` theo thông tin PostgreSQL đó.

Không commit file `.env` lên GitHub.

## 7. Cấu hình Backend

Sao chép `backend/.env.example` thành `backend/.env`, sau đó điền các giá trị bí mật và cấu hình môi trường. Ví dụ tối thiểu:

```env
PORT=3000
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://evoting_user:<PASSWORD>@localhost:5434/evoting_db?schema=public
TRUST_PROXY_HOPS=0
JWT_SECRET=<SECRET_AT_LEAST_32_CHARACTERS>
JWT_EXPIRES_IN=8h

ADMIN_STUDENT_CODE=<ADMIN_CODE>
ADMIN_FULL_NAME=<ADMIN_NAME>
ADMIN_EMAIL=<ADMIN_EMAIL>
ADMIN_PASSWORD=<ADMIN_PASSWORD_AT_LEAST_12_CHARACTERS>
```

Thay các giá trị trong dấu `<...>` bằng cấu hình của máy. Trong production, `CORS_ORIGIN` phải là origin HTTPS chính xác (không wildcard, không path); có thể khai báo nhiều origin, phân tách bằng dấu phẩy. `TRUST_PROXY_HOPS` mặc định là `0`; chỉ đặt bằng số lớp reverse proxy thực tế khi Backend chỉ nhận lưu lượng từ các proxy do bạn kiểm soát. Không mở cổng Backend trực tiếp ra Internet nếu dựa vào proxy để xác định IP client. Xem [hướng dẫn triển khai](docs/DEPLOYMENT.md). Không đưa file `.env`, mật khẩu, JWT secret hoặc thông tin kết nối thật lên GitHub.

Cài đặt và chạy Backend:

```powershell
cd backend
npm install
npm run prisma:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Backend mặc định chạy tại `http://localhost:3000`. Kiểm tra trạng thái:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

## 8. Cấu hình Frontend

Nếu Frontend và Backend không cùng origin, tạo `frontend/.env` với `VITE_API_URL` trỏ đến URL HTTPS công khai của API (ví dụ `https://api.example.edu`). Biến `VITE_API_URL` được đóng gói vào mã frontend, không được chứa secret.

Mở cửa sổ PowerShell khác:

```powershell
cd frontend
npm install
npm run build
npm run dev
```

Vite mặc định cung cấp giao diện tại `http://localhost:5173`.

## 9. Tạo tài khoản và quy trình sử dụng

1. Chạy seed để tạo/cập nhật tài khoản Admin từ các biến `ADMIN_*` trong `backend/.env`.
2. Đăng nhập Admin bằng mã Admin (`ADMIN_STUDENT_CODE`) và mật khẩu đã cấu hình.
3. Admin tạo tài khoản sinh viên trong mục quản lý sinh viên.
4. Admin tạo cuộc bầu cử và thêm ứng viên.
5. Admin cấp quyền tham gia cho các sinh viên đủ điều kiện.
6. Admin mở cuộc bầu cử khi đã sẵn sàng.
7. Sinh viên đăng nhập, chọn cuộc bầu cử được cấp quyền và gửi phiếu.
8. Admin đóng cuộc bầu cử và xem kết quả tổng hợp.

Kịch bản chạy thử từng bước, dữ liệu mẫu và nội dung cần ghi hình: [docs/KICH_BAN_DEMO.md](docs/KICH_BAN_DEMO.md).

## 10. API chính

| Phương thức | Endpoint | Mục đích |
|---|---|---|
| GET | `/api/health` | Kiểm tra Backend |
| POST | `/api/auth/login` | Đăng nhập |
| GET | `/api/auth/me` | Lấy thông tin phiên đăng nhập |
| GET/POST | `/api/students` | Danh sách và tạo sinh viên (Admin) |
| DELETE | `/api/students/:id` | Xóa sinh viên (Admin) |
| GET/POST | `/api/elections` | Danh sách và tạo cuộc bầu cử |
| PATCH | `/api/elections/:id/status` | Cập nhật trạng thái (Admin) |
| POST | `/api/elections/:id/candidates` | Thêm ứng viên (Admin) |
| PATCH/DELETE | `/api/elections/:id/candidates/:candidateId` | Sửa/xóa ứng viên (Admin) |
| GET | `/api/elections/:id/eligibility/me` | Kiểm tra quyền và trạng thái bỏ phiếu |
| POST | `/api/elections/:id/vote` | Gửi lá phiếu (Sinh viên) |
| GET | `/api/elections/:id/results` | Kết quả tổng hợp (Admin, khi đã đóng) |

Các API yêu cầu đăng nhập sử dụng header:

```http
Authorization: Bearer <JWT_TOKEN>
```

## 11. Kiểm tra chất lượng

Backend:

```powershell
cd backend
npm run build
```

Frontend:

```powershell
cd frontend
npm run build
npm run lint
```

Các lệnh trên là hướng dẫn kiểm tra; kết quả cần được chạy trên môi trường thực tế của người phát triển trước khi xác nhận dự án đã vượt qua kiểm thử.

## 12. Blockchain Audit Registry (tùy chọn)

Dự án có contract `ElectionAuditRegistry` để neo commitment kiểm toán. Việc triển khai Sepolia là thao tác thủ công, không chạy tự động khi push code.

- Hướng dẫn chuẩn bị ví test, cấu hình secrets, triển khai, chuyển quyền publisher và xác minh contract: [docs/tien-do/08_AUDIT_REGISTRY_DEPLOYMENT.md](docs/tien-do/08_AUDIT_REGISTRY_DEPLOYMENT.md).
- GitHub Actions chỉ cho phép job deploy khi dispatch từ branch `main`, nhập đúng chuỗi xác nhận và được GitHub Environment `sepolia` cho phép.
- Trước khi sử dụng, repository owner phải cấu hình `SEPOLIA_RPC_URL`, `SEPOLIA_PRIVATE_KEY` trong Environment secrets và bật required reviewers nếu cần phê duyệt thủ công.
- Không đưa private key, RPC URL có token hoặc secret thật vào README, source code, artifact hay log.
- CI chỉ xác minh cổng triển khai và chạy Hardhat local; không có nghĩa contract đã được deploy lên Sepolia.

## 13. Lưu ý an toàn

Backend áp dụng các HTTP security headers cho API JSON: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` và Content Security Policy hạn chế nội dung thực thi. Đây là lớp phòng vệ bổ sung, không thay thế TLS, kiểm soát truy cập, kiểm thử bảo mật hoặc cấu hình reverse proxy.

- Không commit file môi trường hoặc thông tin xác thực.
- Sử dụng JWT secret đủ dài và mật khẩu Admin mạnh.
- Chỉ cấp quyền bỏ phiếu cho sinh viên đủ điều kiện.
- Không sửa/xóa ứng viên đã có phiếu; không xóa cuộc bầu cử đã phát sinh lượt bỏ phiếu để bảo toàn lịch sử.
- Sao lưu PostgreSQL định kỳ trước khi triển khai hoặc nâng cấp schema.


## 14. Module Rules – Hybrid Rule Engine

Module Rules được tích hợp trong Backend TypeScript hiện tại, không tạo một dự án Node.js riêng.

### Fixed Rules
Các luật cố định F01–F07 được định nghĩa trong `backend/src/modules/rules/rule-engine.ts`. Chúng không có API chỉnh sửa từ giao diện quản trị. Các kiểm tra hiện tại gồm xác thực, phân quyền, quyền tham gia, thời gian bầu cử, chống bỏ phiếu trùng, bảo toàn phiếu và kiểm tra tính toàn vẹn kết quả.

### Dynamic Rules
Admin có thể tạo luật động theo hai giai đoạn:
- `BEFORE_ELECTION_OPEN`: số ứng viên, số cử tri đủ điều kiện, thời lượng cuộc bầu cử.
- `BEFORE_RESULT_PUBLICATION`: số người tham gia, số cử tri đủ điều kiện, số lá phiếu và tỷ lệ tham gia.

Các trường dữ liệu và toán tử được whitelist; không thực thi JavaScript tùy ý và không sử dụng `eval()`.

### Nhóm luật
Hỗ trợ AND, OR, NOT và SEQUENCE. SEQUENCE là thứ tự đánh giá các mục. Nhóm NOT chỉ được chứa đúng một mục. API từ chối liên kết tạo vòng lặp và Database có CHECK constraint bảo đảm mỗi mục tham chiếu đúng một luật hoặc nhóm con.

### Gắn bộ luật vào cuộc bầu cử
Admin gắn nhóm luật trước khi mở và nhóm luật trước khi công bố kết quả. Khi cuộc bầu cử chuyển sang OPEN, hệ thống đánh giá nhóm luật mở cuộc bầu cử, lưu snapshot phiên bản và khóa bộ luật của cuộc bầu cử đó. Snapshot được dùng lại khi kiểm tra điều kiện công bố kết quả.

### Cập nhật Database sau khi tải source
Chạy trong PowerShell:

```powershell
cd backend
npm install
npm run prisma:generate
npm run db:deploy
npm run build
```

Sau đó chạy Frontend:

```powershell
cd frontend
npm install
npm run build
npm run dev
```

### API Rules
- `GET /api/rules/catalog`
- `GET/POST /api/rules`
- `PATCH/DELETE /api/rules/:id` (DELETE là ngừng kích hoạt, không xóa lịch sử)
- `GET/POST /api/rules/groups`
- `PUT /api/rules/groups/:id/items`
- `GET/PUT /api/rules/elections/:id`
- `POST /api/rules/test`
- `GET /api/rules/executions?electionId=<uuid>`

Tất cả API Rules yêu cầu đăng nhập Admin.

**Phạm vi Blockchain:** `contracts/EVoting.sol` là prototype bỏ phiếu on-chain độc lập, chưa tích hợp với luồng bỏ phiếu Backend và chưa triển khai Sepolia. `ElectionAuditRegistry` là contract kiểm toán riêng đã được Backend tích hợp qua ethers.js adapter, API publish/verify và worker đối soát; CI hiện chỉ xác nhận trên Hardhat local chain, chưa chứng minh triển khai testnet/production. Module Rules được thực thi ở Backend/PostgreSQL, không phải trong Smart Contract.


## 15. Nhật ký hệ thống và sao lưu PostgreSQL

### Nhật ký request
Backend tự ghi request sau khi phản hồi vào `backend/logs/` dưới dạng JSON Lines. File được chia theo ngày và chuyển sang file tiếp theo khi đạt 5 MB. Nhật ký lưu phương thức, đường dẫn không có query string, mã request, HTTP status và thời gian xử lý; không ghi token, mật khẩu hoặc nội dung request. Không commit log phát sinh lên GitHub.

### Sao lưu cơ sở dữ liệu
Yêu cầu PostgreSQL client tools đã được cài đặt và `pg_dump` có trong PATH. Chạy từ thư mục Backend:

```powershell
cd backend
npm run db:backup
```

File backup định dạng PostgreSQL custom được tạo trong `backend/backups/`. Lệnh chỉ tạo bản sao lưu, không sửa hoặc xóa dữ liệu database đang sử dụng. Không commit thư mục backup lên GitHub.

Backup cũ đúng mẫu tên được tự động dọn sau khi tạo bản mới: mặc định giữ 14 ngày, có thể đổi bằng `BACKUP_RETENTION_DAYS` (1–3650). Nếu dọn dẹp lỗi, file backup mới vẫn được giữ.

### Khôi phục vào database kiểm thử

Chỉ chạy khi `DATABASE_URL` trỏ đến database kiểm thử riêng. Ví dụ PowerShell:

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/evoting_test?schema=public"
$env:BACKUP_FILE = "backups\\evoting-YYYY-MM-DDTHH-mm-ss-sssZ.dump"
$env:RESTORE_CONFIRM_DATABASE = "evoting_test"
npm run db:restore
```

Script yêu cầu tên database xác nhận phải khớp với database trong `DATABASE_URL` và chỉ chấp nhận file nằm trong `backend/backups/`. Restore sẽ ghi đè các object ở database đích; tuyệt đối không chạy trên database local/production đang dùng nếu chưa có phê duyệt và backup an toàn.

### Báo cáo request

```powershell
npm run report:requests
```

Script đọc `backend/logs/requests-*.log`, bỏ qua dòng JSONL lỗi định dạng và tạo CSV tổng hợp theo ngày, method, HTTP status, số request và thời gian xử lý trung bình trong `backend/reports/`.

Khôi phục thử trên một database kiểm thử đã tạo sẵn bằng `pg_restore --clean --if-exists --no-owner --no-privileges --dbname=<TEST_DATABASE_URL> <FILE_BACKUP>`. Không chạy lệnh này trên database đang sử dụng vì tùy chọn `--clean` xóa các object đích trước khi khôi phục.

## 16. Smart Contract prototype (Hardhat)

Repository hiện có prototype `contracts/EVoting.sol` để minh họa luồng bầu cử on-chain: owner tạo election, thêm ứng viên, cấp quyền cho địa chỉ ví, mở/đóng election, voter đủ điều kiện bỏ một phiếu và chỉ đọc kết quả tổng hợp sau khi đóng.

Chạy kiểm thử tại thư mục gốc:

```bash
npm ci
npx hardhat build
npm test
```

GitHub Actions compile bằng Solidity 0.8.39, chạy test Hardhat và kiểm tra deploy mô phỏng cho cả `EVoting` lẫn `ElectionAuditRegistry`. Backend đã có ethers.js adapter, API neo/xác minh và worker đối soát; CI chỉ dùng mạng mô phỏng cùng RPC/private key giả, **chưa triển khai Sepolia thật**.

Lệnh triển khai prototype:

```bash
# Mạng Hardhat mô phỏng (địa chỉ chỉ tồn tại trong phiên chạy)
npm run deploy:evoting:local

# Sepolia – chỉ dùng ví test và RPC testnet
# Cấu hình SEPOLIA_RPC_URL và SEPOLIA_PRIVATE_KEY trong môi trường shell, không commit vào GitHub
npm run deploy:evoting
```

Sau khi triển khai Sepolia, lưu contract address, chain ID và runtime code hash; cấu hình đầy đủ nhóm biến AUDIT_* trong secret manager Backend rồi khởi động lại service để adapter publisher/worker hiện có kết nối đúng contract. Không dùng private key của ví có tài sản thật.

**Cảnh báo quyền riêng tư:** prototype này không bảo đảm bỏ phiếu ẩn danh. Địa chỉ gửi transaction và `candidateId` trong calldata có thể quan sát công khai trên blockchain; không sử dụng cho bầu cử thật hoặc dữ liệu nhạy cảm. Muốn có tính bí mật cần thiết kế riêng (ví dụ commit-reveal hoặc zero-knowledge proof), đánh giá bảo mật và quy trình quản lý khóa.


### Triển khai Smart Contract kiểm toán

Để triển khai riêng `ElectionAuditRegistry` lên Sepolia:

```bash
# Lưu RPC và ví test trong Hardhat keystore, không ghi private key vào file Git
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY

# Triển khai và in ra chain ID, contract address, transaction hash và runtime code hash
npm run deploy:audit-registry
```

Có thể kiểm tra nhanh trên mạng Hardhat mô phỏng bằng `npm run deploy:audit-registry:local`.

Sau khi triển khai, lấy `contractAddress`, `chainId` và `runtimeCodeHash` từ JSON output để cấu hình Backend theo hướng dẫn trong [tài liệu triển khai Audit Registry](docs/tien-do/08_AUDIT_REGISTRY_DEPLOYMENT.md). Backend publisher phải dùng private key của owner hiện tại; nên chuyển quyền owner sang ví publisher chuyên dụng trước khi vận hành. Không commit RPC key, publisher private key hoặc AES key.

## 8. Trạng thái và lịch tự động

- Cuộc bầu cử ở trạng thái `DRAFT` không tự mở. Admin chuyển sang `SCHEDULED` để worker xử lý theo lịch.
- Worker kiểm tra định kỳ: đến `startAt`, cuộc bầu cử chỉ được chuyển sang `OPEN` nếu còn trong thời hạn và Rules đạt; đến hoặc quá `endAt`, cuộc bầu cử đang mở được tự động chuyển sang `CLOSED`.
- Admin chỉ có thể mở thủ công trong khoảng `startAt <= thời điểm hiện tại < endAt`. Cuộc bầu cử đã đóng không thể mở lại.
- Backend lưu nguồn chuyển trạng thái (`ADMIN`, `SCHEDULE_OPEN`, `SCHEDULE_CLOSE` hoặc `SCHEDULE_EXPIRED`) và thời điểm chuyển trạng thái. Thông báo Admin chỉ gắn nhãn “tự động” khi nguồn được ghi nhận là worker, không suy luận từ `updatedAt`; cuộc bầu cử đến giờ nhưng chưa mở sẽ có cảnh báo kiểm tra Rules.

## 9. Cập nhật cơ sở dữ liệu

Sau khi lấy phiên bản mã nguồn mới có migration, cần chạy tại thư mục `backend`:

```powershell
npm run db:deploy
npm run prisma:generate
```

Lệnh trên áp dụng các migration đang chờ và tạo lại Prisma Client. Trước khi chạy, hãy xác nhận `DATABASE_URL` trong `.env` trỏ đúng PostgreSQL của dự án; không chạy trên nhầm instance hoặc database đang dùng cho dữ liệu khác.

## 10. Đồng bộ danh sách cuộc bầu cử

Frontend dùng một khóa request chung cho polling, sự kiện quay lại tab và thao tác làm mới. Nếu request danh sách trước chưa hoàn tất, lần gọi tiếp theo được bỏ qua; request của phiên đăng nhập cũ được hủy khi đổi tài khoản hoặc đăng xuất.
