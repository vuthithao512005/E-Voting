# 07 – Blockchain và Smart Contract

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.7. Blockchain và Smart Contract

**Mục tiêu:** nghiên cứu khả năng ghi nhận bằng chứng kiểm toán của cuộc bầu cử trên blockchain; không thay thế cơ sở dữ liệu nghiệp vụ nếu chưa có thiết kế rõ ràng.

**Các việc cần làm:** xác định dữ liệu nào được ghi on-chain (ưu tiên hash/bằng chứng, không đưa dữ liệu cá nhân hoặc lá phiếu định danh lên public chain); thiết kế contract; kiểm thử trạng thái và quyền gọi; tích hợp backend; mô tả giới hạn chi phí, quyền riêng tư và khả năng khôi phục.

**Trạng thái:** mới ở mức định hướng/bộ khung, chưa có chức năng hợp đồng được nghiệm thu. Không trình bày blockchain như đã bảo đảm tuyệt đối tính ẩn danh hoặc chống gian lận.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
