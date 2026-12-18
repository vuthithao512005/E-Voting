# 01 – Node.js, NPM, TypeScript, Express

> Tài liệu nhiệm vụ độc lập – E-Voting  
> Nhánh ghi nhận: `integration/rules-engine-enforcement`  
> Nội dung được tách từ tài liệu tổng hợp; cập nhật trạng thái khi có thay đổi và bằng chứng kiểm thử.

### 3.1. Node.js, NPM, TypeScript, Express

**Mục tiêu:** xây dựng backend JavaScript/TypeScript có cấu trúc module, quản lý phụ thuộc bằng NPM và cung cấp HTTP API bằng Express.

**Đã triển khai/đang sử dụng:**
- Node.js và NPM làm môi trường chạy, cài đặt và quản lý package.
- TypeScript để kiểm tra kiểu dữ liệu và biên dịch backend.
- Express để khai báo route, middleware và xử lý request/response.
- Tổ chức mã nguồn theo các phần chức năng thay vì gom toàn bộ xử lý vào một tệp.

**Cách hoạt động:** request từ frontend đi vào Express app; middleware xử lý các bước dùng chung; router chuyển request tới controller/service; tầng nghiệp vụ thao tác dữ liệu qua Prisma; response trả về theo HTTP status và JSON.

**Cách thực thi/kiểm tra:**
1. Cài Node.js phiên bản tương thích dự án.
2. Mở terminal tại thư mục backend và chạy `npm install`.
3. Dùng script trong `package.json` để chạy development/build.
4. Xác nhận TypeScript build không có lỗi và server khởi động đúng cổng cấu hình.

**Còn làm:** rà soát hướng dẫn cài đặt, biến môi trường, log và cách khởi động trên máy triển khai.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.
