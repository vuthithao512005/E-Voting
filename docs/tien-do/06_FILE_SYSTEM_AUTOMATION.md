# 06 – File System và Automation

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.6. File System và Automation

**Mục tiêu học phần:** thực hành thao tác tệp, tạo báo cáo/backup và tự động hóa tác vụ định kỳ.

**Phạm vi cần hoàn thiện:** đọc/ghi tệp có kiểm tra đầu vào; lưu file mẫu hoặc file xuất; backup dữ liệu; tạo báo cáo; lịch chạy tự động và ghi log.

**Cách thực thi/kiểm tra:** chạy từng tác vụ với dữ liệu mẫu; xác nhận file được tạo đúng nội dung/đường dẫn; kiểm tra lỗi khi thiếu quyền, thiếu thư mục hoặc dữ liệu đầu vào sai; thử khôi phục từ backup.

**Trạng thái:** mới triển khai một phần; chưa coi backup/restore và lịch tự động là hoàn tất nếu chưa có kiểm thử thực tế.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
