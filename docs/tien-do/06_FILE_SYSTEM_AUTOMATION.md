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

**Kiểm thử tự động đã bổ sung:** test tạo metadata log và ghi/đọc nhiều dòng JSONL trong thư mục tạm. Test này kiểm tra hàm ghi log; chưa thay thế kiểm thử tích hợp middleware trong server đang chạy.

**Còn làm:**
- Chạy backup và restore thực tế trên database kiểm thử độc lập, xác minh số lượng/bản ghi sau phục hồi.
- Chạy thử xuất CSV từ log thật và kiểm tra nội dung.
- Bổ sung chính sách lưu trữ/xóa backup cũ và lịch chạy tự động phù hợp môi trường.
- Kiểm thử middleware logger khi ghi file lỗi/thiếu quyền và khi request kết thúc.

**Trạng thái:** đã có các thành phần backup, restore có xác nhận, log và xuất báo cáo CSV trong mã nguồn; chưa xác nhận hoàn thành vận hành cho đến khi chạy thử trên môi trường PostgreSQL thực tế.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
- 21/12/2026: Bổ sung lệnh restore có bước xác nhận database đích, script tổng hợp request log ra CSV và unit test cho thao tác ghi JSON Lines.
