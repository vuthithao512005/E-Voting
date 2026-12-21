# 06 – File System và Automation

> Tài liệu nhiệm vụ độc lập – E-Voting

### 3.6. File System và Automation

**Mục tiêu học phần:** thực hành thao tác tệp, tạo báo cáo/backup và tự động hóa tác vụ định kỳ.

**Đã triển khai trong mã nguồn:**
- Nhập dữ liệu CSV/Excel ở các màn hình quản lý.
- Request logger ghi từng request thành JSON Lines (`.log`), có timestamp, request ID, method, path, HTTP status, thời gian xử lý và thông tin runtime.
- Log được chia theo ngày; khi file đạt ngưỡng 5 MB, logger tạo file tiếp theo cùng ngày.
- `npm run db:backup`: gọi `pg_dump` tạo bản backup PostgreSQL định dạng custom trong `backend/backups`.
- `npm run db:restore`: kiểm tra cấu trúc file bằng `pg_restore --list`, sau đó khôi phục backup. Lệnh yêu cầu `RESTORE_CONFIRM_DATABASE` trùng chính xác tên database trong `DATABASE_URL`; chỉ nhận file nằm trong `backend/backups`. **Lệnh restore sẽ ghi đè schema/dữ liệu đích**, vì vậy chỉ chạy trên database thử nghiệm hoặc sau khi đã có backup an toàn.
- `npm run report:requests`: đọc request log, tổng hợp số request và thời gian xử lý trung bình theo ngày/method/status, xuất CSV vào `backend/reports`.

**Cách chạy trên PowerShell (tại thư mục backend):**

```powershell
npm run db:backup
npm run report:requests
```

**Khôi phục backup – chỉ thực hiện khi đã xác định đúng database đích:**

```powershell
$env:BACKUP_FILE = "backups/evoting-TEN_FILE.dump"
$env:RESTORE_CONFIRM_DATABASE = "TEN_DATABASE_TRONG_DATABASE_URL"
npm run db:restore
Remove-Item Env:BACKUP_FILE
Remove-Item Env:RESTORE_CONFIRM_DATABASE
```

Thay tên file và database bằng giá trị thực tế. Không chạy lệnh restore trên database đang sử dụng nếu chưa chủ động chấp nhận việc dữ liệu hiện tại bị thay thế. Máy chạy cần có PostgreSQL client tools (`pg_dump`, `pg_restore`) trong PATH.

**Retention backup:** sau khi tạo dump thành công, script tự xóa các file backup đúng mẫu tên `evoting-*.dump` cũ hơn thời hạn giữ. Mặc định 14 ngày; cấu hình bằng `BACKUP_RETENTION_DAYS` (số nguyên 1–3650). File không đúng mẫu và thư mục con không bị đụng tới. Nếu dọn dẹp lỗi, backup vừa tạo vẫn được giữ và script ghi cảnh báo.

**Kiểm thử đã xác nhận trên GitHub Actions (21/12/2026):** CI dùng PostgreSQL 16 tạm thời và client tools cùng phiên bản; tạo một file backup giả quá hạn, chạy `npm run db:backup` và xác nhận file cũ bị xóa; chạy lệnh tạo file custom dump; xác nhận restore từ chối khi tên database xác nhận sai; tạo database dùng riêng `evoting_restore_ci`, chạy `npm run db:restore` thành công và xác minh database phục hồi có bảng. CI cũng tạo log mẫu gồm 2 request GET 200, 1 request POST 401 và 1 dòng lỗi; chạy `npm run report:requests`, kiểm tra CSV có số lượng và thời gian trung bình đúng (GET 200: 2 request, trung bình 20 ms; POST 401: 1 request, trung bình 5 ms). Unit test JSONL vẫn được giữ nguyên. Đây là kiểm thử CI trên database tạm, không thao tác database local hoặc production.

**Còn làm:**
- Kiểm tra lại backup/restore trên môi trường triển khai thực tế trước khi vận hành; không chạy restore trên database đang sử dụng nếu chưa có phê duyệt và bản backup an toàn.
- Chạy báo cáo trên request log phát sinh từ môi trường thật và đối chiếu số liệu.
- Xác định thời hạn lưu trữ phù hợp môi trường production và cấu hình lịch chạy tự động; không tự động lên lịch backup production khi chưa có thông tin kết nối và chính sách vận hành.
- Kiểm thử middleware logger khi ghi file lỗi/thiếu quyền và khi request kết thúc.

**Trạng thái:** mã nguồn backup, restore có xác nhận, request logger và xuất báo cáo CSV đã được kiểm thử tự động với PostgreSQL 16 tạm thời trên CI. Chưa xác nhận triển khai vận hành định kỳ trên môi trường local/production.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
- 21/12/2026: Bổ sung lệnh restore có bước xác nhận database đích, script tổng hợp request log ra CSV và unit test cho thao tác ghi JSON Lines.


- 21/12/2026: CI xác nhận backup PostgreSQL 16, chặn restore khi xác nhận sai, restore thành công vào database tạm riêng và xác minh bảng sau phục hồi; CI cũng xác nhận CSV request report từ log mẫu có số lượng/thời gian trung bình đúng.

- Unit test backup retention xác nhận chỉ xóa file đúng mẫu đã quá hạn, giữ file mới và file không liên quan; kiểm tra thời hạn không hợp lệ bị từ chối.
