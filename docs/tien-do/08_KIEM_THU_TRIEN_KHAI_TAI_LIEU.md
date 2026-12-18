# 08 – Kiểm thử, triển khai và tài liệu

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.8. Kiểm thử, triển khai và tài liệu

**Đã có:** unit tests cho các nhánh Rules Engine; GitHub Actions kiểm tra Prisma Client generate, backend tests/build và frontend TypeScript/Vite build; tài liệu CHANGELOG và tiến độ.

**Còn làm:**
- E2E cho toàn luồng tạo cuộc bầu cử → chọn ứng viên/cử tri → cấu hình nhóm luật → mở bầu cử → bỏ phiếu → đóng bầu cử → công bố kết quả.
- Kiểm thử phân quyền, dữ liệu biên, transaction rollback và lỗi mạng.
- Chạy migration trên database mục tiêu sau khi backup.
- Kiểm tra giao diện sáng/tối, responsive và tiếng Việt/Anh trên trình duyệt.
- Hoàn thiện hướng dẫn cài đặt, API docs, báo cáo và video demo.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
